"""Bedrock Titan Text Embeddings V2 でテキストを埋め込みベクトルに変換する。

amazon.titan-embed-text-v2:0 を採用(1024次元、多言語対応で日本語のjustificationに向く)。
"""
from __future__ import annotations

import json
import os

EMBEDDING_MODEL_ID = "amazon.titan-embed-text-v2:0"

_client = None


def _bedrock_runtime():
    global _client
    if _client is None:
        import boto3

        region = os.environ.get("AWS_REGION", "us-east-1")
        _client = boto3.client("bedrock-runtime", region_name=region)
    return _client


def embed(text: str) -> list[float]:
    """テキストを1024次元の埋め込みベクトルに変換する。"""
    body = json.dumps({"inputText": text, "dimensions": 1024, "normalize": True})
    resp = _bedrock_runtime().invoke_model(
        modelId=EMBEDDING_MODEL_ID,
        body=body,
        contentType="application/json",
        accept="application/json",
    )
    payload = json.loads(resp["body"].read())
    return payload["embedding"]
