-- CockroachDB: dsql-drop-app の products/inventory/orders を移植。
-- DSQL 版と違い CockroachDB は 1 トランザクションに複数 DDL を含められるが、
-- migrate.ts は互換性重視で 1 文ずつ実行する。ID は gen_random_uuid() のサーバ側デフォルト。
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  drop_name text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  stock integer NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  user_ref text NOT NULL,
  status text NOT NULL,
  region text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS inventory_product_idx ON inventory (product_id);

CREATE INDEX IF NOT EXISTS orders_product_idx ON orders (product_id);
