#!/usr/bin/env bash
set -Eeuo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUBLIC_URL=""
usage() {
  cat <<'EOF'
Usage: ./docker_install.sh [--public-url http://203.0.113.10:8787]

Without --public-url, detects this server's public IPv4 using independent
reflectors and deploys at http://DETECTED_PUBLIC_IP:8787. If detection fails
or the reflectors disagree, no .env/secrets are changed; pass --public-url.
Open the selected TCP port in the server firewall/security group. PostgreSQL
remains private.
EOF
}
while (($#)); do
  case "$1" in
    --public-url)
      (($# >= 2)) || { usage >&2; exit 2; }
      PUBLIC_URL="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; usage >&2; exit 2 ;;
  esac
done

command -v docker >/dev/null 2>&1 || { echo 'Docker CLI is required.' >&2; exit 1; }
command -v openssl >/dev/null 2>&1 || { echo 'OpenSSL is required to create issuer secrets.' >&2; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo 'Python 3 is required by this deployment helper.' >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo 'curl is required for post-deploy verification.' >&2; exit 1; }
if docker compose version >/dev/null 2>&1; then COMPOSE=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then COMPOSE=(docker-compose)
else echo 'Docker Compose v2+ is required.' >&2; exit 1
fi
docker info >/dev/null 2>&1 || { echo 'Docker Engine is not reachable; start/check the Docker daemon first.' >&2; exit 1; }

# Detect the externally reachable address before creating or changing any
# deployment configuration or secrets. Do not fall back to a private NIC IP:
# that would produce an unreachable issuer URL and invalidate license claims.
PUBLIC_IP_SOURCE="explicit --public-url"
if [[ -z "$PUBLIC_URL" ]]; then
  fetch_public_ipv4() {
    local url="$1" value
    value="$(curl -4fsS --connect-timeout 3 --max-time 6 "$url" 2>/dev/null)" || return 1
    python3 -c 'import ipaddress,sys
try:
    address=ipaddress.ip_address(sys.argv[1].strip())
    if address.version != 4 or not address.is_global: raise ValueError()
except ValueError:
    raise SystemExit(1)
print(address.compressed)' "$value" 2>/dev/null
  }

  FIRST_IP=""
  SECOND_IP=""
  FIRST_IP="$(fetch_public_ipv4 https://api.ipify.org || true)"
  SECOND_IP="$(fetch_public_ipv4 https://checkip.amazonaws.com || true)"
  if [[ -n "$FIRST_IP" && -n "$SECOND_IP" && "$FIRST_IP" != "$SECOND_IP" ]]; then
    printf 'Public IPv4 detection returned conflicting addresses (%s and %s); no .env or secrets were changed. Retry or pass --public-url http://IP:PORT.\n' "$FIRST_IP" "$SECOND_IP" >&2
    exit 1
  elif [[ -n "$FIRST_IP" && -n "$SECOND_IP" ]]; then
    DETECTED_IP="$FIRST_IP"
    PUBLIC_IP_SOURCE="both public-IP reflectors agreed"
  elif [[ -n "$FIRST_IP" ]]; then
    DETECTED_IP="$FIRST_IP"
    PUBLIC_IP_SOURCE="api.ipify.org (checkip.amazonaws.com unavailable)"
  elif [[ -n "$SECOND_IP" ]]; then
    DETECTED_IP="$SECOND_IP"
    PUBLIC_IP_SOURCE="checkip.amazonaws.com (api.ipify.org unavailable)"
  else
    echo 'Could not detect a public IPv4 address from either public-IP reflector; no .env or secrets were changed. Check outbound HTTPS access or pass --public-url http://IP:PORT.' >&2
    exit 1
  fi
  PUBLIC_URL="http://${DETECTED_IP}:8787"
  printf 'Detected public IPv4: %s (%s).\n' "$DETECTED_IP" "$PUBLIC_IP_SOURCE"
fi

if [[ ! -e "$DIR/.env" ]]; then
  cp "$DIR/.env.example" "$DIR/.env"
fi
chmod 600 "$DIR/.env"
PUBLIC_URL="$(PUBLIC_URL="$PUBLIC_URL" ENV_FILE="$DIR/.env" python3 - <<'PY'
import os
import ipaddress
import sys
from pathlib import Path
from urllib.parse import urlsplit

value = os.environ['PUBLIC_URL']
parsed = urlsplit(value)
if parsed.scheme != 'http' or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ('', '/') or parsed.query or parsed.fragment:
    print('Use a plain HTTP origin in the form http://IP:PORT (no path/query/credentials).', file=sys.stderr)
    raise SystemExit(2)
try:
    ipaddress.ip_address(parsed.hostname)
except ValueError:
    print('--public-url must contain an IPv4 or IPv6 address, not a DNS name.', file=sys.stderr)
    raise SystemExit(2)
try:
    port = parsed.port
except ValueError:
    port = None
if port is None or not 1 <= port <= 65535:
    print('--public-url must include a port from 1 to 65535.', file=sys.stderr)
    raise SystemExit(2)

p = Path(os.environ['ENV_FILE'])
address = ipaddress.ip_address(parsed.hostname)
host = f'[{address.compressed}]' if address.version == 6 else address.compressed
canonical = f'http://{host}:{port}'
bind = '::' if address.version == 6 else '0.0.0.0'
values = {'ISSUER_ISSUER': canonical, 'ISSUER_BIND': bind, 'ISSUER_HOST_PORT': str(port)}
lines = p.read_text().splitlines()
seen = set()
out = []
for line in lines:
    key = line.split('=', 1)[0].strip() if '=' in line else ''
    if key in values:
        out.append(key + '=' + values[key]); seen.add(key)
    else:
        out.append(line)
for key, value in values.items():
    if key not in seen: out.append(key + '=' + value)
p.write_text('\n'.join(out) + '\n')
p.chmod(0o600)
print(canonical)
PY
 )"

SECRETS_DIR="$(ENV_FILE="$DIR/.env" python3 - <<'PY'
import os
from pathlib import Path
env_file = Path(os.environ['ENV_FILE'])
lines = env_file.read_text().splitlines()
configured = ''
for line in lines:
    if line.lstrip().startswith('SECRETS_DIR='):
        configured = line.split('=', 1)[1].strip()
        if len(configured) >= 2 and configured[0] == configured[-1] and configured[0] in "'\"":
            configured = configured[1:-1]
if not configured: configured = './secrets'
if any(ch in configured for ch in '\n\r$`\\'):
    raise SystemExit('SECRETS_DIR must be a literal path without expansion or backslashes')
secrets = Path(configured)
if not secrets.is_absolute(): secrets = env_file.parent / secrets
secrets = secrets.resolve()
found = False
for index, line in enumerate(lines):
    if line.lstrip().startswith('SECRETS_DIR='):
        lines[index] = 'SECRETS_DIR=' + str(secrets); found = True
if not found: lines.append('SECRETS_DIR=' + str(secrets))
env_file.write_text('\n'.join(lines) + '\n')
env_file.chmod(0o600)
print(secrets)
PY
 )"
mkdir -p "$SECRETS_DIR"
chmod 700 "$SECRETS_DIR"

DB_PASSWORD="$SECRETS_DIR/issuer_database_password"
SIGNING_KEY="$SECRETS_DIR/license_signing_private_key"
PUBLIC_KEY="$SECRETS_DIR/license_public.pem"
if [[ ! -e "$DB_PASSWORD" ]]; then openssl rand -hex 32 > "$DB_PASSWORD"; fi
if [[ ! -s "$DB_PASSWORD" ]]; then echo 'Database password secret exists but is empty; refusing to overwrite it.' >&2; exit 1; fi
if [[ ! -e "$SIGNING_KEY" ]]; then openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$SIGNING_KEY"; fi
if [[ ! -s "$SIGNING_KEY" ]]; then echo 'Signing key exists but is empty; refusing to overwrite it.' >&2; exit 1; fi
PUBLIC_KEY_TMP="$(mktemp "$SECRETS_DIR/.license_public.XXXXXX")"
trap 'python3 -c '\''import os,sys; os.path.exists(sys.argv[1]) and os.unlink(sys.argv[1])'\'' "$PUBLIC_KEY_TMP"' EXIT
openssl pkey -in "$SIGNING_KEY" -pubout -out "$PUBLIC_KEY_TMP"
if [[ -e "$PUBLIC_KEY" ]]; then
  if ! cmp -s "$PUBLIC_KEY" "$PUBLIC_KEY_TMP"; then
    echo 'license_public.pem does not match the signing private key; refusing implicit key rotation. Plan a Gateway public-key rollout first.' >&2
    exit 1
  fi
  python3 -c 'import os,sys; os.unlink(sys.argv[1])' "$PUBLIC_KEY_TMP"
else
  mv "$PUBLIC_KEY_TMP" "$PUBLIC_KEY"
fi
trap - EXIT
chmod 444 "$DB_PASSWORD" "$SIGNING_KEY" "$PUBLIC_KEY"

ENV_ARGS=(--project-directory "$DIR" --env-file "$DIR/.env" -f "$DIR/compose.yml")
ISSUER_ISSUER="$(awk -F= '$1=="ISSUER_ISSUER" {print substr($0,index($0,"=")+1)}' "$DIR/.env" | tail -n 1)"
if [[ "$ISSUER_ISSUER" != "$PUBLIC_URL" ]]; then
  echo "Resolved ISSUER_ISSUER '$ISSUER_ISSUER' does not match deployment URL '$PUBLIC_URL'." >&2
  exit 1
fi
"${COMPOSE[@]}" "${ENV_ARGS[@]}" up -d --build --wait issuer

HOST_PORT="$(awk -F= '$1=="ISSUER_HOST_PORT" {print substr($0,index($0,"=")+1)}' "$DIR/.env" | tail -n 1)"
HOST_PORT="${HOST_PORT:-8787}"
curl --fail --silent --show-error "http://127.0.0.1:${HOST_PORT}/healthz" >/dev/null
curl --fail --silent --show-error "http://127.0.0.1:${HOST_PORT}/public-key" >/dev/null
printf 'License issuer is healthy.\n'
printf 'Public IP source: %s\n' "$PUBLIC_IP_SOURCE"
printf 'Public endpoint: %s\n' "$PUBLIC_URL"
printf 'Public verifier PEM (deliver to customer Gateway as license_public_key): %s\n' "$PUBLIC_KEY"
printf 'Issuer signing private key remains only in: %s\n' "$SIGNING_KEY"
