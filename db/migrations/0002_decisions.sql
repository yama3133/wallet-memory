-- エージェントの購入判断を意味的に記憶するテーブル(agentic memory の核)。
-- VECTOR型・VECTOR INDEX構文は CockroachDB 25.2 で追加された Distributed Vector Indexing の書式
-- (公式ブログ: https://www.cockroachlabs.com/blog/distributed-vector-indexing-cockroachdb/ )。
-- クラスタのバージョンで動かない場合は VECTOR INDEX 行を落として plain VECTOR 列のみで
-- アプリ側コサイン類似度計算にフォールバックする(lib/decisions.ts 参照)。
--
-- product_id を先頭カラムに置くのは、同一商品内での類似判断検索に絞り込むための
-- パーティション用プレフィックスカラム(CockroachDB Vector Index の推奨構成)。
CREATE TABLE IF NOT EXISTS decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  order_id uuid,
  outcome text NOT NULL,
  justification text NOT NULL,
  embedding VECTOR(1536),
  created_at timestamp NOT NULL DEFAULT now(),
  VECTOR INDEX (product_id, embedding)
);
