#!/usr/bin/env bash
# Shared deployment helpers. Configuration files are parsed as data, never sourced.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DOCKER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(cd "$DOCKER_DIR/.." && pwd)"
COMPOSE_FILE="$DOCKER_DIR/compose.yml"
ENV_FILE="$DOCKER_DIR/.env"
COMPOSE_READY=0
DOCKER_COMMAND=()
COMPOSE_COMMAND=()

die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
log() { printf '%s\n' "$*"; }
absolute_file() {
  case "$1" in /*) printf '%s\n' "$1" ;; *) printf '%s/%s\n' "$PWD" "$1" ;; esac
}

# Literal dotenv setting, supporting quoted values and CRLF. Interpolation is
# rejected for paths/origins; Compose handles other configuration independently.
env_value() {
  local key="$1" fallback="${2-}"
  awk -v key="$key" -v fallback="$fallback" '
    function trim(s) { sub(/^[ \t]+/, "", s); sub(/[ \t\r]+$/, "", s); return s }
    BEGIN { result=fallback; bad=0 }
    {
      line=trim($0); sub(/^export[ \t]+/, "", line)
      eq=index(line,"="); if (!eq || trim(substr(line,1,eq-1))!=key) next
      value=trim(substr(line,eq+1)); first=substr(value,1,1)
      if (first=="\042" || first=="\047") {
        rest=substr(value,2); closeAt=index(rest,first)
        if (!closeAt) { bad=1; next }
        suffix=trim(substr(rest,closeAt+1))
        if (suffix!="" && substr(suffix,1,1)!="#") { bad=1; next }
        value=substr(rest,1,closeAt-1)
      } else { sub(/[ \t]+#.*/, "", value); value=trim(value) }
      if (index(value,"$") || index(value,"`") || index(value,"\\")) { bad=1; next }
      result=value
    }
    END { if (bad) exit 2; print result }
  ' "$ENV_FILE" || die "$key in $ENV_FILE must be a single literal value (no variable expansion or command syntax)."
}

# Workers are created outside Compose. Remove only this project's explicitly
# labelled, stateless inference containers; never prune volumes or unrelated images.
remove_account_runtime_workers() {
  local namespace id
  namespace="${COMPOSE_PROJECT_NAME:-$(env_value COMPOSE_PROJECT_NAME claude-gateway)}"
  [[ "$namespace" =~ ^[a-z0-9][a-z0-9_-]{0,62}$ ]] || die "Invalid COMPOSE_PROJECT_NAME for account runtime isolation."
  local workers
  workers="$("${DOCKER_COMMAND[@]}" ps -aq --filter 'label=claude-gateway.managed=true' --filter 'label=claude-gateway.component=account-inference-runtime' --filter "label=claude-gateway.namespace=$namespace")" || die "Cannot inspect account runtime workers."
  while IFS= read -r id; do
    [[ -n "$id" ]] || continue
    [[ "$id" =~ ^[a-f0-9]{12,64}$ ]] || die "Invalid Docker container identifier."
    "${DOCKER_COMMAND[@]}" stop --time 15 "$id" >/dev/null || die "Cannot stop account worker $id."
    "${DOCKER_COMMAND[@]}" rm "$id" >/dev/null || die "Cannot remove account worker $id."
  done <<< "$workers"
}


remove_project_images() {
  # Remove only images built by this deployment. Shared database, queue, search,
  # proxy and base images may belong to another project on the same Docker host.
  local image id
  for image in claude-gateway:local claude-gateway-web:local claude-license-issuer:local; do
    [[ "$image" =~ ^[a-z0-9][a-z0-9._/-]*:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]] || die "Invalid project image reference."
    while IFS= read -r id; do
      [[ -n "$id" ]] || continue
      [[ "$id" =~ ^sha256:[a-f0-9]{64}$ ]] || die "Invalid Docker image identifier."
      "${DOCKER_COMMAND[@]}" image rm "$id" >/dev/null || die "Cannot remove project image $image."
    done < <("${DOCKER_COMMAND[@]}" image ls --no-trunc --filter "reference=$image" --format '{{.ID}}')
  done
}

select_compose() {
  command -v docker >/dev/null 2>&1 || die "Docker CLI is unavailable. Run docker_install.sh to install prerequisites."
  DOCKER_COMMAND=(docker)
  if ! docker info >/dev/null 2>&1; then
    if [[ "$(uname -s)" == Linux ]] && command -v sudo >/dev/null 2>&1 && sudo docker info >/dev/null 2>&1; then DOCKER_COMMAND=(sudo docker)
    else die "Docker Engine is unreachable. Check the Docker context/daemon and socket permissions."
    fi
  fi
  if "${DOCKER_COMMAND[@]}" compose version >/dev/null 2>&1; then COMPOSE_COMMAND=("${DOCKER_COMMAND[@]}" compose)
  elif command -v docker-compose >/dev/null 2>&1; then
    if [[ "${DOCKER_COMMAND[0]}" == sudo ]]; then COMPOSE_COMMAND=(sudo "$(command -v docker-compose)")
    else COMPOSE_COMMAND=(docker-compose)
    fi
  else die "Docker Compose v2+ is unavailable. Rerun docker_install.sh to install it."
  fi
  COMPOSE_READY=1
}

