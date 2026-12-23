# Ask your finances with an LLM

Three ways to ask questions about your Money Forward data, from most capable to simplest. All of them read a
**read-only snapshot** of the database, never the live one.

| Path                                        | Best for                                                           | Where your data goes                                    |
| ------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| A. Claude (Haiku) + MCP tools               | Accurate answers; the tools reuse the dashboard's own calculations | The question and the tool results are sent to Anthropic |
| B. Claude Code (Haiku) + SQL                | Ad-hoc questions, fast, cheap                                      | Same as A                                               |
| C. Local Qwen (or any local model) + digest | Fully private, works with small models                             | Nothing leaves your network                             |

Files in this folder: [CONTEXT.md](CONTEXT.md) (system prompt: data conventions, schema, category glossary),
[QUERIES.md](QUERIES.md) (tested SQL recipes). The snapshot and digest are real personal data. They are written to
`data/snapshot/`, which is gitignored: never commit or share them.

## 1. Get a snapshot (all paths)

```sh
./scripts/db-snapshot.sh                                              # consistent copy from the server
node scripts/finance-digest.mjs > data/snapshot/digest.md             # compact Markdown summary (~10 KB)
node scripts/check-llm-queries.mjs data/snapshot/moneyforward.db      # optional: confirms every recipe runs
```

`db-snapshot.sh` uses ssh (set `MF_HOST=user@server`) and SQLite's `VACUUM INTO`, so the live
database is untouched. The data only changes when the crawler runs (06:30 and 15:30 JST), so refresh after that.
Requires Node 26 on this machine (`node:sqlite`) and the `sqlite3` command.

## 2A. Haiku with MCP tools

The repo ships a read-only MCP server (`apps/mcp`, 28 tools: transactions by month, summaries, category totals,
holdings, asset history, risk and savings analyses). Build it once, then point it at the snapshot:

```sh
pnpm --filter @mf-dashboard/mcp build
claude mcp add moneyforward --env DB_PATH="$PWD/data/snapshot/moneyforward.db" -- node "$PWD/apps/mcp/dist/index.cjs"
claude --model haiku
```

Claude Desktop: add the same command to `claude_desktop_config.json` (see `apps/mcp/README.md`, written in Japanese).
Start the chat with: _"Read docs/llm/CONTEXT.md first. Answer using the moneyforward tools."_

## 2B. Haiku in Claude Code with SQL

```sh
claude --model haiku
```

> Read docs/llm/CONTEXT.md and docs/llm/QUERIES.md. Using `sqlite3 -readonly data/snapshot/moneyforward.db`, what
> were my 10 latest expenses?

Approve the `sqlite3 -readonly` command when asked. Keep it read-only: do not allow write access to `data/snapshot/`.

## 2C. Local Qwen (private)

Small local models are unreliable at writing SQL, so give them the digest instead:

1. In your chat UI (Open WebUI, Ollama, LM Studio, ...), set the contents of `CONTEXT.md` as the **system prompt**.
2. Paste `data/snapshot/digest.md` into the first message, or attach it as a document.
3. Ask. Prefer a model with at least a 16k context, and a recent Qwen at 14B or more for the tables.

The digest contains: data freshness, account sync status, net worth, balance per account, assets by category,
liabilities, this month's income and spending by category, change vs last month, 12-month trend, the latest 30
expenses, the biggest expenses of the last 30 days and likely subscriptions. For anything older or more detailed, ask
the model to name the recipe in `QUERIES.md`, run it yourself with
`sqlite3 -readonly -header -column data/snapshot/moneyforward.db "<sql>"`, and paste the result back.

## Example questions

- What are my latest 10 expenses? Anything unusual?
- How much did I spend this month so far, and how does that compare with last month by category?
- What is my net worth now and how has it moved over the last 12 months?
- Which subscriptions am I paying, and what do they cost per month?
- Which category grew the most over the last 3 months?
- Is any account out of date or failing to sync?

## Notes and limits

- Raw SQL totals ignore transfers. The dashboard also applies group-aware transfer rules (see
  `docs/architecture/transfer-logic.md`), so for a user-defined group the MCP tools are more exact than the recipes.
- Merchant descriptions are bank text, often half-width katakana or romanised Japanese. Ask the model to search with
  `LIKE` on a few spellings.
- The data is only as fresh as the last crawl. The model should check the freshness recipe first (CONTEXT.md says so).
- Treat answers as analysis, not financial advice. Spot-check a number against the dashboard before acting on it.
