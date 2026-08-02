# wallet-memory

**A wallet-holding purchase agent whose decisions live in CockroachDB — not in its own head.**

🔗 **Live app:** https://wallet-memory.vercel.app
Built for the **CockroachDB × AWS Hackathon — Build with Agentic Memory**

**English** | [日本語](README.ja.md)

---

Most agent demos keep "memory" in a prompt or a vector store bolted on the side. wallet-memory does something narrower but more honest: it gives a single autonomous purchasing agent a **wallet**, a **human approval gate**, and a **persistent memory of every decision it has made** — all backed by CockroachDB, so that memory survives a crash, a redeploy, or losing an entire region.

The agent watches a limited-stock "drop", decides when to buy, asks a human to approve, and — whatever the outcome — writes the decision back to CockroachDB. The next time it considers a purchase, it recalls semantically similar past decisions before acting.

## What CockroachDB tools this uses, and how

| Tool | How the agent actually uses it |
|---|---|
| **Distributed Vector Indexing** | Every purchase decision's justification is embedded (Bedrock Titan Text Embeddings V2, 1024-dim) and stored in `decisions.embedding VECTOR(1024)` with a `VECTOR INDEX (product_id, embedding)`. Before asking for approval, the agent calls `recall_similar_decisions` to pull the closest past decisions by `<->` distance and folds them into its justification ("I bought at this same stock level before and it went through"). See [`db/migrations/0002_decisions.sql`](db/migrations/0002_decisions.sql) and [`agent/tools/memory.py`](agent/tools/memory.py). |
| **CockroachDB Cloud Managed MCP Server** | Configured project-scoped in [`.mcp.json`](.mcp.json). Used as a **read-only audit surface**: connect Claude Code to the live cluster and ask it in natural language to explain recent purchase decisions — it calls `list_databases` / `list_tables` / `select_query` directly against `decisions` and `products`, no custom backend. Caught real data-quality issues this way (see *Known limitations*). |
| **ccloud CLI** *(bonus, not required)* | Used to take the cluster from single-region to a genuine 3-region topology (`ap-southeast-1` / `ap-southeast-3` / `ap-south-1`) and to inspect available regions before configuring `ALTER DATABASE ... SURVIVE REGION FAILURE`. |

