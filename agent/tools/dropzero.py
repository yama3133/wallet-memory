"""wallet-memory の限定ドロップ在庫確認・購入を叩くツール群。

dropzero-wallet-agent(~/dropzero-wallet-agent)から移植し、確定した判断を
CockroachDBに永続記憶させる呼び出しを追加している。
"""
from __future__ import annotations

import os
import urllib.error
import urllib.request
import json

from . import memory


def _base_url() -> str:
    return os.environ.get("DROPZERO_BASE_URL", "http://localhost:3160")


def get_drop_status() -> dict:
    """DROPZERO の現在のドロップ商品と在庫数を取得する。

    Returns:
        id / name / dropName / stock を含む辞書。取得失敗時は error キー。
    """
    url = f"{_base_url()}/api/inventory"
    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            return json.loads(r.read().decode())
    except Exception as e:
        return {"error": str(e)}


def request_drop_purchase_approval(
    product_id: str,
    product_name: str,
    justification: str,
) -> dict:
    """限定ドロップの購入をユーザーに承認してもらう。承認カードを発行して結果を待つ。

    Args:
        product_id: get_drop_status で得た id。
        product_name: 商品名(ユーザーへの表示用)。
        justification: なぜ今買うべきかの短い説明(在庫状況など)。

    Returns:
        decision フィールドを含む承認結果(APPROVED / REJECTED / EXPIRED)。
    """
    from . import approvals

    entry = approvals.request_approval(
        resource=f"dropzero:{product_id}",
        amount_usd="0",
        justification=f"[DROPZERO] {product_name}: {justification}",
    )
    print(
        f"\n=== DROPZERO 購入の承認カード ===\n"
        f"approval_id: {entry['approval_id']}\n"
        f"商品: {product_name} ({product_id})\n"
        f"理由: {justification}\n"
        f"別ターミナルで以下を実行して承認/拒否してください:\n"
        f"  python agent.py approve {entry['approval_id']}\n"
        f"  python agent.py reject  {entry['approval_id']}\n"
        f"==================================\n"
    )
    if os.environ.get("WALLET_AGENT_AUTO_APPROVE") == "1":
        print("AUTO_APPROVE: APPROVED として進める")
        final = approvals.decide(entry["approval_id"], "APPROVED", reason="auto-approved (demo mode)")
    else:
        final = approvals.wait_for_decision(entry["approval_id"])

    if final["status"] != "APPROVED":
        # 承認されなかった判断も記憶する(「なぜ買わなかったか」も想起対象にするため)。
        memory.record_decision(
            product_id=product_id,
            order_id=None,
            outcome=final["status"].lower(),
            justification=justification,
        )
    return final


def execute_drop_purchase(
    product_id: str, user_ref: str = "wallet-agent", justification: str = ""
) -> dict:
    """承認済みの DROPZERO 商品を購入する。

    Args:
        product_id: get_drop_status で得た id。
        user_ref: 購入者識別子(デモ用の任意文字列)。
        justification: 承認時に使った理由(意味的記憶に残すため、そのまま渡す)。

    Returns:
        status(confirmed / sold_out / error)を含む辞書。
    """
    url = f"{_base_url()}/api/purchase"
    body = json.dumps({"productId": product_id, "userRef": user_ref}).encode()
    req = urllib.request.Request(url, data=body, headers={"content-type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            result = json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        try:
            payload = json.loads(e.read().decode())
        except Exception:
            payload = {}
        result = {"status": payload.get("status", "error"), "http_status": e.code, **payload}
    except Exception as e:
        result = {"status": "error", "error": str(e)}

    memory.record_decision(
        product_id=product_id,
        order_id=result.get("orderId"),
        outcome=result.get("status", "error"),
        justification=justification,
    )
    return result
