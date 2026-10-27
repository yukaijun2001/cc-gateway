#!/usr/bin/env bash
set -Eeuo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

usage() {
  cat <<'HELP'
Usage: ./docker_install.sh [options]
  --env-file PATH    Deployment dotenv file (default: docker/.env).
  --domain NAME      On first configuration, use https://NAME and Caddy HTTPS.
  --public-url URL   On first configuration, use this http(s) public origin.
  --skip-verify      Skip default-account/Kafka/Kibana acceptance on upgrades
                     after passwords changed. Health/readiness checks still run.
  --help            Show help without installing or starting anything.

Examples:
  ./docker_install.sh --domain console.example.com
  ./docker_install.sh --public-url http://203.0.113.10:8080
  ./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify

Missing Docker prerequisites are installed with apt/dnf on supported Linux,
or Homebrew + Colima on macOS. Existing business settings, secrets and volumes
are preserved; APP_DEPLOYED_AT records each apply. --domain/--public-url only initialize a new env file. A custom
SECRETS_DIR is read safely from the env file (or exported environment).
HELP
}

PUBLIC_URL_OPTION=""
DOMAIN_OPTION=""
SKIP_VERIFY=0
WAIT_TIMEOUT="${DEPLOY_WAIT_TIMEOUT:-900}"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file|--domain|--public-url)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || die "$1 requires a value."
      case "$1" in --env-file) ENV_FILE="$(absolute_file "$2")" ;; --domain) DOMAIN_OPTION="$2" ;; --public-url) PUBLIC_URL_OPTION="$2" ;; esac
      shift 2 ;;
    --skip-verify) SKIP_VERIFY=1; shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unknown option: $1 (see --help)." ;;
  esac
done
[[ "$WAIT_TIMEOUT" =~ ^[1-9][0-9]*$ ]] || die "DEPLOY_WAIT_TIMEOUT must be a positive number of seconds."
[[ -z "$DOMAIN_OPTION" || -z "$PUBLIC_URL_OPTION" ]] || die "Use either --domain or --public-url, not both."
if [[ -n "$DOMAIN_OPTION" ]]; then
  [[ "$DOMAIN_OPTION" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ && "$DOMAIN_OPTION" == *.* && "$DOMAIN_OPTION" != *..* ]] || die "--domain expects a DNS name such as console.example.com (no scheme or port)."
  PUBLIC_URL_OPTION="https://$DOMAIN_OPTION"
fi
[[ -z "$PUBLIC_URL_OPTION" ]] || validate_public_url "$PUBLIC_URL_OPTION"

on_error() {
  local code=$? line="$1"
  trap - ERR
  printf 'Deployment failed at script line %s (exit %s). Existing data/secrets have been retained.\n' "$line" "$code" >&2
  diagnostics
  exit "$code"
}
trap 'on_error "$LINENO"' ERR

[[ -f "$COMPOSE_FILE" && -f "$DOCKER_DIR/.env.example" ]] || die "Deployment files are incomplete under $DOCKER_DIR."
umask 077
if [[ -f "$ENV_FILE" ]]; then
  if [[ -n "$PUBLIC_URL_OPTION" ]]; then
    existing_url="$(env_value PUBLIC_BASE_URL '')"
    [[ "${existing_url%/}" == "$PUBLIC_URL" ]] || die "$ENV_FILE already exists and was preserved. Edit PUBLIC_BASE_URL/CADDY_SITE_ADDRESS there explicitly, or use a new --env-file."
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
    if [[ "$PUBLIC_SCHEME" == https ]]; then
      set_new_env_value "$temporary" CADDY_SITE_ADDRESS "$PUBLIC_HOST"
      set_new_env_value "$temporary" COOKIE_SECURE true
      set_new_env_value "$temporary" HTTPS_PORT "$PUBLIC_PORT"
    else
      set_new_env_value "$temporary" CADDY_SITE_ADDRESS :80
      set_new_env_value "$temporary" COOKIE_SECURE false
      set_new_env_value "$temporary" HTTP_PORT "$PUBLIC_PORT"
    fi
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
if ! compose up -d --wait --wait-timeout "$WAIT_TIMEOUT"; then
  diagnostics
  die "Compose did not reach the required healthy/running state. Correct the reported dependency and rerun; volumes and credentials were retained."
fi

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

base_url="$(env_value PUBLIC_BASE_URL http://localhost)"
base_url="${base_url%/}"
log "Deployment running: $base_url"
log "Health: $base_url/healthz | Readiness: $base_url/readyz"
log "Config: $ENV_FILE | Secrets: $SECRETS_DIR (contents retained on future runs)"
log "Five console accounts are initialized only if absent; existing passwords/roles are never reset."
log "Account paths/passwords: $PROJECT_ROOT/docs/DEVELOPMENT-ACCOUNTS.md"
if [[ "$(env_value CADDY_SITE_ADDRESS :80)" == :80 ]]; then
  log "HTTP deployment selected. For a new HTTPS setup, use --domain console.example.com with DNS and ports 80/443 configured."
fi
if [[ "$base_url" == http://localhost || "$base_url" == https://localhost ]]; then
  log "PUBLIC_BASE_URL is still localhost. For cloud access, set the actual public origin in $ENV_FILE and rerun."
fi
