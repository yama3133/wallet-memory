"""wallet-memory の Strands Agent。承認ゲート付きで限定ドロップを購入する。

dropzero-wallet-agent(~/dropzero-wallet-agent)の承認ゲート方式を土台に、
確定した購入判断をCockroachDBのdecisionsテーブルへ永続記憶させる(agent/tools/memory.py)。
ドロップ在庫を確認 → 承認カードを発行 → 人間が承認 → 購入API(app/api/purchase)を叩く →
判断をCockroachDBに記憶、という一連を1エージェントで行う。

CLI で対話する:
  $ python agent.py run "在庫を見て、まだ余裕があれば買っておいて"

承認/拒否は別ターミナルで:
  $ python agent.py approve <approval_id>
  $ python agent.py reject  <approval_id>
"""
from __future__ import annotations

import json
import logging
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from strands import Agent
from strands.tools import tool

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

load_dotenv(HERE / ".env")

from tools import approvals, dropzero, memory  # noqa: E402

LOG = logging.getLogger("wallet-memory")
logging.basicConfig(level=logging.INFO, format="[%(name)s] %(message)s")


@tool
def check_drop_status() -> dict:
    """DROPZERO の現在の在庫状況を確認する。

    Returns:
        id / name / dropName / stock を含む辞書。
    """
    return dropzero.get_drop_status()


@tool
def recall_similar_decisions(product_id: str, query: str) -> list[dict]:
    """同じ商品について、過去に意味的に近い状況でどう判断したかをCockroachDBのVector Indexで想起する。

    Args:
        product_id: check_drop_status で得た id。
        query: 今の状況を短く表した文(在庫数や依頼内容など)。

    Returns:
        outcome / justification / created_at / distance(小さいほど類似)を含むリスト。
        過去の記憶が無ければ空リスト。
    """
    return memory.recall_similar_decisions(product_id, query)


@tool
def request_purchase_approval(product_id: str, product_name: str, justification: str) -> dict:
    """限定ドロップの購入をユーザーに承認してもらう。

    Args:
        product_id: check_drop_status で得た id。
        product_name: 商品名。
        justification: なぜ今買うべきかの短い説明。

    Returns:
        decision フィールドを含む承認結果。
    """
    return dropzero.request_drop_purchase_approval(product_id, product_name, justification)


@tool
def execute_purchase(product_id: str, justification: str) -> dict:
    """承認済みの DROPZERO 商品を購入する。

    既知の制約: APPROVED になった判断は、このツールが実際に呼ばれて初めて
    CockroachDBに記憶される。モデルがAPPROVED後にこのツールを呼び忘れた場合、
    「承認されたが購入は実行されなかった」という判断はどこにも記録されない
    (record_purchase_approval側は非APPROVEDの場合のみ記憶する設計のため)。
    塞ぐには、承認確定時点で決定論的に購入まで進める構造への変更が要る。

    Args:
        product_id: check_drop_status で得た id。
        justification: request_purchase_approval で使ったのと同じ理由をそのまま渡す
            (CockroachDBの意味的記憶に残すため)。

    Returns:
        status(confirmed / sold_out / error)を含む辞書。
    """
    return dropzero.execute_drop_purchase(
        product_id, user_ref="wallet-memory", justification=justification
    )


SYSTEM_PROMPT = """\
あなたはユーザーの代わりに限定ドロップの購入判断を代行するエージェントです。

フロー:
1. check_drop_status で在庫状況を確認する
2. recall_similar_decisions で、同じ商品について過去に似た状況でどう判断したか思い出す
   (queryには「在庫◯点、依頼内容」のような今の状況を短く渡す)
3. 在庫があれば request_purchase_approval で人間承認を必ず取る。過去の判断と結果が
   参考になる場合は justification に一言反映する(例: 「前回も同程度の在庫で購入し確定した」)
4. APPROVED なら execute_purchase で購入を実行し、結果(confirmed/sold_out)を報告する
   (execute_purchase には request_purchase_approval で使ったのと同じ justification を渡す)

ルール:
- 承認結果が APPROVED でないなら購入しない。理由を日本語で説明する
- 1回の依頼につき承認は最大1回
- 在庫数や商品名は検索ツールの結果だけを根拠にする。捏造しない
- recall_similar_decisions が空リストでも構わず先に進む(初回は記憶がなくて当然)
- 応答はすべて日本語、簡潔に
"""


def build_agent() -> Agent:
    from strands.models import BedrockModel

    region = os.environ.get("AWS_REGION", "us-east-1")
    model = BedrockModel(model_id="us.anthropic.claude-sonnet-4-6", region_name=region)
    return Agent(
        model=model,
        system_prompt=SYSTEM_PROMPT,
        tools=[
            check_drop_status,
            recall_similar_decisions,
            request_purchase_approval,
            execute_purchase,
        ],
    )


def cli() -> None:
    args = sys.argv[1:]
    if args and args[0] in ("approve", "reject"):
        if len(args) < 2:
            print("usage: python agent.py approve <approval_id>")
            sys.exit(1)
        decision = "APPROVED" if args[0] == "approve" else "REJECTED"
        result = approvals.decide(args[1], decision)
        print(json.dumps(result, indent=2, default=str, ensure_ascii=False))
        return

    if args and args[0] == "pending":
        for entry in approvals.list_pending():
            print(json.dumps(entry, indent=2, default=str, ensure_ascii=False))
        return

    if args and args[0] == "run":
        prompt = " ".join(args[1:]) if len(args) > 1 else ""
        if not prompt:
            print('usage: python agent.py run "<prompt>"')
            sys.exit(1)
        print(f"あなた> {prompt}\n")
        agent = build_agent()
        result = agent(prompt)
        print(f"\nエージェント> {result}")
        return

    print("wallet-memory: 対話モード。Ctrl-D で終了。")
    agent = build_agent()
    try:
        while True:
            try:
                user_input = input("\nあなた> ").strip()
            except EOFError:
                print()
                return
            if not user_input:
                continue
            result = agent(user_input)
            print(f"\nエージェント> {result}")
    except KeyboardInterrupt:
        print()


if __name__ == "__main__":
    cli()