compose() {
  # The persisted entrypoint is authoritative even if a calling shell exports
  # stale values. Pin exactly the same settings with and without sudo.
  local entry_env=("SECRETS_DIR=$SECRETS_DIR"
    "PUBLIC_BASE_URL=$(env_value PUBLIC_BASE_URL http://localhost:18080)"
    "CORS_ORIGINS=$(env_value CORS_ORIGINS '')"
    "HTTP_PORT=$(env_value HTTP_PORT 18080)"
    "HTTP_BIND_ADDRESS=$(env_value HTTP_BIND_ADDRESS 0.0.0.0)"
    "COOKIE_SECURE=$(env_value COOKIE_SECURE false)"
    "GATEWAY_MEMORY_LIMIT=$(env_value GATEWAY_MEMORY_LIMIT 10g)"
    "GATEWAY_NODE_HEAP_MB=$(env_value GATEWAY_NODE_HEAP_MB 8192)"
    "CLAUDE_UPSTREAM_TIMEOUT_MS=$(env_value CLAUDE_UPSTREAM_TIMEOUT_MS 0)"
    "CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS=$(env_value CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS 30000)"
    "CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS=$(env_value CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS 600000)"
    "CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS=$(env_value CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS 600000)"
    "ONBOARDING_WORKER_ENABLED=$(env_value ONBOARDING_WORKER_ENABLED true)"
    "ONBOARDING_WORKER_INTERVAL_MS=$(env_value ONBOARDING_WORKER_INTERVAL_MS 5000)"
    "ONBOARDING_WORKER_CONCURRENCY=$(env_value ONBOARDING_WORKER_CONCURRENCY 1)"
    "ONBOARDING_WORKER_FIRST_DELAY_MS=$(env_value ONBOARDING_WORKER_FIRST_DELAY_MS 1000)"
    "OAUTH_HTTP_TRANSPORT=$(env_value OAUTH_HTTP_TRANSPORT utls)"
    "OAUTH_TIMEOUT_MS=$(env_value OAUTH_TIMEOUT_MS 8000)"
    "ISSUER_SECRETS_DIR=${ISSUER_SECRETS_DIR:-$(env_value ISSUER_SECRETS_DIR ./license-issuer/secrets)}"
    "ISSUER_HOST_PORT=$(env_value ISSUER_HOST_PORT 8787)"
    "ISSUER_BIND=$(env_value ISSUER_BIND 0.0.0.0)"
    "ISSUER_ISSUER=$(env_value ISSUER_ISSUER http://127.0.0.1:8787)"
    "ISSUER_AUDIENCE=$(env_value ISSUER_AUDIENCE claude-gateway)"
    "ISSUER_LICENSE_PATH=$(env_value ISSUER_LICENSE_PATH /v1/license)"
    "ISSUER_POSTGRES_DB=$(env_value ISSUER_POSTGRES_DB license_issuer)"
    "ISSUER_POSTGRES_USER=$(env_value ISSUER_POSTGRES_USER issuer)"
    "COMPOSE_PROJECT_NAME=${COMPOSE_PROJECT_NAME:-$(env_value COMPOSE_PROJECT_NAME claude-gateway)}")
  if [[ "${COMPOSE_COMMAND[0]}" == sudo ]]; then
    sudo env "${entry_env[@]}" "${COMPOSE_COMMAND[@]:1}" --project-directory "$DOCKER_DIR" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
  else
    env "${entry_env[@]}" "${COMPOSE_COMMAND[@]}" --project-directory "$DOCKER_DIR" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
  fi
}

http_port_binding_conflict() {
  # A networking/firewall failure is not necessarily a port collision. Retry
  # only an actual address/port-in-use error mentioning our current HTTP port.
  grep -Eiq "(address already in use|port is already allocated).*[:.]${2}([^[:digit:]]|$)|[:.]${2}([^[:digit:]]|$).*(address already in use|port is already allocated)" "$1"
}

