#!/usr/bin/env bash
# Run ON the server. Lets the crawler categorise transactions with your own Claude plan, through Claude Code.
# First run `claude setup-token` on any computer with a browser. It prints a token that lasts one year.
# The token is read with hidden input and stored only in .env (mode 600).
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
[[ -f .env ]] || { echo "No .env here. Run ./scripts/lan-set-secrets.sh first."; exit 1; }

read -r -s -p "Token from 'claude setup-token': " token; echo
token=${token//[[:space:]]/}
[[ "$token" == sk-ant-oat* ]] || { echo "That is not a setup-token token (it starts with sk-ant-oat), aborting"; exit 1; }

tmp=$(mktemp .env.XXXXXX)
trap 'rm -f "$tmp"' EXIT
grep -vE '^(CLAUDE_CODE_OAUTH_TOKEN|CLAUDE_CODE_VERSION|CATEGORY_AI_PROVIDER|CATEGORY_AI_MODEL)=' .env > "$tmp" || true
{
  echo "CLAUDE_CODE_VERSION=${CLAUDE_CODE_VERSION:-2.1.357}"
  echo "CATEGORY_AI_PROVIDER=claude-code"
  echo "CATEGORY_AI_MODEL=claude-haiku-5-5"
  echo "CLAUDE_CODE_OAUTH_TOKEN=$token"
} >> "$tmp"
chmod 600 "$tmp"
mv "$tmp" .env
echo "Saved. Next: docker compose up -d --build"