Beyond the two required tools, the **structured transactional data** itself is load-bearing: `products` / `inventory` / `orders` implement the classic zero-oversell pattern (conditional `UPDATE ... WHERE stock > 0` inside a transaction, retried on CockroachDB's `40001` serialization-failure code) — verified under 20–50 concurrent purchase attempts against a stock of 3–5 with zero oversells every time ([`db/concurrency-test.ts`](db/concurrency-test.ts)).

## What AWS services this uses, and how

| Service | Role |
|---|---|
| **Amazon Bedrock** | `us.anthropic.claude-sonnet-4-6` runs the agent's reasoning (Strands Agent framework). `amazon.titan-embed-text-v2:0` produces the 1024-dim embeddings for agentic memory. |
| **Amazon Bedrock AgentCore Runtime** | Hosts the agent itself as a container (`agent/Dockerfile`), so the agent process runs on AWS, not on a laptop. Deployed with `agentcore deploy`; invoked with `agentcore invoke`. |
| **Amazon DynamoDB** | `wallet_memory_approvals` — the ephemeral side of the memory system. Holds `PENDING` approval requests with a TTL; once a human decides (or the request times out), the *durable* record moves into CockroachDB via `agent/tools/memory.py`. |

## Why the approval gate is a separate concern from memory

Approving is not what stops overselling — CockroachDB's transaction isolation already guarantees that regardless of whether a human is in the loop. The approval gate exists purely as a **spending policy control**: a human decides whether *this* purchase, at *this* price, is worth making. That decision — approved, rejected, or expired — is exactly what gets written to `decisions`, because a policy decision is precisely the kind of thing an agent should remember.

One design fix worth calling out: earlier in development, `request_purchase_approval` and `execute_purchase` were separate tools, which meant a model that got APPROVED but forgot to call the second tool would silently lose both the purchase *and* the memory of it. The fix was structural, not a prompt tweak: approval and purchase execution now happen inside a single tool call, so there is no model turn in between where the outcome can be dropped. See the `d02026b` commit for the before/after.

## Data model

```
products(id uuid PK, name, drop_name)
inventory(id uuid PK, product_id, stock)          -- the row every purchase races for
orders(id uuid PK, product_id, user_ref, status, region)
decisions(id uuid PK, product_id, order_id, outcome, justification, embedding VECTOR(1024))
```

`decisions.order_id` is null for rejected/expired decisions — the agent remembers what it *didn't* buy and why, not just confirmed purchases.

## Internationalization

9 languages — English, 日本語, 中文, 한국어, Français, Deutsch, Español, Português, العربية — including full right-to-left layout for Arabic. See [`lib/i18n.ts`](lib/i18n.ts).

## Architecture

```
┌─────────────┐      approve/reject      ┌──────────────────┐
│  Next.js UI │ ───────────────────────► │   DynamoDB        │
│  (Vercel)   │ ◄─────────────────────── │ wallet_memory_    │
└──────┬──────┘      pending queue       │   approvals (TTL) │
       │ inventory / purchase API        └─────────┬─────────┘
       ▼                                            │ approved/rejected/expired
┌─────────────┐   check_drop_status /               ▼
│  CockroachDB │ ◄── request_purchase_approval ┌───────────────┐
│  Basic, 3    │      recall_similar_decisions │ Strands Agent │
│  regions     │ ──────────────────────────────┤ (Bedrock      │
│  (SURVIVE    │   decisions + embeddings      │  AgentCore    │
│  REGION      │                               │  Runtime)     │
│  FAILURE)    │                               └───────────────┘
└─────────────┘
```

## Getting started

Prereqs: Node 20+, Python 3.11+, the [Vercel CLI](https://vercel.com/docs/cli), a CockroachDB Cloud account, an AWS account with Bedrock access.

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL (CockroachDB connection string)

npm run db:migrate     # products / inventory / orders / decisions
npm run db:seed        # seed one drop product
npm run dev            # http://localhost:3160 (see package.json)
```

Run the agent locally:

```bash
cd agent
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL, AWS_REGION, DROPZERO_BASE_URL
python agent.py run "check the drop and buy one if there's room"
```

### Demos

```bash
# Zero-oversell under concurrent load:
TEST_STOCK=5 TEST_CONCURRENCY=20 npm run db:concurrency

# Verify multi-region replica placement (SURVIVE REGION FAILURE):
npm run db:mr-verify
```

## Known limitations

- **Live region-failure injection wasn't demonstrated.** CockroachDB Cloud's disruption-simulation feature (`ccloud cluster disruption`) returned `403 Cluster disruption is not enabled for this organization` on this account. The 3-region `SURVIVE REGION FAILURE` configuration and actual replica placement across all three regions is verified via `SHOW REGIONS` / `SHOW RANGES` instead of a live outage.
- **A confirmed-but-unrecorded gap for the LLM's own tool-call decisions is now closed** for the approve→purchase path (see above), but the design still relies on the model deciding to call `recall_similar_decisions` at all — it isn't enforced deterministically.
- **The `decisions` table only has embeddings from purchases made after Vector Indexing was added** — a handful of earlier rows have `embedding IS NULL` and are excluded from recall, by design (`WHERE embedding IS NOT NULL`).

## Project layout

```
app/                    Next.js app (dashboard + API routes)
  api/inventory         GET current stock
  api/purchase          POST buy, OCC retry on 40001
  api/approvals         GET pending / POST approve|reject (DynamoDB)
  api/decisions         GET recent agentic-memory records (CockroachDB)
components/             DropStatus, ApprovalCard/Queue, MemoryPanel, LanguageSwitcher
lib/                    db connection, purchase logic, i18n
db/                     schema migrations, seed, concurrency test, multi-region verify
agent/                  Strands Agent (Python), Dockerfile for AgentCore Runtime
  tools/                dropzero.py (drop API client), memory.py (embed + recall), approvals.py
infra/                  DynamoDB table (CloudFormation)
.mcp.json               CockroachDB Cloud Managed MCP Server (project-scoped)
```

## Credits

Built on top of two earlier personal projects: [dsql-drop-app](https://github.com/yama3133/dsql-drop-app) (zero-oversell drop mechanics, originally on Amazon Aurora DSQL) and [wallet-agent](https://github.com/yama3133/wallet-agent) (approval-gated purchasing agent). Ported to CockroachDB and extended with agentic memory for this hackathon.

## License

[MIT](LICENSE)