configure_http_entrypoint() {
  local namespace own_ids ids inventory id
  local arguments=(--env-file "$ENV_FILE")
  namespace="${COMPOSE_PROJECT_NAME:-$(env_value COMPOSE_PROJECT_NAME claude-gateway)}"
  arguments+=(--project "$namespace")
  [[ $# == 0 ]] || arguments+=(--start-after "$1")
  own_ids="$(compose ps --quiet web)" || die "Cannot identify this deployment's nginx container."
  # During the one-time edge migration the old Caddy owns the same host port.
  local legacy_ids
  legacy_ids="$("${DOCKER_COMMAND[@]}" ps -q --filter "label=com.docker.compose.project=$namespace" --filter "label=com.docker.compose.service=caddy")"
  [[ -z "$legacy_ids" ]] || own_ids="${own_ids}"$'\n'"${legacy_ids}"
  while IFS= read -r id; do
    [[ -z "$id" ]] || arguments+=(--self-container "$id")
  done <<< "$own_ids"
  ids="$("${DOCKER_COMMAND[@]}" ps --quiet)" || die "Cannot inspect Docker port reservations."
  inventory=""
  if [[ -n "$ids" ]]; then
    # IDs originate from Docker; only ports/ownership labels are retrieved,
    # never container environments, credentials or application data.
    local containers=()
    while IFS= read -r id; do containers+=("$id"); done <<< "$ids"
    inventory="$("${DOCKER_COMMAND[@]}" inspect --format '{"id":{{json .Id}},"project":{{json (index .Config.Labels "com.docker.compose.project")}},"service":{{json (index .Config.Labels "com.docker.compose.service")}},"ports":{{json .NetworkSettings.Ports}}}' "${containers[@]}")" || die "Cannot inspect Docker published ports; no fallback port was applied."
  fi
  printf '%s\n' "$inventory" | python3 "$SCRIPT_DIR/configure-http.py" "${arguments[@]}"
}

diagnostics() {
  [[ "$COMPOSE_READY" == 1 && -f "$ENV_FILE" ]] || return 0
  compose ps >&2 || true
  compose logs --tail=60 web gateway tls-sidecar postgres redis redpanda elasticsearch kibana issuer-postgres issuer >&2 || true
}

resolve_secrets_dir() {
  local configured
  if [[ -n "${SECRETS_DIR+x}" ]]; then configured="$SECRETS_DIR"
  else configured="$(env_value SECRETS_DIR ./secrets)"
  fi
  [[ -n "$configured" ]] || configured=./secrets
  case "$configured" in /*) SECRETS_DIR="$configured" ;; *) SECRETS_DIR="$DOCKER_DIR/$configured" ;; esac
  # A single resolved value is used for file creation and Compose interpolation.
  export SECRETS_DIR
}

validate_public_url() {
  local value="${1%/}" authority host port=""
  case "$value" in http://*) PUBLIC_SCHEME=http; authority="${value#http://}" ;; *) die "This project serves HTTP only: --public-url must start with http://." ;; esac
  [[ -n "$authority" && "$authority" != *[/?#@\ \$\`\\]* ]] || die "Public URL must be an origin without credentials, path, query or fragment."
  if [[ "$authority" == \[* ]]; then
    [[ "$authority" =~ ^\[[0-9A-Fa-f:]+\](:[0-9]+)?$ ]] || die "Invalid IPv6 public URL."
    host="${authority%%]*}]"
    [[ "$authority" == "$host" ]] || port="${authority#"$host":}"
  else
    [[ "$authority" =~ ^[A-Za-z0-9.-]+(:[0-9]+)?$ ]] || die "Invalid public URL hostname/port."
    host="${authority%%:*}"
    [[ "$host" == "$authority" ]] || port="${authority##*:}"
  fi
  if [[ -n "$port" ]]; then
    [[ ${#port} -le 5 && "$port" =~ ^[0-9]+$ ]] && (( 10#$port >= 1 && 10#$port <= 65535 )) || die "Public URL port must be 1..65535."
  fi
  PUBLIC_URL="$value"
  PUBLIC_HOST="$host"
  PUBLIC_PORT="${port:-80}"
}

set_new_env_value() {
  local file="$1" key="$2" value="$3" temporary
  temporary="$(mktemp "${file}.edit.XXXXXX")"
  awk -v key="$key" -v value="$value" '
    BEGIN { found=0 }
    $0 ~ "^[[:space:]]*(export[[:space:]]+)?" key "[[:space:]]*=" { print key "=" value; found=1; next }
    { print }
    END { if (!found) print key "=" value }
  ' "$file" > "$temporary"
  chmod 600 "$temporary"
  mv "$temporary" "$file"
}

# Upgrade shipped timeout defaults without touching custom values or secrets.
upgrade_inference_timeouts() {
  local timeout_key timeout_value
  timeout_value="$(env_value CLAUDE_UPSTREAM_TIMEOUT_MS '')"
  case "$timeout_value" in
    ''|120000|600000)
      set_new_env_value "$ENV_FILE" CLAUDE_UPSTREAM_TIMEOUT_MS 0
      log "Updated inference total timeout default to 0 (unlimited); account policies may set a limit." ;;
  esac
  for timeout_key in CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS; do
    timeout_value="$(env_value "$timeout_key" '')"
    case "$timeout_value" in
      ''|120000)
        set_new_env_value "$ENV_FILE" "$timeout_key" 600000
        log "Updated $timeout_key to 600000 ms (10 minutes)." ;;
    esac
  done
}
