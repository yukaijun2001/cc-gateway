#!/usr/bin/env bash
set -Eeuo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

usage() {
  cat <<'HELP'
Usage: ./docker_install.sh [options]
  --env-file PATH    Deployment dotenv file (default: docker/.env).
  --public-url URL   On first configuration, use this HTTP public origin.
  --skip-verify      Skip default-account/Kafka/Kibana acceptance on upgrades
                     after passwords changed. Health/readiness, Worker and TLS checks still run.
  --help            Show help without installing or starting anything.

Examples:
  ./docker_install.sh
  ./docker_install.sh --public-url http://152.53.53.64:18080
  ./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify

Missing Docker prerequisites are installed with apt/dnf on supported Linux,
or Homebrew + Colima on macOS. Existing business settings, secrets and volumes
are preserved; APP_DEPLOYED_AT records each apply. --public-url only initializes a new env file. A custom
SECRETS_DIR is read safely from the env file (or exported environment).
On a new default install, public IPv4 is detected automatically and HTTP listens on host port 18080 (or the next available port).
The baota branch keeps BaoTa ports 20-22, 80, 443, 888, 8888, 1233, 1750, 1777, 3000, 3001, 3306, 5000, 15601 and 39000-40000.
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

upgrade_inference_timeouts
resolve_secrets_dir
mkdir -p "$SECRETS_DIR"
SECRETS_DIR="$(cd "$SECRETS_DIR" && pwd -P)"
case "$SECRETS_DIR" in /|/etc|/var|/usr|/tmp|"$HOME"|"$PROJECT_ROOT"|"$DOCKER_DIR") die "SECRETS_DIR must be a dedicated secrets directory, not $SECRETS_DIR." ;; esac
export SECRETS_DIR
chmod 700 "$SECRETS_DIR"

