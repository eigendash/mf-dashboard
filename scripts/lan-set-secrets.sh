#!/usr/bin/env bash
# Run ON the server. Prompts (hidden input) for the Money Forward login and a dashboard login, writes them to
# ./secrets/ (mode 400) and generates .env (mode 600). Nothing is echoed, logged, or sent anywhere.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p secrets data
chmod 700 secrets

write_secret() { # name value
  rm -f "secrets/$1"
  printf '%s' "$2" > "secrets/$1"
  chmod 400 "secrets/$1"
}

read -r -p "Money Forward username/email: " mf_user
read -r -s -p "Money Forward password: " mf_pass; echo
read -r -p "Dashboard login name [admin]: " dash_user; dash_user=${dash_user:-admin}
read -r -s -p "Dashboard password (new, for this site): " dash_pass; echo
read -r -s -p "Repeat dashboard password: " dash_pass2; echo
[[ -n "$mf_user" && -n "$mf_pass" && -n "$dash_pass" ]] || { echo "empty value, aborting"; exit 1; }
[[ "$dash_pass" == "$dash_pass2" ]] || { echo "dashboard passwords differ, aborting"; exit 1; }

write_secret mf_username "$mf_user"
write_secret mf_password "$mf_pass"
write_secret dashboard_htpasswd "$dash_user:$(printf '%s' "$dash_pass" | openssl passwd -6 -stdin)"$'\n'
# nginx workers run as a different user than the owner, so this file (a SHA-512 hash, not the password) must be
# world-readable; the secrets/ directory is mode 700, which keeps other host users out.
chmod 444 secrets/dashboard_htpasswd

if [[ ! -f .env ]]; then
  read -r -p "Address to publish on [127.0.0.1]: " bind; bind=${bind:-127.0.0.1}
  read -r -p "Dashboard URL [https://$bind:3100]: " url; url=${url:-https://$bind:3100}
  {
    echo "COMPOSE_FILE=compose.lan.yml"
    echo "PROXY_BIND=$bind"
    echo "DASHBOARD_URL=$url"
    echo "REFRESH_TOKEN=$(openssl rand -hex 32)"
    echo "HOST_UID=$(id -u)"
    echo "HOST_GID=$(id -g)"
  } > .env
  chmod 600 .env
fi
echo "Done. Files in secrets/: $(ls secrets | tr '\n' ' ')"
echo "Next: ./scripts/lan-gen-proxy-cert.sh, then docker compose up -d --build"
