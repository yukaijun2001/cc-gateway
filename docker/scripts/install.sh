#!/usr/bin/env bash
set -Eeuo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

usage() {
  cat <<'HELP'
Usage: ./docker_install.sh [options]
  --env-file PATH    Deployment dotenv file (default: docker/.env).
  --public-url URL   On first configuration, use this HTTP public origin.
  --skip-verify      Skip default-account/Kafka/Kibana acceptance on upgrades
                     after passwords changed. Health/readiness checks still run.
  --help            Show help without installing or starting anything.

Examples:
  ./docker_install.sh
  ./docker_install.sh --public-url http://203.0.113.10:18080
  ./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify

Missing Docker prerequisites are installed with apt/dnf on supported Linux,
or Homebrew + Colima on macOS. Existing business settings, secrets and volumes
are preserved; APP_DEPLOYED_AT records each apply. --public-url only initializes a new env file. A custom
SECRETS_DIR is read safely from the env file (or exported environment).
On a new default install, public IPv4 is detected automatically and HTTP listens on host port 18080 (or the next available port).
Missing curl/Python 3 detection tools are installed with apt/dnf or Homebrew.
HELP
}

PUBLIC_URL_OPTION=""
SKIP_VERIFY=0
WAIT_TIMEOUT="${DEPLOY_WAIT_TIMEOUT:-900}"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file|--public-url)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || die "$1 requires a value."
      case "$1" in --env-file) ENV_FILE="$(absolute_file "$2")" ;; --public-url) PUBLIC_URL_OPTION="$2" ;; esac
      shift 2 ;;
    --skip-verify) SKIP_VERIFY=1; shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unknown option: $1 (see --help)." ;;
  esac
done
[[ "$WAIT_TIMEOUT" =~ ^[1-9][0-9]*$ ]] || die "DEPLOY_WAIT_TIMEOUT must be a positive number of seconds."
[[ -z "$PUBLIC_URL_OPTION" ]] || validate_public_url "$PUBLIC_URL_OPTION"

on_error() {
  local code=$? line="$1"
  trap - ERR
  printf 'Deployment failed at script line %s (exit %s). Existing data/secrets have been retained.\n' "$line" "$code" >&2
  diagnostics
  exit "$code"
}
trap 'on_error "$LINENO"' ERR
apply_log=""
trap '[[ -z "$apply_log" ]] || rm -f "$apply_log"' EXIT

[[ -f "$COMPOSE_FILE" && -f "$DOCKER_DIR/.env.example" ]] || die "Deployment files are incomplete under $DOCKER_DIR."
umask 077

# Python is also needed when upgrading an existing env or using --public-url,
# not only when the public IP needs to be detected for a new deployment.
bash "$SCRIPT_DIR/bootstrap-public-ip.sh" --python-only

# A fresh default deployment needs a publicly reachable origin. Detect it
# before creating .env or secrets; never substitute a private NIC address.
PUBLIC_IP_SOURCE=""
if [[ ! -e "$ENV_FILE" && -z "$PUBLIC_URL_OPTION" ]]; then
  bash "$SCRIPT_DIR/bootstrap-public-ip.sh"
  command -v curl >/dev/null 2>&1 || die "curl is required to detect the public IPv4 address. Install curl or pass --public-url http://IP:18080. No configuration or secrets were changed."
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
  FIRST_IP="$(fetch_public_ipv4 https://api.ipify.org || true)"
  SECOND_IP="$(fetch_public_ipv4 https://checkip.amazonaws.com || true)"
  if [[ -n "$FIRST_IP" && -n "$SECOND_IP" && "$FIRST_IP" != "$SECOND_IP" ]]; then
    die "Public IPv4 detection returned conflicting addresses ($FIRST_IP and $SECOND_IP). No .env or secrets were changed; retry or pass --public-url http://IP:18080."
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
    die "Could not detect a public IPv4 address from either reflector. No .env or secrets were changed; check outbound HTTPS or pass --public-url http://IP:18080."
  fi
  PUBLIC_URL_OPTION="http://${DETECTED_IP}:18080"
  log "Detected public IPv4: $DETECTED_IP ($PUBLIC_IP_SOURCE)."
fi
[[ -z "$PUBLIC_URL_OPTION" ]] || validate_public_url "$PUBLIC_URL_OPTION"

if [[ -f "$ENV_FILE" ]]; then
  if [[ -n "$PUBLIC_URL_OPTION" ]]; then
    existing_url="$(env_value PUBLIC_BASE_URL '')"
    [[ "${existing_url%/}" == "$PUBLIC_URL" ]] || die "$ENV_FILE already exists and was preserved. Edit PUBLIC_BASE_URL there explicitly, or use a new --env-file."
  fi
  log "Using existing configuration: $ENV_FILE (business settings preserved; deployment timestamp updates after build)."
