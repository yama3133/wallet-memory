# wallet-memory

**財布を持つ購入エージェントの判断を、頭の中ではなくCockroachDBに置く。**

🔗 **本番:** https://wallet-memory.vercel.app
**CockroachDB × AWS Hackathon — Build with Agentic Memory** 向けに制作

[English](README.md) | **日本語**

---

エージェントのデモの多くは「記憶」をプロンプトの中や、後付けのベクトルストアに押し込んでいる。wallet-memoryはもっと狭いけれど正直なアプローチを取った。1体の自律購入エージェントに財布と人間承認ゲートを持たせ、下したすべての判断をCockroachDBに永続化する。クラッシュしても、再デプロイしても、リージョンが1つ丸ごと落ちても、判断の記憶は残る設計にしている。

エージェントは在庫が限られた「ドロップ」を監視し、買うべきタイミングを判断し、人間に承認を求める。承認されてもされなくても、その判断はCockroachDBに書き戻す。次に購入を検討するときは、まず意味的に近い過去の判断を思い出してから動く。

## どのCockroachDBツールを、どう使っているか

**Distributed Vector Indexing**は、購入判断の理由文をBedrock Titan Text Embeddings V2(1024次元)で埋め込み化し、`decisions.embedding VECTOR(1024)`と`VECTOR INDEX (product_id, embedding)`に保存する形で使っている。承認を求める前に、エージェントは`recall_similar_decisions`を呼んで`<->`距離が近い過去の判断を取得し、「前回も同程度の在庫で購入が確定した」のように理由文に織り込む。詳細は[`db/migrations/0002_decisions.sql`](db/migrations/0002_decisions.sql)と[`agent/tools/memory.py`](agent/tools/memory.py)を参照。

**CockroachDB Cloud Managed MCP Server**は[`.mcp.json`](.mcp.json)でプロジェクトスコープに設定し、読み取り専用の監査用途に使っている。Claude Codeを実クラスタに接続し、自然言語で「直近の購入判断を説明して」と頼むと、`list_databases`/`list_tables`/`select_query`を`decisions`と`products`に対して直接叩いてくれる。カスタムのバックエンドは書いていない。実際にこの経路で本物のデータ品質の問題を見つけている(後述の「分かっている限界」を参照)。

**ccloud CLI**(必須要件ではないおまけ)は、クラスタを単一リージョンから本物の3リージョン構成(`ap-southeast-1`/`ap-southeast-3`/`ap-south-1`)に変更し、`ALTER DATABASE ... SURVIVE REGION FAILURE`を設定する前に利用可能なリージョンを調べるのに使った。

必須の2ツールに加えて、**構造化されたトランザクションデータ**そのものも要になっている。`products`/`inventory`/`orders`は定番のゼロ売り越しパターン(トランザクション内での条件付き`UPDATE ... WHERE stock > 0`、CockroachDBの直列化エラー`40001`でリトライ)を実装しており、在庫3〜5に対し20〜50並列で購入を投げても売り越しゼロを毎回確認できている([`db/concurrency-test.ts`](db/concurrency-test.ts))。

## どのAWSサービスを、どう使っているか

**Amazon Bedrock**は`us.anthropic.claude-sonnet-4-6`がエージェントの思考(Strands Agentフレームワーク)を担い、`amazon.titan-embed-text-v2:0`が記憶用の1024次元埋め込みを生成する。

**Amazon Bedrock AgentCore Runtime**はエージェント本体をコンテナ(`agent/Dockerfile`)としてホストしており、エージェントのプロセス自体がノートPCではなくAWS上で動いている。`agentcore deploy`でデプロイし、`agentcore invoke`で呼び出す。

**Amazon DynamoDB**の`wallet_memory_approvals`は記憶システムの一時的な側を担う。TTL付きの`PENDING`承認リクエストを保持し、人間が判断する(またはタイムアウトする)と、`agent/tools/memory.py`経由でCockroachDB側の永続レコードに移る。

## 承認ゲートは記憶とは別の関心事だと考えている

承認があるから売り越しが防げるわけではない。それはCockroachDBのトランザクション分離が、人間が介在するかどうかに関係なく保証している。承認ゲートが存在する理由は純粋に**支出ポリシーの制御**であり、この価格でこの商品を今買う価値があるかを人間が判断する場だ。承認・拒否・期限切れというその判断結果こそが`decisions`に書き込まれる。ポリシー判断は、エージェントが記憶しておくべきものそのものだから。

開発の途中で見つけた設計上の穴も書いておく。当初`request_purchase_approval`と`execute_purchase`は別のツールになっていて、モデルがAPPROVEDを受け取った後に2つ目のツール呼び出しを忘れると、購入もその記憶も両方静かに失われる状態だった。直したのはプロンプトの調整ではなく構造で、承認と購入実行を1回のツール呼び出しの中に閉じ込め、結果が取りこぼされる余地そのものをなくした。コミット`d02026b`に変更前後が残っている。

## データモデル

