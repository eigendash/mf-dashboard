#!/usr/bin/env bash
# Run ON the server. Installs an hourly systemd *user* timer that runs scripts/lan-collect-logs.sh (60-day retention).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
chmod +x "$ROOT/scripts/lan-collect-logs.sh"
D="$HOME/.config/systemd/user"; mkdir -p "$D"
cat > "$D/mf-dashboard-logs.service" <<UNIT
[Unit]
Description=mf-dashboard log and telemetry collection (60-day retention)
After=docker.service

[Service]
Type=oneshot
ExecStart=$ROOT/scripts/lan-collect-logs.sh
UNIT
cat > "$D/mf-dashboard-logs.timer" <<'UNIT'
[Unit]
Description=Hourly mf-dashboard log collection

[Timer]
OnCalendar=hourly
RandomizedDelaySec=120
Persistent=true

[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now mf-dashboard-logs.timer
loginctl enable-linger "$USER" || true
echo "Installed. Next run: systemctl --user list-timers mf-dashboard-logs"
echo "Run now:  systemctl --user start mf-dashboard-logs   |   Logs dir: ${MF_LOGS_DIR:-$HOME/mf-dashboard-logs}"