else
  [[ ! -e "$ENV_FILE" && ! -L "$ENV_FILE" ]] || die "$ENV_FILE is not a regular configuration file."
  mkdir -p "$(dirname "$ENV_FILE")"
  temporary="$(mktemp "${ENV_FILE}.new.XXXXXX")"
  cp "$DOCKER_DIR/.env.example" "$temporary"
  chmod 600 "$temporary"
  if [[ -n "$PUBLIC_URL_OPTION" ]]; then
    set_new_env_value "$temporary" PUBLIC_BASE_URL "$PUBLIC_URL"
    set_new_env_value "$temporary" COOKIE_SECURE false
    set_new_env_value "$temporary" HTTP_PORT "$PUBLIC_PORT"
  fi
  if ! (set -o noclobber; cat "$temporary" > "$ENV_FILE"); then
    rm -f "$temporary"
    die "A configuration file appeared concurrently at $ENV_FILE; it was not overwritten. Rerun the installer."
  fi
  rm -f "$temporary"
  chmod 600 "$ENV_FILE"
  log "Created configuration: $ENV_FILE."
fi

resolve_secrets_dir
mkdir -p "$SECRETS_DIR"
SECRETS_DIR="$(cd "$SECRETS_DIR" && pwd -P)"
case "$SECRETS_DIR" in /|/etc|/var|/usr|/tmp|"$HOME"|"$PROJECT_ROOT"|"$DOCKER_DIR") die "SECRETS_DIR must be a dedicated secrets directory, not $SECRETS_DIR." ;; esac
export SECRETS_DIR
chmod 700 "$SECRETS_DIR"

random_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 32
  elif [[ -r /dev/urandom ]] && command -v od >/dev/null 2>&1; then od -An -N32 -tx1 /dev/urandom | tr -d ' \n'
  else die "Cannot generate cryptographic secrets: install openssl or provide /dev/urandom + od."
  fi
}

