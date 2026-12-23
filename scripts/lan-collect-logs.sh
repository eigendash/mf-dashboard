#!/usr/bin/env bash
# Hourly log + telemetry collector for the LAN stack. Keeps MF_LOG_RETENTION_DAYS (default 60) of:
#   <day>/<service>.log[.gz]       raw container logs (web, crawler, proxy) with Docker timestamps
#   errors/<day>.log               failure lines (ERROR/WARN/crit/5xx), failed or stale crawler runs
#   telemetry/runs/*.json          one snapshot per finished crawler run (status, progress, timeline)
#   telemetry/status.csv           container state / health / restarts, hourly
#   telemetry/resources.csv        cpu, memory, db size, saved-session age, disk use, hourly
#   failures/*.png                 crawler failure screenshots (may contain account data: keep private)
# Logs live OUTSIDE the repo directory so redeploys (rsync --delete) never remove them.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOGS="${MF_LOGS_DIR:-$HOME/mf-dashboard-logs}"
RETENTION_DAYS="${MF_LOG_RETENTION_DAYS:-60}"
STALE_HOURS="${MF_STALE_SUCCESS_HOURS:-26}"
COMPOSE=(docker compose -f "$ROOT/compose.lan.yml")
SERVICES=(web crawler proxy)

umask 077
mkdir -p "$LOGS"/{state,errors,failures,telemetry/runs}
now_iso="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
day="$(date +%F)"
mkdir -p "$LOGS/$day"

# --- container logs: [last collection, now) so nothing is duplicated or missed -------------------
for svc in "${SERVICES[@]}"; do
  cid="$("${COMPOSE[@]}" ps -q "$svc" 2>/dev/null | head -n1 || true)"
  [[ -n "$cid" ]] || { echo "$now_iso $svc: container not found" >> "$LOGS/errors/$day.log"; continue; }
  since="$(cat "$LOGS/state/$svc.last" 2>/dev/null || echo 2000-01-01T00:00:00Z)"
  chunk="$(mktemp)"
  docker logs --timestamps --since "$since" --until "$now_iso" "$cid" > "$chunk" 2>&1 || true
  if [[ -s "$chunk" ]]; then
    cat "$chunk" >> "$LOGS/$day/$svc.log"
    case "$svc" in
      proxy) pat='\[(crit|error|alert|emerg)\]|" 5[0-9][0-9] ' ;;
      *)     pat='ERROR|\[WARN\]|WARN|Error:|[Ff]ailed|FATAL|[Uu]nhandled|ECONN|EACCES' ;;
    esac
    grep -E "$pat" "$chunk" | sed "s/^/[$svc] /" >> "$LOGS/errors/$day.log" || true
  fi
  rm -f "$chunk"
  echo "$now_iso" > "$LOGS/state/$svc.last"
done

# --- telemetry: container health ------------------------------------------------------------------
[[ -f "$LOGS/telemetry/status.csv" ]] || echo "ts,service,state,health,restarts" > "$LOGS/telemetry/status.csv"
for svc in "${SERVICES[@]}"; do
  cid="$("${COMPOSE[@]}" ps -q "$svc" 2>/dev/null | head -n1 || true)"
  [[ -n "$cid" ]] || { echo "$now_iso,$svc,missing,," >> "$LOGS/telemetry/status.csv"; continue; }
  docker inspect -f "$now_iso,$svc,{{.State.Status}},{{if .State.Health}}{{.State.Health.Status}}{{end}},{{.RestartCount}}" "$cid" >> "$LOGS/telemetry/status.csv"
done

# --- telemetry: resources ---------------------------------------------------------------------------
[[ -f "$LOGS/telemetry/resources.csv" ]] || echo "ts,service,cpu_percent,mem_usage" > "$LOGS/telemetry/resources.csv"
docker stats --no-stream --format '{{.Name}},{{.CPUPerc}},{{.MemUsage}}' $(for s in "${SERVICES[@]}"; do "${COMPOSE[@]}" ps -q "$s"; done) 2>/dev/null \
  | sed "s/^/$now_iso,/" >> "$LOGS/telemetry/resources.csv" || true
