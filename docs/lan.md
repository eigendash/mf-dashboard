# LAN-only setup

Runs the dashboard and crawler on a home server and publishes them on your network only. It needs no Cloudflare
account and no 1Password. To reach the dashboard from the internet, use the Cloudflare setup in
[setup.md](setup.md) instead.

```text
browser ──TLS──> nginx login proxy ──> web ──> SQLite (data/)
                 only published port    crawler ──> Money Forward
```

## Choose a setup

|                     | LAN only (this page)              | Cloudflare ([setup.md](setup.md), Japanese) |
| ------------------- | --------------------------------- | ------------------------------------------- |
| Reachable from      | Your network or VPN               | The internet, after a Google login          |
| Compose file        | `compose.lan.yml`                 | `compose.yml`                               |
| Settings            | `.env.lan.example`                | `.env.example`, `terraform/`                |
| Dashboard login     | User name and password in nginx   | Cloudflare Access                           |
| Money Forward login | Files in `secrets/`, emailed code | 1Password service account                   |

## Install

You need Docker with Compose and `openssl` on a Linux server. Run these in the repository on the server:

```sh
./scripts/lan-set-secrets.sh          # asks for both logins and the address, writes secrets/ and .env
./scripts/lan-gen-proxy-cert.sh       # TLS certificate for the login proxy
docker compose up -d --build
./scripts/lan-mf-login.sh             # once: type the code Money Forward emails you
./scripts/lan-install-log-retention.sh   # optional: hourly log collection
```

`COMPOSE_FILE` in `.env` makes plain `docker compose` commands use `compose.lan.yml`.

The proxy listens on `127.0.0.1` until you set `PROXY_BIND` to the server's LAN address. The certificate is
self-signed, so a browser warns until you trust `secrets/proxy_tls.crt` on that device or put a reverse proxy with a
trusted certificate in front.

## Security

- Only the proxy publishes a port. Never publish `web`: `TRUSTED_PROXY_AUTH=true` makes it trust every request.
- Do not forward the port from your router. Use a VPN for access from outside.
- Logins are in `secrets/` (directory mode 700) and reach the containers as Docker secrets, not in an image or in
  `.env`. `.env` holds the refresh token and any AI key: keep it at mode 600.
- Failed logins are limited to 6 a minute per client, then answered with HTTP 429.
- The containers drop Linux capabilities and cannot gain new privileges.
- Automated access may breach Money Forward's terms. That risk is yours.

### Reverse proxy in front

Set `TRUSTED_PROXY_IP` to its address, so that failed logins are limited per client and not for everyone at once. Have
it pin `secrets/proxy_tls.crt` instead of skipping certificate checks. For Caddy:

```caddyfile
dashboard.example.com {
  reverse_proxy https://192.0.2.20:3100 {
    transport http {
      tls_trust_pool file /etc/caddy/mf-dashboard.crt
    }
  }
}
```

To rotate the certificate, run `lan-gen-proxy-cert.sh` again, copy the file to the reverse proxy, then run
`docker compose up -d --force-recreate proxy` and reload the reverse proxy.

## Money Forward device approval

Money Forward emails a 6-digit code to a new device. `lan-mf-login.sh` asks for it once. The approved session is saved in
the `crawler_auth_state` volume and used by the scheduled runs at 06:30 and 15:30 JST. `docker compose down -v`
deletes it. If the session expires, scheduled runs fail with a message that names the script.

`LOGIN_TRACE=true` saves a screenshot of each login step in `debug/`. They show your email address, so delete them
afterwards.

## Operate

- **Update from another computer:** copy the repository without `.env`, `secrets/`, `data/` and `debug/`, then run
  `docker compose up -d --build`. Recreate the proxy after changing `docker/lan/nginx.conf.template`.
- **Refill the full history:**
  `docker compose exec -T -w /app/apps/crawler -e SCRAPE_MODE=history crawler node --import tsx src/index.ts`