# The unified deployment owns a separate issuer database/key directory. It is
# deliberately distinct from Gateway secrets so an existing standalone issuer
# can remain untouched. The root installer always runs this bundled issuer;
# use docker/license-issuer/docker_install.sh for an externally hosted issuer.
resolve_issuer_secrets_dir() {
  local configured
  if [[ -n "${ISSUER_SECRETS_DIR+x}" ]]; then configured="$ISSUER_SECRETS_DIR"
  else configured="$(env_value ISSUER_SECRETS_DIR ./license-issuer/secrets)"
  fi
  [[ -n "$configured" ]] || configured=./license-issuer/secrets
  case "$configured" in /*) ISSUER_SECRETS_DIR="$configured" ;; *) ISSUER_SECRETS_DIR="$DOCKER_DIR/$configured" ;; esac
  ISSUER_SECRETS_DIR="$(cd "$ISSUER_SECRETS_DIR" 2>/dev/null && pwd -P || { mkdir -p "$ISSUER_SECRETS_DIR"; cd "$ISSUER_SECRETS_DIR"; pwd -P; })"
  case "$ISSUER_SECRETS_DIR" in /|/etc|/var|/usr|/tmp|"$HOME"|"$PROJECT_ROOT"|"$DOCKER_DIR"|"$SECRETS_DIR") die "ISSUER_SECRETS_DIR must be a dedicated directory." ;; esac
  mkdir -p "$ISSUER_SECRETS_DIR"; chmod 700 "$ISSUER_SECRETS_DIR"
  # Compose resolves bind-mounted secret paths from the project directory and
  # sudo may discard exported variables. Persist the canonical absolute path so
  # every invocation (including compose subprocesses) addresses the same files.
  set_new_env_value "$ENV_FILE" ISSUER_SECRETS_DIR "$ISSUER_SECRETS_DIR"
  export ISSUER_SECRETS_DIR
}
random_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 32
  elif [[ -r /dev/urandom ]] && command -v od >/dev/null 2>&1; then od -An -N32 -tx1 /dev/urandom | tr -d ' \n'
  else die "Cannot generate cryptographic secrets: install openssl or provide /dev/urandom + od."
  fi
}

prepare_unified_issuer() {
  [[ "$(env_value ISSUER_AUTO_CONFIGURE true)" == true ]] || die "This unified installer always runs its bundled License Issuer. Use docker/license-issuer/docker_install.sh separately for an external/standalone issuer."
  command -v openssl >/dev/null 2>&1 || die "OpenSSL is required to generate/validate issuer RSA keys; install openssl and rerun."
  resolve_issuer_secrets_dir
  local db_password_file="$ISSUER_SECRETS_DIR/issuer_database_password"
  [[ ! -L "$db_password_file" ]] || die "Issuer database password $db_password_file is a symlink; use a regular file."
  if [[ ! -e "$db_password_file" ]]; then
    local secret_tmp
    secret_tmp="$(mktemp "$ISSUER_SECRETS_DIR/.issuer_database_password.XXXXXX")"
    random_secret > "$secret_tmp"
    chmod 444 "$secret_tmp"
    if ! (set -o noclobber; cat "$secret_tmp" > "$db_password_file"); then rm -f -- "$secret_tmp"; die "Could not create issuer database password without overwriting an existing file."; fi
    rm -f -- "$secret_tmp"
  fi
  [[ -f "$db_password_file" && -s "$db_password_file" ]] || die "Issuer database password must be a non-empty regular file; refusing to overwrite it."
  chmod 444 "$db_password_file"
  local signing_key="$ISSUER_SECRETS_DIR/license_signing_private_key"
  [[ ! -L "$signing_key" ]] || die "Issuer signing key $signing_key is a symlink; use a regular file."
  if [[ ! -e "$signing_key" ]]; then
    local key_tmp
    key_tmp="$(mktemp "$ISSUER_SECRETS_DIR/.license_signing_private_key.XXXXXX")"
    if ! openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$key_tmp" >/dev/null 2>&1; then rm -f -- "$key_tmp"; die "Could not generate issuer signing key."; fi
    chmod 444 "$key_tmp"
    if ! (set -o noclobber; cat "$key_tmp" > "$signing_key"); then rm -f -- "$key_tmp"; die "Could not create issuer signing key without overwriting an existing file."; fi
    rm -f -- "$key_tmp"
  fi
  [[ -f "$signing_key" && -s "$signing_key" ]] || die "Issuer signing key must be a non-empty regular file; refusing to overwrite it."
  chmod 444 "$signing_key"
  local public_key="$ISSUER_SECRETS_DIR/license_public.pem" public_tmp
  [[ ! -L "$public_key" ]] || die "Issuer public key is a symlink; use a regular file."
  public_tmp="$(mktemp "$ISSUER_SECRETS_DIR/.license_public.XXXXXX")"
  openssl pkey -in "$signing_key" -pubout -out "$public_tmp" >/dev/null 2>&1
  if [[ -e "$public_key" ]] && ! cmp -s "$public_key" "$public_tmp"; then rm -f "$public_tmp"; die "Issuer public key does not match its signing key; refusing implicit key rotation."; fi
  [[ -e "$public_key" ]] || mv "$public_tmp" "$public_key"
  [[ -e "$public_key" ]] && rm -f "$public_tmp" || true
  chmod 444 "$public_key"
  if [[ -s "$SECRETS_DIR/license_public_key" ]] && ! cmp -s "$public_key" "$SECRETS_DIR/license_public_key"; then
    die "Gateway license_public_key does not match the unified issuer signing key; refusing to start with unverifiable licenses."
  fi
  if [[ ! -s "$SECRETS_DIR/license_public_key" ]]; then
    cp "$public_key" "$SECRETS_DIR/license_public_key"
    chmod 444 "$SECRETS_DIR/license_public_key"
  fi
  # Persist the canonical public issuer identity and use the internal Compose
  # hostname for Gateway calls (the signed iss remains the public origin).
  local issuer_port issuer_origin existing_issuer configured_license_issuer configured_license_server configured_audience issuer_audience
  issuer_port="$(env_value ISSUER_HOST_PORT 8787)"
  issuer_audience="$(env_value ISSUER_AUDIENCE claude-gateway)"
  [[ -n "$issuer_audience" && "$issuer_audience" != *[[:space:]]* ]] || die "ISSUER_AUDIENCE must be a non-empty literal value without whitespace."
  validate_public_url "$(env_value PUBLIC_BASE_URL http://localhost:18080)"
  issuer_origin="http://${PUBLIC_HOST}:${issuer_port}"
  existing_issuer="$(env_value ISSUER_ISSUER '')"
  [[ -z "$existing_issuer" || "$existing_issuer" == "$issuer_origin" ]] || die "ISSUER_ISSUER is $existing_issuer but the bundled issuer is $issuer_origin; refusing a signing-identity mismatch."
  configured_license_issuer="$(env_value LICENSE_ISSUER '')"
  [[ -z "$configured_license_issuer" || "$configured_license_issuer" == "$issuer_origin" ]] || die "LICENSE_ISSUER must match the bundled issuer identity $issuer_origin."
  configured_audience="$(env_value LICENSE_AUDIENCE '')"
  [[ -z "$configured_audience" || "$configured_audience" == "$issuer_audience" ]] || die "LICENSE_AUDIENCE must match ISSUER_AUDIENCE ($issuer_audience) for the bundled issuer."
  configured_license_server="$(env_value LICENSE_SERVER_URL '')"
  [[ -z "$configured_license_server" || "$configured_license_server" == http://issuer:8787/v1/license ]] || die "LICENSE_SERVER_URL must be http://issuer:8787/v1/license for the bundled issuer."
  set_new_env_value "$ENV_FILE" ISSUER_ISSUER "$issuer_origin"
  set_new_env_value "$ENV_FILE" LICENSE_ISSUER "$issuer_origin"
  set_new_env_value "$ENV_FILE" LICENSE_AUDIENCE "$issuer_audience"
  set_new_env_value "$ENV_FILE" LICENSE_SERVER_URL "http://issuer:8787/v1/license"
  # The Gateway verifier key is public and may be initialized automatically;
  # never overwrite a non-empty externally managed key.
}

issuer_port_available() {
  python3 - "$1" <<'PY'
import socket, sys
port = int(sys.argv[1])
sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
try:
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(("0.0.0.0", port))
except OSError:
    raise SystemExit(1)
finally:
    sock.close()
PY
}

select_issuer_port() {
  local requested candidate namespace own own_id mapped running
  requested="$(env_value ISSUER_HOST_PORT 8787)"
  [[ "$requested" =~ ^[0-9]+$ ]] && (( requested >= 1 && requested <= 65535 )) || die "ISSUER_HOST_PORT must be between 1 and 65535."
  namespace="${COMPOSE_PROJECT_NAME:-$(env_value COMPOSE_PROJECT_NAME claude-gateway)}"
  [[ "$namespace" =~ ^[a-z0-9][a-z0-9_-]{0,62}$ ]] || die "Invalid COMPOSE_PROJECT_NAME for issuer port selection."
  # Do not ask Compose to parse bind secrets here: on a first run those secret
  # files are created immediately afterward. Docker labels identify only this
  # deployment's issuer container and work before Compose can resolve mounts.
  own="$("${DOCKER_COMMAND[@]}" ps -aq --filter "label=com.docker.compose.project=$namespace" --filter 'label=com.docker.compose.service=issuer')" || die "Cannot identify this deployment's issuer container."
  if [[ -n "$own" ]]; then
    # Preserve the persisted port of this deployment during upgrades. A
    # running/stopped own container is authoritative; moving it would change
    # the signed issuer identity and invalidate existing licenses.
    [[ "$own" != *$'\n'* ]] || die "Multiple issuer containers share Compose project $namespace; inspect the deployment before changing ports."
    own_id="$own"
    mapped="$("${DOCKER_COMMAND[@]}" inspect --format '{{json .HostConfig.PortBindings}}' "$own_id" | python3 -c 'import json,sys
try:
 data=json.load(sys.stdin); bindings=data.get("8787/tcp") or []; print(bindings[0].get("HostPort", "") if bindings else "")
except Exception: raise SystemExit(1)')" || die "Cannot read the existing issuer port binding."
    if [[ -n "$mapped" && "$mapped" != "$requested" ]]; then
      die "Existing issuer container publishes port $mapped, while $ENV_FILE specifies $requested. Restore ISSUER_HOST_PORT=$mapped to preserve the signing identity and existing licenses."
    fi
    running="$("${DOCKER_COMMAND[@]}" ps -q --filter "id=$own_id")" || die "Cannot inspect the existing issuer runtime state."
    if issuer_port_available "$requested"; then return 0; fi
    if [[ -n "$running" && "$mapped" == "$requested" ]]; then return 0; fi
    die "Configured issuer port $requested is occupied while this deployment already has an issuer container. Stop the conflicting service or explicitly migrate/reissue licenses before changing ISSUER_HOST_PORT."
  fi
  candidate="$requested"
  while (( candidate <= 65535 )); do
    case "$candidate" in
      20|21|22|80|443|888|8888|1233|1750|1777|3000|3001|3306|5000|15601) candidate=$((candidate + 1)); continue ;;
    esac
    if (( candidate >= 39000 && candidate <= 40000 )); then candidate=40001; continue; fi
    if issuer_port_available "$candidate"; then
      if [[ "$candidate" != "$requested" ]]; then
        log "Issuer HTTP port $requested is occupied; using $candidate instead."
        set_new_env_value "$ENV_FILE" ISSUER_HOST_PORT "$candidate"
      fi
      return 0
    fi
    candidate=$((candidate + 1))
  done
  die "No available issuer HTTP port found from $requested onward."
}

json_field_from_stdin() {
  local field="$1"
  python3 -c 'import json,sys
try: value=json.load(sys.stdin).get(sys.argv[1])
except Exception: raise SystemExit(1)
if value is None: raise SystemExit(1)
print(value if isinstance(value,str) else json.dumps(value,separators=(",",":")))' "$field"
}

write_secret_atomically() {
  local file="$1" value="$2" temporary
  [[ -n "$value" ]] || die "Refusing to write an empty issuer credential."
  [[ ! -L "$file" && ( ! -e "$file" || -f "$file" ) ]] || die "Issuer credential path must be a regular file."
  temporary="$(mktemp "${file}.new.XXXXXX")"
  chmod 600 "$temporary"
  printf '%s' "$value" > "$temporary"
  chmod 444 "$temporary"
  mv "$temporary" "$file"
}

auto_configure_unified_license() {
  [[ "$(env_value ISSUER_AUTO_CONFIGURE true)" == true ]] || return 0
  local admin_id admin_password customer_id status_json instance_id license_ok api_key_json api_key code_json activation_code key_file
  # Explicit environment overrides are useful when an existing deployment has
  # changed its administrator password.  Do not require callers to rewrite the
  # dotenv file (and never print these values); the persisted file remains the
  # source of defaults for unattended reruns.
  admin_id="${ISSUER_BOOTSTRAP_ADMIN_ID:-$(env_value ISSUER_BOOTSTRAP_ADMIN_ID sys_wutong)}"
  admin_password="${ISSUER_BOOTSTRAP_ADMIN_PASSWORD:-$(env_value ISSUER_BOOTSTRAP_ADMIN_PASSWORD '')}"
  [[ -n "$admin_password" ]] || admin_password="$(cat "$SECRETS_DIR/bootstrap_admin_password")"
  customer_id="${ISSUER_DEFAULT_CUSTOMER_ID:-$(env_value ISSUER_DEFAULT_CUSTOMER_ID default-customer)}"
  [[ -n "$admin_id" && -n "$admin_password" && -n "$customer_id" ]] || die "Issuer bootstrap identity/password/customer cannot be empty."
  log "Reading the Gateway instance identity before provisioning its unified license..."
  status_json="$(printf '%s\n%s\n%s\n' "$admin_id" "$admin_password" "${ISSUER_BOOTSTRAP_ADMIN_TOTP:-}" | compose exec -T gateway node -e '
let raw=""; process.stdin.on("data",c=>raw+=c); process.stdin.on("end",async()=>{try{const [id,pw,totp]=raw.split(/\n/);const base="http://127.0.0.1:3000";const login=await fetch(base+"/api/auth/admin-login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({identifier:id,password:pw})});if(!login.ok)process.exit(21);const lj=await login.json();let token=lj.access_token;if(!token&&lj.challenge_token&&lj.two_factor_setup_required!==true&&/^\d{6}$/.test(totp)){const v=await fetch(base+"/api/auth/2fa/verify",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({challenge_token:lj.challenge_token,code:totp})});if(v.ok)token=(await v.json()).access_token;}if(!token)process.exit(23);const r=await fetch(base+"/api/admin/license/status",{headers:{authorization:`Bearer ${token}`}});const body=await r.json();process.stdout.write(JSON.stringify({instanceId:body.instanceId,ok:body.ok,status:body.status}));}catch{process.exit(22)}})'
  )" || die "Could not log in to Gateway to read its license instance ID. Set ISSUER_BOOTSTRAP_ADMIN_ID/PASSWORD to the current platform administrator credentials; no license credential was changed."
  instance_id="$(printf '%s' "$status_json" | json_field_from_stdin instanceId)" || die "Gateway returned no stable license instance ID; no license credential was changed."
  [[ "$instance_id" =~ ^[0-9a-fA-F-]{36}$ ]] || die "Gateway returned an invalid license instance ID; no license credential was changed."
  license_ok="$(printf '%s' "$status_json" | json_field_from_stdin ok 2>/dev/null || true)"
  [[ "$license_ok" == true ]] && { rm -f -- "$ISSUER_SECRETS_DIR/pending_activation_code"; log "Unified issuer license is already active; preserving existing credentials and license."; return 0; }
  key_file="$SECRETS_DIR/license_api_key"
  local key_was_created=0
  if [[ ! -s "$key_file" ]]; then
    # A previous run may have committed the client row and failed before the
    # one-time API key was persisted.  The issuer intentionally never stores a
    # recoverable plaintext key, so rotate that existing credential rather than
    # looping on client_credential_already_exists or creating an unusable state.
    if ! api_key_json="$(compose exec -T issuer node issuer.mjs provision-client --customer-id "$customer_id" --instance-id "$instance_id" --application-id claude-gateway 2>&1)"; then
      if grep -q 'client_credential_already_exists' <<<"$api_key_json"; then
        api_key_json="$(compose exec -T issuer node issuer.mjs rotate-client --customer-id "$customer_id" --instance-id "$instance_id" --application-id claude-gateway)" || die "Unified issuer client credential rotation failed; no Gateway API key was written."
      else
        die "Unified issuer client provisioning failed; no Gateway API key was written."
      fi
    fi
    api_key="$(printf '%s' "$api_key_json" | json_field_from_stdin api_key)" || die "Issuer returned no API key; no Gateway API key was written."
    write_secret_atomically "$key_file" "$api_key"
    key_was_created=1
    log "Provisioned the Gateway-specific issuer credential without printing it."
  fi
  # Docker bind-backed secrets are snapshots taken when a container is
  # created. Check the mounted value without displaying it, then recreate only
  # when the host credential differs (also recovers a prior failed recreate).
  local gateway_key_matches
  gateway_key_matches="$(cat "$key_file" | compose exec -T gateway node -e 'const fs=require("node:fs");let b="";process.stdin.on("data",c=>b+=c);process.stdin.on("end",()=>{try{const a=fs.readFileSync("/run/secrets/license_api_key","utf8").trim();process.exit(a&&a===b.trim()?0:1)}catch{process.exit(1)}})' >/dev/null 2>&1 && printf yes || printf no)"
  if [[ "$key_was_created" == 1 || "$gateway_key_matches" != yes ]]; then
    compose up -d --no-deps --force-recreate --wait --wait-timeout "$WAIT_TIMEOUT" gateway >/dev/null
  fi
  # Keep a newly issued one-time code on the host until activation is verified.
  # This makes a restart between create-code and /online recoverable without
  # issuing an accumulating set of orphan codes.  Expired/malformed entries
  # are discarded and replaced.
  local pending_code_file="$ISSUER_SECRETS_DIR/pending_activation_code" pending_expires="" now_epoch
  activation_code=""
  [[ ! -L "$pending_code_file" && ( ! -e "$pending_code_file" || -f "$pending_code_file" ) ]] || die "Pending activation-code path must be a regular file."
  if [[ -s "$pending_code_file" ]]; then
    IFS='|' read -r activation_code pending_expires < "$pending_code_file" || true
    now_epoch="$(date +%s)"
    if [[ -z "$activation_code" || ! "$pending_expires" =~ ^[0-9]+$ ]] || (( pending_expires <= now_epoch )); then
      rm -f -- "$pending_code_file"
      activation_code=""
    fi
  fi
  if [[ -z "$activation_code" ]]; then
    code_json="$(compose exec -T issuer node issuer.mjs create-code --customer-id "$customer_id" --instance-id "$instance_id" --application-id claude-gateway)" || die "Unified issuer activation-code creation failed; existing secrets were retained."
    activation_code="$(printf '%s' "$code_json" | json_field_from_stdin code)" || die "Issuer returned no activation code; existing secrets were retained."
    pending_expires="$(printf '%s' "$code_json" | python3 -c 'import json,sys,datetime
try:
 d=json.load(sys.stdin); print(int(datetime.datetime.fromisoformat(d["expires_at"].replace("Z","+00:00")).timestamp()))
except Exception: raise SystemExit(1)')" || die "Issuer returned an invalid activation-code expiry; existing secrets were retained."
    write_secret_atomically "$pending_code_file" "$activation_code|$pending_expires"
  fi
  log "Activating the Gateway against the internal issuer endpoint..."
  status_json="$(printf '%s\n%s\n%s\n' "$admin_id" "$admin_password" "$activation_code" | compose exec -T gateway node -e '
let raw=""; process.stdin.on("data",c=>raw+=c); process.stdin.on("end",async()=>{try{const [id,pw,code]=raw.split(/\n/);const base="http://127.0.0.1:3000";const login=await fetch(base+"/api/auth/admin-login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({identifier:id,password:pw})});if(!login.ok)process.exit(21);const lj=await login.json();const h={authorization:`Bearer ${lj.access_token}`};const a=await fetch(base+"/api/admin/license/online",{method:"POST",headers:{...h,"content-type":"application/json"},body:JSON.stringify({authorization_code:code})});const aj=await a.json();const s=await fetch(base+"/api/admin/license/status",{headers:h});const sj=await s.json();process.stdout.write(JSON.stringify({activation:a.ok,activation_code:aj.code||null,activation_error:aj.code||aj.error||null,ok:sj.ok,status:sj.status,accessAllowed:sj.access?.allowed===true}));}catch{process.exit(22)}})'
  )" || die "Gateway online license activation request failed; existing secrets were retained."
  if [[ "$(printf '%s' "$status_json" | json_field_from_stdin ok 2>/dev/null || true)" != true || "$(printf '%s' "$status_json" | json_field_from_stdin accessAllowed 2>/dev/null || true)" != true ]]; then
    # The service may have consumed a code before a failed response/persistence
    # step. Do not keep replaying a definitively rejected one-time code forever.
    case "$(printf '%s' "$status_json" | json_field_from_stdin activation_error 2>/dev/null || true)" in
      activation_code_invalid|activation_code_expired) rm -f -- "$pending_code_file" ;;
    esac
    die "Unified issuer activation did not produce an active license; inspect Gateway/issuer logs. Existing secrets were retained."
  fi
  rm -f -- "$pending_code_file"
  log "Unified issuer license activated and verified for Gateway instance $instance_id."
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
write_secret_if_missing jwt_secret
bootstrap_password="${BOOTSTRAP_ADMIN_PASSWORD:-${ISSUER_BOOTSTRAP_ADMIN_PASSWORD:-$(env_value ISSUER_BOOTSTRAP_ADMIN_PASSWORD '')}}"
if [[ -n "$bootstrap_password" ]]; then
  write_secret_if_missing bootstrap_admin_password "$bootstrap_password"
else
  write_secret_if_missing bootstrap_admin_password
fi
unset bootstrap_password
for name in kafka_sasl_username kafka_sasl_password kafka_api_key kibana_username kibana_password kibana_api_key license_public_key license_api_key; do write_secret_if_missing "$name" ""; done
# The account-runtime controller is a narrowly scoped Docker control plane.
# Generate its bearer secret once and retain it across upgrades.
write_secret_if_missing account_runtime_control_token

bash "$SCRIPT_DIR/bootstrap-docker.sh"
select_compose
source "$SCRIPT_DIR/prepare-host.sh"
prepare_host_kernel
configure_http_entrypoint
select_issuer_port
prepare_unified_issuer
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
compose build --build-arg "APP_COMMIT=$source_revision" gateway issuer web
# The unified deployment intentionally brings up the issuer first. Gateway is
# started only in the following full-stack step, after the signing service and
# its own database have passed health checks.
log "Starting the bundled authorization service before Gateway..."
compose up -d --no-deps issuer-postgres
# Existing issuer volumes have the same official-image password-file behavior
# as Gateway volumes. Repair only a confirmed password mismatch before the
# issuer process starts; never initialize or replace its database.
issuer_pg_ready=0
for ((poll=0; poll<180; poll++)); do
  if compose exec -T --user postgres issuer-postgres sh -ec 'ready=1; for address in $(hostname -i); do case "$address" in 127.*|::1) continue;; esac; if pg_isready -h "$address" -p 5432 -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; then ready=0; break; fi; done; test "$ready" = 0' >/dev/null 2>&1; then
    issuer_pg_ready=1
    break
  fi
  sleep 1
done
[[ "$issuer_pg_ready" == 1 ]] || die "Authorization PostgreSQL did not become ready within 180 seconds. Check issuer-postgres logs; existing issuer data was retained."
compose exec -T --user postgres issuer-postgres sh /usr/local/bin/gateway-postgres-credentials --ensure
compose up -d --wait --wait-timeout "$WAIT_TIMEOUT" issuer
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
  if compose up -d --remove-orphans --wait --wait-timeout "$WAIT_TIMEOUT" >"$apply_log" 2>&1; then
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

# In the bundled mode the issuer and Gateway are one deployment. Bootstrap the
# instance-bound client credential and one-time activation code only after both
# services are healthy; existing active licenses and credentials are preserved.
auto_configure_unified_license

# This remains mandatory on upgrades, even when account-password checks skip.
compose exec -T gateway node -e '
const workerExpected = !["0","false","off","no","disabled"].includes(String(process.env.ONBOARDING_WORKER_ENABLED ?? "true").trim().toLowerCase());
Promise.all([
  fetch("http://127.0.0.1:3000/readyz",{signal:AbortSignal.timeout(5000)}).then(async r=>{
    const body = await r.json().catch(() => null);
    if (!r.ok || body?.status !== "ready") throw Error("gateway_not_ready");
    const worker = body?.onboarding_worker;
    if (!worker || worker.enabled !== workerExpected || (workerExpected && worker.running !== true) || (!workerExpected && worker.running === true)) {
      throw Error(`onboarding_worker_not_ready (expected enabled=${workerExpected})`);
    }
  }),
  fetch("http://tls-sidecar:39090/fingerprint",{signal:AbortSignal.timeout(5000)}).then(async r=>{const b=await r.json();if(!r.ok||!b.ok||!b.profile?.id)throw Error("tls_profile_unavailable")})
]).catch(e=>{console.error(e.message);process.exitCode=1})'
if [[ "$SKIP_VERIFY" == 1 ]]; then
  log "Health/readiness, automatic onboarding Worker and TLS profile checks passed. Default-account, Kafka and Kibana functional acceptance was skipped (--skip-verify); it is not marked passed."
else
  log "Checking the platform administrator, PostgreSQL/Redis/TLS, real Kafka publish and Kibana..."
  verification_admin_id="${ISSUER_BOOTSTRAP_ADMIN_ID:-$(env_value ISSUER_BOOTSTRAP_ADMIN_ID sys_wutong)}"
  verification_admin_password="${ISSUER_BOOTSTRAP_ADMIN_PASSWORD:-$(env_value ISSUER_BOOTSTRAP_ADMIN_PASSWORD '')}"
  [[ -n "$verification_admin_password" ]] || verification_admin_password="$(cat "$SECRETS_DIR/bootstrap_admin_password")"
  # Credentials go through stdin, never command arguments or process listings.
  if ! printf '%s\n%s\n%s\n' "$verification_admin_id" "$verification_admin_password" "${ISSUER_BOOTSTRAP_ADMIN_TOTP:-}" | compose exec -T gateway node /app/docker-entrypoint.mjs node --input-type=module -e '
import { verifyDeployment } from "/app/docker-verify-deployment.mjs";
let raw=""; for await (const chunk of process.stdin) raw+=chunk;
const [id,password,totp]=raw.split(/\n/);
await verifyDeployment({env:{...process.env,BOOTSTRAP_ADMIN_USERNAME:id,BOOTSTRAP_ADMIN_PASSWORD:password,BOOTSTRAP_ADMIN_TOTP:totp}}).catch(error=>{console.error(error.message);process.exitCode=1});'; then
    diagnostics
    die "Functional verification failed. Containers/data were retained. If only an existing account password changed, rerun with --skip-verify; this does not claim functional acceptance."
  fi
  unset verification_admin_password
fi

base_url="$(env_value PUBLIC_BASE_URL http://localhost:18080)"
base_url="${base_url%/}"
log "Deployment running over HTTP only: $base_url"
issuer_origin="$(env_value ISSUER_ISSUER '')"
[[ -z "$issuer_origin" ]] || log "Bundled authorization issuer: $issuer_origin (Gateway internal URL: $(env_value LICENSE_SERVER_URL http://issuer:8787/v1/license))"
[[ -z "$PUBLIC_IP_SOURCE" ]] || log "Public IP source: $PUBLIC_IP_SOURCE"
log "Health: $base_url/healthz | Readiness: $base_url/readyz"
log "Config: $ENV_FILE | Secrets: $SECRETS_DIR (contents retained on future runs)"
log "Only the platform administrator is initialized on a fresh production database; other roles are created by their parent administrator."
log "Fresh-install administrator password: $SECRETS_DIR/bootstrap_admin_password (read locally; existing database passwords are never reset)."
if [[ "$base_url" == http://localhost || "$base_url" == http://localhost:* ]]; then
  log "PUBLIC_BASE_URL is still localhost. For cloud access, back up $ENV_FILE and update PUBLIC_BASE_URL; an existing configuration is not overwritten by --public-url."
fi