write_secret_if_missing() {
  local name="$1" value="${2-}" file="$SECRETS_DIR/$1"
  [[ ! -L "$file" ]] || die "Secret $file is a symlink; use a regular file."
  if [[ ! -e "$file" ]]; then
    if [[ $# -lt 2 ]]; then value="$(random_secret)"; fi
    (set -o noclobber; printf '%s' "$value" > "$file") || die "Could not create $file without overwriting an existing file."
  fi
  [[ -f "$file" ]] || die "Secret $file is not a regular file."
  [[ $# -ge 2 || -s "$file" ]] || die "Required secret $file is empty; supply its existing value rather than rotating it silently."
  # Bind-backed Compose secrets preserve host mode. uid 1000 must read them;
  # the host's dedicated 0700 directory remains the access boundary.
  chmod 444 "$file"
}
write_secret_if_missing postgres_password
write_secret_if_missing redis_password
write_secret_if_missing oauth_token_encryption_key
for name in kafka_sasl_username kafka_sasl_password kafka_api_key kibana_username kibana_password kibana_api_key license_public_key license_api_key; do write_secret_if_missing "$name" ""; done
# The account-runtime controller is a narrowly scoped Docker control plane.
# Generate its bearer secret once and retain it across upgrades.
write_secret_if_missing account_runtime_control_token

bash "$SCRIPT_DIR/bootstrap-docker.sh"
select_compose
source "$SCRIPT_DIR/prepare-host.sh"
prepare_host_kernel
configure_http_entrypoint
if ! "${COMPOSE_COMMAND[@]}" up --help | grep -q -- '--wait-timeout'; then
  die "Docker Compose is too old for health-gated deployment. Install a recent Compose v2+ (with --wait-timeout)."
fi
compose config --quiet
log "Building the application image and waiting up to ${WAIT_TIMEOUT}s for all containers to become healthy..."
# Pass an actual source revision when available; copied source archives remain
# explicitly unknown. Build args reach Compose even when sudo strips env vars.
source_revision="$(env_value APP_COMMIT '')"
if [[ -z "$source_revision" ]] && command -v git >/dev/null 2>&1; then
  source_revision="$(git -C "$PROJECT_ROOT" rev-parse --verify HEAD 2>/dev/null || true)"
fi
[[ -z "$source_revision" || "$source_revision" =~ ^[a-fA-F0-9]{40}$ || "$source_revision" =~ ^[a-fA-F0-9]{64}$ ]] || die "APP_COMMIT must be a complete Git revision or empty."
compose build --build-arg "APP_COMMIT=$source_revision" gateway
# POSTGRES_PASSWORD_FILE only initializes new volumes. Check an existing
# volume before starting application clients; pg_isready alone cannot verify
# authentication. --no-deps intentionally starts only this project's database.
log "Starting PostgreSQL and verifying the mounted database credential..."
compose up -d --no-deps postgres
postgres_ready=0
for ((poll=0; poll<180; poll++)); do
  # A new official Postgres volume briefly uses a Unix-socket-only temporary
  # server during initdb. Probe the container-network address to avoid racing
  # that phase before the credential helper performs its TCP query.
  if compose exec -T --user postgres postgres sh -ec 'ready=1; for address in $(hostname -i); do case "$address" in 127.*|::1) continue;; esac; if pg_isready -h "$address" -p 5432 -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; then ready=0; break; fi; done; test "$ready" = 0' >/dev/null 2>&1; then
    postgres_ready=1
    break
  fi
  sleep 1
done
[[ "$postgres_ready" == 1 ]] || die "PostgreSQL did not become ready within 180 seconds. Check its logs; the existing data volume was retained."
compose exec -T --user postgres postgres sh /usr/local/bin/gateway-postgres-credentials --ensure
# Per-account containers are stateless. Recreate them lazily from the new image
# so upgrades cannot retain an obsolete worker/transport implementation.
compose stop account-runtime-controller
remove_account_runtime_workers
# Record when this deployment is applied, separately from image build and Node
# process startup. Updating only this metadata key preserves user settings.
deployment_applied_at="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
set_new_env_value "$ENV_FILE" APP_DEPLOYED_AT "$deployment_applied_at"
# An inherited exported timestamp must not override the freshly persisted one
# during Compose interpolation. sudo callers read the same value from env file.
export APP_DEPLOYED_AT="$deployment_applied_at"
apply_log="$(mktemp)"
attempt=0
while :; do
  if compose up -d --wait --wait-timeout "$WAIT_TIMEOUT" >"$apply_log" 2>&1; then
    cat "$apply_log"
    break
  fi
  cat "$apply_log" >&2
  current_port="$(env_value HTTP_PORT 18080)"
  if ! http_port_binding_conflict "$apply_log" "$current_port"; then
    rm -f "$apply_log"
    diagnostics
    die "Compose did not reach the required healthy/running state. Correct the reported dependency and rerun; volumes and credentials were retained."
  fi
  attempt=$((attempt + 1))
  if (( attempt >= 10 )); then
    rm -f "$apply_log"
    diagnostics
    die "HTTP port binding kept colliding after 10 selections beginning at $current_port. Stop or reconfigure the conflicting service and rerun; no other service was stopped."
  fi
  log "HTTP port $current_port became occupied during startup; selecting the next available HTTP port and retrying ($attempt/9)."
  configure_http_entrypoint "$current_port"
done
rm -f "$apply_log"

# This remains mandatory on upgrades, even when account-password checks skip.
compose exec -T gateway node -e 'Promise.all([fetch("http://127.0.0.1:3000/readyz",{signal:AbortSignal.timeout(5000)}).then(async r=>{if(!r.ok||(await r.json()).status!=="ready")throw Error("gateway_not_ready")}),fetch("http://tls-sidecar:39090/fingerprint",{signal:AbortSignal.timeout(5000)}).then(async r=>{const b=await r.json();if(!r.ok||!b.ok||!b.profile?.id)throw Error("tls_profile_unavailable")})]).catch(e=>{console.error(e.message);process.exitCode=1})'
if [[ "$SKIP_VERIFY" == 1 ]]; then
  log "Health/readiness/TLS profile checks passed. Default-account, Kafka and Kibana functional acceptance was skipped (--skip-verify); it is not marked passed."
else
  log "Checking all five account roles, PostgreSQL/Redis/TLS, real Kafka publish and Kibana..."
  if ! compose exec -T gateway node /app/docker-entrypoint.mjs node /app/docker-verify-deployment.mjs; then
    diagnostics
    die "Functional verification failed. Containers/data were retained. If only an existing account password changed, rerun with --skip-verify; this does not claim functional acceptance."
  fi
fi

base_url="$(env_value PUBLIC_BASE_URL http://localhost:18080)"
base_url="${base_url%/}"
log "Deployment running over HTTP only: $base_url"
[[ -z "$PUBLIC_IP_SOURCE" ]] || log "Public IP source: $PUBLIC_IP_SOURCE"
log "Health: $base_url/healthz | Readiness: $base_url/readyz"
log "Config: $ENV_FILE | Secrets: $SECRETS_DIR (contents retained on future runs)"
log "Five console accounts are initialized only if absent; existing passwords/roles are never reset."
log "Account paths/passwords: $PROJECT_ROOT/docs/DEVELOPMENT-ACCOUNTS.md"
if [[ "$base_url" == http://localhost || "$base_url" == http://localhost:* ]]; then
  log "PUBLIC_BASE_URL is still localhost. For cloud access, back up $ENV_FILE and update PUBLIC_BASE_URL; an existing configuration is not overwritten by --public-url."
fi
