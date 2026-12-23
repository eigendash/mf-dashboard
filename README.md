# MoneyForward ME Dashboard (English, self-hosted)

A dashboard for your [Money Forward ME](https://moneyforward.com/) data. A crawler logs in on a schedule and stores
balances, holdings and transactions in SQLite; a Next.js app shows them as charts and tables, with insights, an AI
chat and a simulator. Fork of [hiroppy/mf-dashboard](https://github.com/hiroppy/mf-dashboard) (MIT); the original
Japanese README is [README.ja.md](README.ja.md).

## What this fork changes

- **English interface.** Labels, charts, insights and the chat prompt are English. Merchant names stay as Money Forward
  provides them.
- **Lighter design.** Built on shadcn-style components over Base UI, with net assets and the budget on the dashboard.
- **Themes.** Cool, Neutral, Warm and Dark, chosen in the header and remembered in the browser.
- **Budget tab.** Monthly and yearly limits, pace, history, and each category's transactions over a year
  ([docs/budget.md](docs/budget.md)).
- **Savings tab.** What each month leaves after bills and card payments, split between dated goals, cash and NISA
  ([docs/savings.md](docs/savings.md)).
- **LAN-only hosting.** The original Cloudflare and 1Password setup still works; this adds one without them.
- **Finance docs for language models** ([docs/llm](docs/llm/README.md)).

## Layout

| Path                           | What                                                  |
| ------------------------------ | ----------------------------------------------------- |
| `apps/web`                     | Next.js dashboard, API, AI chat                       |
| `apps/crawler`                 | Playwright scraper with scheduler (06:30 / 15:30 JST) |
| `apps/mcp`                     | Read-only MCP server over the SQLite data             |
| `apps/simulator`, `packages/*` | Simulator, DB schema and queries, analytics           |

## Try it locally (demo data)

Needs Node 26 and pnpm.

```sh
pnpm install
pnpm --filter @mf-dashboard/db build:demo
pnpm dev        # http://localhost:3000
```

## Self-host

| Setup          | Reachable from                     | Files                                       | Guide                                     |
| -------------- | ---------------------------------- | ------------------------------------------- | ----------------------------------------- |
| **LAN only**   | Your network                       | `compose.lan.yml`, `.env.lan.example`       | [docs/lan.md](docs/lan.md)                |
| **Cloudflare** | The internet, after a Google login | `compose.yml`, `.env.example`, `terraform/` | [docs/setup.md](docs/setup.md) (Japanese) |

LAN only, on the server:

```sh
./scripts/lan-set-secrets.sh
./scripts/lan-gen-proxy-cert.sh
docker compose up -d --build
./scripts/lan-mf-login.sh
```

`data/`, `secrets/` and `.env` hold personal data. They are gitignored and kept out of the images: never commit them.
Automated access may breach Money Forward's terms: your risk.

## Logs and telemetry

`~/mf-dashboard-logs/` on the server (outside the repo) keeps 60 days of container logs, failures (including a
stale-session alert), per-run crawler telemetry and resource CSVs. Details in [docs/lan.md](docs/lan.md).

## Ask your finances with an LLM

[docs/llm/](docs/llm/README.md) has a system prompt, tested SQL recipes and a digest generator for Claude Haiku (via
MCP or SQL) or a local Qwen. It reads a read-only snapshot: `MF_HOST=user@server ./scripts/db-snapshot.sh`.

## Configuration

Optional env vars (see `.env.lan.example` and `.env.example`): `AI_PROVIDER` / `AI_MODEL` / `AI_API_KEY` (insights and chat) and
`AI_BASE_URL` (any OpenAI-compatible server such as LiteLLM or llama.cpp, see [docs/lan.md](docs/lan.md)),
`SLACK_BOT_TOKEN` / `DISCORD_WEBHOOK_URL` (notifications), `SCRAPE_MODE` (`month` or `history`), `SKIP_REFRESH=true`
(don't trigger Money Forward's bank refresh), `LOGIN_TRACE=true` (screenshots of each login step).

## Development

`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm knip`. A pre-commit hook runs format, lint and knip.
A weekly workflow can open a PR with upstream changes (variable `UPSTREAM_SYNC=true` and secret `SYNC_PAT`).

MIT, as upstream: [LICENSE](LICENSE).
