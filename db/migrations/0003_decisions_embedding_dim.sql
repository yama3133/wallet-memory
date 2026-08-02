-- decisionsの embedding を VECTOR(1536) → VECTOR(1024) に変更する。
-- 理由: 埋め込みモデルに amazon.titan-embed-text-v2:0 を採用したため(1024次元、多言語対応で
-- 日本語の justification に向く、8192トークン)。v1(1536次元)は英語中心・旧世代のため避ける。
-- 実クラスタでのDROP/ADD/CREATE VECTOR INDEXの構文は事前に対話的に検証済み。
DROP INDEX IF EXISTS decisions@decisions_product_id_embedding_idx

ALTER TABLE decisions DROP COLUMN IF EXISTS embedding

ALTER TABLE decisions ADD COLUMN embedding VECTOR(1024)

CREATE VECTOR INDEX decisions_product_id_embedding_idx ON decisions (product_id, embedding)