```
products(id uuid PK, name, drop_name)
inventory(id uuid PK, product_id, stock)          -- すべての購入が競合する1行
orders(id uuid PK, product_id, user_ref, status, region)
decisions(id uuid PK, product_id, order_id, outcome, justification, embedding VECTOR(1024))
```

`decisions.order_id`は拒否・期限切れの判断ではnullになる。エージェントは確定した購入だけでなく、何を買わなかったか、なぜ買わなかったかも覚えている。

## 多言語対応

9言語(英語・日本語・中文・한국어・Français・Deutsch・Español・Português・العربية)に対応しており、アラビア語では右から左へのレイアウトも完全対応している。詳細は[`lib/i18n.ts`](lib/i18n.ts)。

## アーキテクチャ

```
┌─────────────┐      承認/拒否      ┌──────────────────┐
│  Next.js UI │ ───────────────►   │   DynamoDB         │
│  (Vercel)   │ ◄───────────────   │ wallet_memory_     │
└──────┬──────┘   承認待ちキュー    │   approvals (TTL)  │
       │ inventory/purchase API                └─────────┬─────────┘
       ▼                                                  │ 承認/拒否/期限切れ
┌─────────────┐   check_drop_status /                     ▼
│  CockroachDB │ ◄── request_purchase_approval    ┌───────────────┐
│  Basic、3    │      recall_similar_decisions     │ Strands Agent │
│  リージョン  │ ───────────────────────────────── │ (Bedrock      │
│  (SURVIVE    │   decisions + 埋め込み             │  AgentCore    │
│  REGION      │                                    │  Runtime)     │
│  FAILURE)    │                                    └───────────────┘
└─────────────┘
```

## はじめかた

前提: Node 20+、Python 3.11+、[Vercel CLI](https://vercel.com/docs/cli)、CockroachDB Cloudアカウント、Bedrockが使えるAWSアカウント。

```bash
npm install
cp .env.example .env   # DATABASE_URL(CockroachDB接続文字列)を設定

npm run db:migrate     # products / inventory / orders / decisions
npm run db:seed        # ドロップ商品を1件投入
npm run dev            # http://localhost:3160 (package.json参照)
```

エージェントをローカルで動かす場合:

```bash
cd agent
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # DATABASE_URL, AWS_REGION, DROPZERO_BASE_URLを設定
python agent.py run "在庫を見て、まだ余裕があれば1つ買っておいて"
```

### デモ

```bash
# 同時負荷下での売り越しゼロ検証
TEST_STOCK=5 TEST_CONCURRENCY=20 npm run db:concurrency

# マルチリージョンのレプリカ配置(SURVIVE REGION FAILURE)を確認
npm run db:mr-verify
```

## 分かっている限界

CockroachDB Cloud公式の障害注入機能(`ccloud cluster disruption`)は、このアカウントでは組織権限により`403 Cluster disruption is not enabled for this organization`となり実行できなかった。3リージョンの`SURVIVE REGION FAILURE`設定と実際のレプリカ配置は、ライブでの障害発生ではなく`SHOW REGIONS`/`SHOW RANGES`で検証している。

承認→購入の経路については「承認されたのに記録が残らない」穴は塞いだが、そもそも`recall_similar_decisions`を呼ぶかどうかはモデルの判断に委ねられており、決定論的に強制してはいない。

`decisions`テーブルの埋め込みは、Vector Indexingを追加した後の購入分にしか付いていない。それ以前の数件は`embedding IS NULL`のままで、想起の対象からは意図的に除外している(`WHERE embedding IS NOT NULL`)。

## ディレクトリ構成

```
app/                    Next.jsアプリ(ダッシュボード+APIルート)
  api/inventory         現在の在庫を取得
  api/purchase          購入実行、40001でOCCリトライ
  api/approvals         承認待ち取得/承認・拒否(DynamoDB)
  api/decisions         エージェントの記憶を取得(CockroachDB)
components/             DropStatus, ApprovalCard/Queue, MemoryPanel, LanguageSwitcher
lib/                    DB接続、購入ロジック、i18n
db/                     スキーマ移行、シード、同時実行テスト、マルチリージョン検証
agent/                  Strands Agent(Python)、AgentCore Runtime用Dockerfile
  tools/                dropzero.py(ドロップAPIクライアント)、memory.py(埋め込み+想起)、approvals.py
infra/                  DynamoDBテーブル(CloudFormation)
.mcp.json               CockroachDB Cloud Managed MCP Server(プロジェクトスコープ)
```

## クレジット

過去に作った2つの個人プロジェクトを土台にしている。[dsql-drop-app](https://github.com/yama3133/dsql-drop-app)(ゼロ売り越しのドロップ機構、元はAmazon Aurora DSQL製)と[wallet-agent](https://github.com/yama3133/wallet-agent)(承認ゲート付き購入エージェント)。このハッカソン向けにCockroachDBへ移植し、エージェントの記憶機能を追加した。

## ライセンス

[MIT](LICENSE)
