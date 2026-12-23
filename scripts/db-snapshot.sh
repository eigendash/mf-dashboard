#!/usr/bin/env bash
# Pulls a consistent read-only copy of the production database from the server into data/snapshot/ (gitignored,
# mode 600) so LLM tools can query it without touching the live database. Needs ssh access to the server.
#   MF_HOST (required, for example user@server)   MF_REMOTE_DIR (default mf-dashboard)   MF_SNAPSHOT_DIR
# This replaces data/snapshot/moneyforward.db. If you build data/recategorise from that file, set MF_SNAPSHOT_DIR to
# another folder instead (docs/true-cash-flow.md).
set -euo pipefail
HOST="${MF_HOST:?Set MF_HOST to user@server}"
REMOTE_DIR="${MF_REMOTE_DIR:-mf-dashboard}"
DEST="${MF_SNAPSHOT_DIR:-$(cd "$(dirname "$0")/.." && pwd)/data/snapshot}"
umask 077
mkdir -p "$DEST"

# VACUUM INTO writes a transactionally consistent copy even while the crawler is writing.
ssh "$HOST" "cd $REMOTE_DIR && rm -f data/.snapshot.db && docker compose -f compose.lan.yml exec -T crawler node -" <<'JS'
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync("/app/data/moneyforward.db", { readOnly: true });
db.exec("VACUUM INTO '/app/data/.snapshot.db'");
JS
scp -q "$HOST:$REMOTE_DIR/data/.snapshot.db" "$DEST/moneyforward.db.tmp"
ssh "$HOST" "rm -f $REMOTE_DIR/data/.snapshot.db"
mv "$DEST/moneyforward.db.tmp" "$DEST/moneyforward.db"
chmod 600 "$DEST/moneyforward.db"
echo "integrity: $(sqlite3 -readonly "$DEST/moneyforward.db" 'pragma integrity_check')"
echo "snapshot: $DEST/moneyforward.db ($(du -h "$DEST/moneyforward.db" | cut -f1))"
