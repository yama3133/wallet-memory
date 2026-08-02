"""CockroachDBのdecisionsテーブルへ、購入判断を永続記憶として書き込み・想起する。

承認ゲート(DynamoDB)はPENDING状態の一時的なポーリング用途に過ぎず、
決定が確定した後の記憶(なぜ買った/買わなかったか)はここでCockroachDBに書く。
justificationはBedrock Titan Text Embeddings V2で埋め込み化し、Vector Indexで
「似た状況で過去どう判断したか」を想起できるようにする(agentic memoryの核)。

CockroachDBへの書き込み/想起が失敗しても、購入フロー自体は失敗させない
(記憶layerの障害でエージェントの主要動作を止めない、という設計)。
"""
from __future__ import annotations

import logging
import os

from . import embeddings

LOG = logging.getLogger("wallet-memory.memory")

_conn = None


def _connect():
    global _conn
    if _conn is None or _conn.closed:
        import psycopg2

        dsn = os.environ["DATABASE_URL"]
        _conn = psycopg2.connect(dsn)
    return _conn


def _to_vector_literal(vec: list[float]) -> str:
    return "[" + ",".join(repr(x) for x in vec) + "]"


def record_decision(
    product_id: str,
    order_id: str | None,
    outcome: str,
    justification: str,
) -> None:
    """購入判断を1件、埋め込み付きで記録する。失敗してもraiseしない(呼び出し元のフローを止めない)。"""
    try:
        vec = embeddings.embed(justification)
        conn = _connect()
        with conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO decisions (product_id, order_id, outcome, justification, embedding)
                VALUES (%s, %s, %s, %s, %s::VECTOR)
                """,
                (product_id, order_id, outcome, justification, _to_vector_literal(vec)),
            )
    except Exception as e:
        LOG.warning("record_decision failed (memory layer degraded, purchase flow continues): %s", e)


def recall_similar_decisions(product_id: str, query: str, limit: int = 3) -> list[dict]:
    """同じ商品について、queryに意味的に近い過去の判断を新しい順ではなく類似度順に返す。

    失敗時は空リストを返す(想起できなくても購入フロー自体は続行できる設計)。
    """
    try:
        vec = embeddings.embed(query)
        conn = _connect()
        with conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT outcome, justification, created_at,
                       embedding <-> %s::VECTOR AS distance
                FROM decisions
                WHERE product_id = %s AND embedding IS NOT NULL
                ORDER BY embedding <-> %s::VECTOR
                LIMIT %s
                """,
                (_to_vector_literal(vec), product_id, _to_vector_literal(vec), limit),
            )
            rows = cur.fetchall()
        return [
            {
                "outcome": r[0],
                "justification": r[1],
                "created_at": str(r[2]),
                "distance": float(r[3]),
            }
            for r in rows
        ]
    except Exception as e:
        LOG.warning("recall_similar_decisions failed: %s", e)
        return []