[[ -f "$LOGS/telemetry/host.csv" ]] || echo "ts,db_bytes,saved_session_age_seconds,disk_used_percent" > "$LOGS/telemetry/host.csv"
db_bytes="$(stat -c %s "$ROOT/data/moneyforward.db" 2>/dev/null || echo 0)"
session_age=""
if sess_mtime="$("${COMPOSE[@]}" exec -T crawler stat -c %Y /app/crawler-state/auth-state.json 2>/dev/null)"; then
  session_age="$(( $(date +%s) - sess_mtime ))"
fi
echo "$now_iso,$db_bytes,$session_age,$(df --output=pcent "$ROOT" | tail -1 | tr -dc 0-9)" >> "$LOGS/telemetry/host.csv"

# --- telemetry: crawler runs (state file only keeps the latest run) + failure / staleness checks -----
python3 - "$ROOT/data/crawler-run-state.json" "$LOGS" "$now_iso" "$day" "$STALE_HOURS" <<'PY'
import json, os, re, shutil, sys, datetime as dt
state_path, logs, now_iso, day, stale_hours = sys.argv[1:6]
runs = os.path.join(logs, "telemetry", "runs")
err = os.path.join(logs, "errors", f"{day}.log")
def parse(ts):
    return dt.datetime.fromisoformat(ts.replace("Z", "+00:00"))
def note(msg):
    with open(err, "a") as f:
        f.write(f"{now_iso} [collector] {msg}\n")
try:
    st = json.load(open(state_path))
except Exception as e:
    note(f"cannot read crawler-run-state.json: {e}")
    sys.exit(0)
if st.get("finishedAt"):
    name = re.sub(r"[^0-9A-Za-z_.-]", "-", f"{st['startedAt']}_{st.get('source','?')}_{st.get('runStatus','?')}") + ".json"
    dest = os.path.join(runs, name)
    if not os.path.exists(dest):
        shutil.copyfile(state_path, dest)
        if st.get("runStatus") != "success":
            note(f"crawler run {st.get('runId')} ended with status {st.get('runStatus')} reason={st.get('reason')}")
# newest successful run across all snapshots
last_ok = None
for fn in os.listdir(runs):
    if fn.endswith("_success.json"):
        try:
            d = json.load(open(os.path.join(runs, fn)))
            t = parse(d["finishedAt"])
        except Exception:
            continue
        if last_ok is None or t > last_ok:
            last_ok = t
if last_ok is not None:
    age_h = (dt.datetime.now(dt.timezone.utc) - last_ok).total_seconds() / 3600
    if age_h > float(stale_hours):
        note(f"STALE: no successful crawler run for {age_h:.1f}h (limit {stale_hours}h) - saved session may have expired; run scripts/lan-mf-login.sh")
PY

# --- failure screenshots ------------------------------------------------------------------------------
if compgen -G "$ROOT/debug/*.png" > /dev/null; then
  cp -n "$ROOT"/debug/*.png "$LOGS/failures/" 2>/dev/null || true
fi

# --- compress old days, prune past retention ---------------------------------------------------------
find "$LOGS" -mindepth 2 -maxdepth 2 -name '*.log' -mtime +2 -exec gzip -q {} + 2>/dev/null || true
find "$LOGS" -type f -mtime "+$RETENTION_DAYS" -not -path "$LOGS/state/*" -delete
find "$LOGS" -mindepth 1 -type d -empty -not -path "$LOGS/state*" -not -path "$LOGS/errors" -not -path "$LOGS/failures" -not -path "$LOGS/telemetry*" -delete 2>/dev/null || true
find "$ROOT/debug" -type f -mtime "+$RETENTION_DAYS" -delete 2>/dev/null || true
# CSVs are append-only: drop rows older than the retention window (keep the header)
for f in status resources host; do
  csv="$LOGS/telemetry/$f.csv"
  cutoff="$(date -u -d "-$RETENTION_DAYS days" +%Y-%m-%dT%H:%M:%SZ)"
  awk -F, -v c="$cutoff" 'NR==1 || $1 >= c' "$csv" > "$csv.tmp" && mv "$csv.tmp" "$csv"
done
