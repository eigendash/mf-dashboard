#!/usr/bin/env bash
# Run ON the server in a real terminal (ssh -t). One-time approval of this browser with Money Forward:
# the crawler logs in, Money Forward emails a 6-digit code, you type it here, the approved session is
# saved in the crawler-state volume, and a first scrape runs. Later scheduled runs reuse the session.
set -euo pipefail
cd "$(dirname "$0")/.."
exec docker compose -f compose.lan.yml exec -w /app/apps/crawler \
  -e SKIP_REFRESH=true -e DEBUG=true -e CRAWLER_RUN_SOURCE=manual \
  crawler node --import tsx src/index.ts
