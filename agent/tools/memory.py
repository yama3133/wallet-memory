"""CockroachDBのdecisionsテーブルへ、購入判断を永続記憶として書き込む。

承認ゲート(DynamoDB)はPENDING状態の一時的なポーリング用途に過ぎず、
決定が確定した後の記憶(なぜ買った/買わなかったか)はここでCockroachDBに書く。
埋め込み(embedding)はまだ書かない(Phase3で追加、類似判断の想起に使う)。

CockroachDBへの書き込みが失敗しても、購入フロー自体は失敗させない
(記憶layerの障害でエージェントの主要動作を止めない、という設計)。
"""
from __future__ import annotations

import logging
import os

LOG = logging.getLogger("wallet-memory.memory")

_conn = None


def _connect():
    global _conn
    if _conn is None or _conn.closed:
        import psycopg2

        dsn = os.environ["DATABASE_URL"]
        _conn = psycopg2.connect(dsn)
    return _conn


def record_decision(
    product_id: str,
    order_id: str | None,
    outcome: str,
    justification: str,
) -> None:
    """購入判断を1件記録する。失敗してもraiseしない(呼び出し元のフローを止めない)。"""
    try:
        conn = _connect()
        with conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO decisions (product_id, order_id, outcome, justification)
                VALUES (%s, %s, %s, %s)
                """,
                (product_id, order_id, outcome, justification),
            )
    except Exception as e:
        LOG.warning("record_decision failed (memory layer degraded, purchase flow continues): %s", e)
