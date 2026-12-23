#!/usr/bin/env bash
# Generates the TLS certificate the nginx login proxy serves (self-signed, ECDSA P-256, valid 5 years) and prints the
# SHA-256 fingerprint. A reverse proxy in front (for example Caddy) pins this exact certificate instead of trusting a CA, so
# traffic between the two is encrypted and cannot be impersonated by another host on the LAN.
#   ./scripts/lan-gen-proxy-cert.sh [address]     (default PROXY_BIND from .env; an IP address or a host name)
# Run again to rotate; then copy secrets/proxy_tls.crt to the reverse proxy and recreate the proxy container.
set -euo pipefail
cd "$(dirname "$0")/.."
ADDRESS="${1:-$(sed -n 's/^PROXY_BIND=//p' .env 2>/dev/null || true)}"
ADDRESS="${ADDRESS:-127.0.0.1}"
[[ "$ADDRESS" =~ ^[0-9.]+$ || "$ADDRESS" == *:* ]] && SAN="IP:$ADDRESS" || SAN="DNS:$ADDRESS"
umask 077
mkdir -p secrets
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -sha256 -days 1825 \
  -subj "/CN=mf-dashboard-proxy" -addext "subjectAltName=${SAN}" -addext "extendedKeyUsage=serverAuth" \
  -keyout secrets/proxy_tls.key -out secrets/proxy_tls.crt 2>/dev/null
chmod 400 secrets/proxy_tls.key   # read by the nginx master process (root) only
chmod 444 secrets/proxy_tls.crt   # public
echo "certificate: secrets/proxy_tls.crt  (${SAN}, 5 years)"
openssl x509 -in secrets/proxy_tls.crt -noout -fingerprint -sha256
