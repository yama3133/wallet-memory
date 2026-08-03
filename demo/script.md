# wallet-memory — デモ動画台本（3分以内 / 目安 2:50）

各場面ごとに【画面】【🇯🇵】【🇬🇧】。英語ナレーション(🇬🇧)をそのまま字幕/音声にする想定、🇯🇵は収録時の理解用。

**提出要件の再確認**:
- 動画は3分未満、YouTubeかVimeoにアップロードして公開設定にする
- 「CockroachDBツールをどう使ったか」「AWSサービスをどう使ったか」が伝わる画を必ず入れる(このシナリオでは Vector Indexing / MCP Server / ccloud CLI / Bedrock / AgentCore Runtime / DynamoDB のすべてを画面に映す)

---

## ① 0:00–0:12 フック（UI: wallet-memory トップ、承認カードなし状態）

- 🇯🇵 AIエージェントに財布を持たせたら、次に必要なのは記憶です。買ったか、買わなかったか、なぜそう判断したか——これを覚えていないエージェントは、同じ失敗を繰り返します。
- 🇬🇧 If you give an AI agent a wallet, the next thing it needs is memory. What it bought, what it skipped, and why — an agent that forgets repeats its own mistakes.

## ② 0:12–0:35 通しのフロー（UI: ダッシュボード → 承認カード → 承認 → 記憶パネル反映）

- 🇯🇵 これが wallet-memory です。エージェントが在庫を確認し、過去の判断を思い出し、承認カードを発行します。人間が承認すると、その場で購入が確定し、判断はCockroachDBに書き戻されます。
- 🇬🇧 This is wallet-memory. The agent checks stock, recalls past decisions, and issues an approval card. Once a human approves, the purchase completes immediately, and the decision is written straight into CockroachDB.

【操作】`agent.py run "check the drop and buy one if there's room"` を実行 → ブラウザでPending approvalsにカードが出るのを見せる → Approveをクリック → Recent decisionsに新しい行(🔎 embeddedバッジ付き)が増える瞬間を映す

## ③ 0:35–0:55 意味的記憶（UI: エージェントのターミナル出力）

- 🇯🇵 承認を求める前に、エージェントはCockroachDBのDistributed Vector Indexingを使って、似た過去の判断を検索しています。「前回も同程度の在庫で購入が確定した」——これが理由文に反映されます。
- 🇬🇧 Before asking for approval, the agent searches CockroachDB's Distributed Vector Indexing for similar past decisions. "I bought at this same stock level before, and it went through" — that's a real memory, folded into its reasoning.

【操作】ターミナルで `recall_similar_decisions` の呼び出しと、それを踏まえた理由文をハイライト

## ④ 0:55–1:20 MCP Serverで監査（UI: Claude Codeのターミナル、cockroachdb-cloud MCP接続済み）

- 🇯🇵 CockroachDB Cloud Managed MCP Serverを使うと、Claude Codeから直接、実クラスタに自然言語で質問できます。「直近の購入判断を理由付きで見せて」と聞くだけで、コードを書かずに監査できます。
- 🇬🇧 With CockroachDB Cloud's Managed MCP Server, I can ask Claude Code to query the live cluster in plain English. "Show me the recent purchase decisions and why" — no custom code, just a question.

【操作】`claude /mcp` 接続済みの状態で「decisionsテーブルの直近の購入判断を、理由と結果つきで教えて」を実行し、回答が返るところを見せる

## ⑤ 1:20–1:40 売り越しゼロ（UI: ターミナルで concurrency-test 実行）

- 🇯🇵 CockroachDBの強整合性も効いています。在庫3に対して50件を同時に投げても、確定するのは必ず3件だけ。競合はすべて直列化エラーとして処理され、余分な1件は絶対に生まれません。
- 🇬🇧 CockroachDB's strong consistency is doing real work here too. Fifty concurrent purchase attempts against a stock of three — exactly three get confirmed, every time. No extra code, no locks I had to write myself.

【操作】`TEST_STOCK=3 TEST_CONCURRENCY=50 npm run db:concurrency` を実行し、`PASS: 売り越しゼロ` のログを見せる

## ⑥ 1:40–2:05 リージョン障害に強い記憶（UI: `npm run db:mr-verify` の出力）

- 🇯🇵 記憶そのものが落ちては意味がありません。ccloud CLIでクラスタをシンガポール・ジャカルタ・ムンバイの3リージョンに構成し、SURVIVE REGION FAILUREを設定しました。全テーブルが実際に3リージョンへ複製されていることを確認しています。
- 🇬🇧 Memory that can go down isn't memory you can trust. I used the ccloud CLI to spread the cluster across three regions — Singapore, Jakarta, and Mumbai — and configured SURVIVE REGION FAILURE. Every table is verifiably replicated across all three.

【操作】`npm run db:mr-verify` を実行し、`replicated across [...]` の3リージョン分の出力を見せる

## ⑦ 2:05–2:30 AWSの土台（UI: `agentcore invoke` の実行、Vercelダッシュボード）

- 🇯🇵 エージェント自身はAmazon Bedrock AgentCore Runtime上でコンテナとして動いています。頭脳はClaude Sonnet 4.6、記憶の埋め込みはTitan Text Embeddings V2。承認待ちの一時状態だけはDynamoDBに置いて、確定した記憶だけをCockroachDBに残します。
- 🇬🇧 The agent itself runs as a container on Amazon Bedrock AgentCore Runtime — not my laptop. Claude Sonnet 4.6 handles the reasoning, Titan Text Embeddings V2 makes the memory searchable. DynamoDB holds only the short-lived approval state; CockroachDB keeps the permanent record.

【操作】`agentcore invoke '{"prompt": "..."}'` を実行し、AWS上のエージェントが応答するところを見せる

## ⑧ 2:30–2:50 締め（UI: ダッシュボードのRecent decisions全体）

- 🇯🇵 承認ゲートは支出のポリシーを守るためのもの。売り越しを防いでいるのはCockroachDBの強整合性そのものです。wallet-memory——財布を持つエージェントの記憶は、頭の中ではなくCockroachDBにあります。
- 🇬🇧 The approval gate protects spending policy. What actually prevents overselling is CockroachDB's own consistency. wallet-memory: a wallet-holding agent whose memory lives in CockroachDB, not in its own head.

【最終カード】wallet-memory.vercel.app · github.com/yama3133/wallet-memory · CockroachDB × AWS Hackathon

---

## 収録チェックリスト（実行順）

1. `cd ~/wallet-memory && npm run dev` でローカル起動、または本番 https://wallet-memory.vercel.app を使う
2. `cd ~/wallet-memory/agent && source .venv/bin/activate` → `WALLET_AGENT_AUTO_APPROVE=0` を確認
3. ②③用: `python agent.py run "在庫を見て、まだ余裕があれば1つ買っておいて"` を実行しながら画面を録画、承認カードが出たらブラウザでApprove
4. ④用: `claude /mcp` が `cockroachdb-cloud` に接続済みか確認してから質問を投げる
5. ⑤用: `TEST_STOCK=3 TEST_CONCURRENCY=50 npm run db:concurrency`
6. ⑥用: `npm run db:mr-verify`
7. ⑦用: `agentcore invoke '{"prompt": "check the drop and buy one if there is room"}'`（AUTO_APPROVEはAgentCore側の環境変数なのでデプロイ時の設定のまま）

※ ②〜⑦はそれぞれ単独でも数十秒〜数分かかるため、実際の収録は各操作を先に撮ってから編集で尺を詰める想定。台本の秒数は編集後の目安。