- **Read what Money Forward already has**, without its bank refresh: add `-e SKIP_REFRESH=true`.
- **Back up** `data/` and `secrets/`. Both are personal: keep the copies encrypted.

## Logs

`lan-install-log-retention.sh` installs an hourly systemd user timer that writes to `~/mf-dashboard-logs/` (mode 700)
and deletes anything older than 60 days (`MF_LOG_RETENTION_DAYS`).

| Path                             | Content                                                                 |
| -------------------------------- | ----------------------------------------------------------------------- |
| `<date>/{web,crawler,proxy}.log` | Container logs, compressed after 2 days                                 |
| `errors/<date>.log`              | Errors, failed runs, and `STALE` when no run has succeeded for 26 hours |
| `telemetry/`                     | One file per crawler run, container state, CPU, memory and disk         |
| `failures/*.png`                 | Screenshots of failed runs. They can show account data                  |

Recreating a container deletes its Docker log, so run `./scripts/lan-collect-logs.sh` before an update.

## AI

Insights and chat need `AI_PROVIDER`, `AI_MODEL` and `AI_API_KEY` in `.env`. Leave them empty to turn AI off. With a
hosted provider your finance data is sent to it.

To keep the data on your network, point `AI_BASE_URL` at an OpenAI-compatible server and set `AI_PROVIDER=openai`:

```dotenv
COMPOSE_FILE=compose.lan.yml:compose.lan.ai.yml
AI_NETWORK=mf-ai
AI_PROVIDER=openai
AI_MODEL=local
AI_BASE_URL=http://ai-gateway:4000/v1
AI_API_KEY=<key limited to this model>
```

`compose.lan.ai.yml` joins an existing Docker network. Attach only the model gateway to it, because `web` trusts
whatever can reach it. The chat can run read-only SQL over your database, so do not use a server you do not control.

## Categories for QUICPay and other card wallets

Money Forward reuses a corrected category only for later entries with exactly the same text on the same card. A QUICPay
entry reads `QUICPay利用(QP/SHOP)` at first and `QP/SHOP` once settled, and small shops start as 電子マネー.

The crawler can correct new entries by part of the text. Create `data/category-rules.json`:

```json
{
  "reclassify": [{ "category": "現金・カード", "subCategory": "電子マネー" }],
  "rules": [
    { "descriptionContains": "QP/ニユ-デイズ", "category": "食費", "subCategory": "食料品" }
  ],
  "llm": { "enabled": false }
}
```

- **This writes to your Money Forward account.** Only new entries that are uncategorised or listed in `reclassify` change.
- A rule's category must exist in Money Forward. The first matching rule wins.
- `"llm": { "enabled": true }` lets the configured model choose for entries no rule matches, up to `maxPerRun` a run (default 5).
  It sees expenses only. Each request holds the date, amount, description and the category list.
- `"onlyRuleCategories": true` inside `llm` offers the model only categories that a rule uses.
- `"rulesOnly": true` on a `reclassify` entry keeps the model away from a category that is often right already.
- To use a different model from insights and chat, set `CATEGORY_AI_PROVIDER`, `CATEGORY_AI_MODEL` and
  `CATEGORY_AI_API_KEY` in `.env`, for example `anthropic` and `claude-haiku-5-5`. It never falls back to `AI_*`.
- To use your own Claude plan (Pro or higher) instead of an API key, run `claude setup-token` on a computer with a
  browser, then `./scripts/lan-set-claude-token.sh` on the server and `docker compose up -d --build`. The crawler then
  runs Claude Code with web search as its only tool, so shop names are also sent to a search engine. It counts towards
  the plan's usage limits, and the token lasts one year. `minConfidence` of 0.7 is a good start.
- A wallet top-up (such as Rakuten Pay's auto charge) names no shop, so no rule can tell what it paid for.

## Demo

`docker compose -f compose.demo.yml up -d --build` serves made-up data on <http://127.0.0.1:3100>. It has no crawler.
