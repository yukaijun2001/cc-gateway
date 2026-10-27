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
# labelled, stateless inference containers; never prune images or volumes.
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
  if [[ "${COMPOSE_COMMAND[0]}" == sudo ]]; then
    # sudo normally strips exported overrides. Preserve only this resolved
    # deployment path, not the caller's arbitrary environment.
    sudo env "SECRETS_DIR=$SECRETS_DIR" "${COMPOSE_COMMAND[@]:1}" --project-directory "$DOCKER_DIR" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
  else
    "${COMPOSE_COMMAND[@]}" --project-directory "$DOCKER_DIR" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
  fi
}

diagnostics() {
  [[ "$COMPOSE_READY" == 1 && -f "$ENV_FILE" ]] || return 0
  compose ps >&2 || true
  compose logs --tail=60 gateway tls-sidecar postgres redis redpanda elasticsearch kibana >&2 || true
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
  case "$value" in http://*) PUBLIC_SCHEME=http; authority="${value#http://}" ;; https://*) PUBLIC_SCHEME=https; authority="${value#https://}" ;; *) die "--public-url must start with http:// or https://." ;; esac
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
  if [[ "$PUBLIC_SCHEME" == https && -n "$port" && "$port" != 443 ]]; then
    die "--public-url HTTPS requires port 443. Configure a custom HTTPS edge explicitly in the env file."
  fi
  PUBLIC_URL="$value"
  PUBLIC_HOST="$host"
  PUBLIC_PORT="${port:-$([[ "$PUBLIC_SCHEME" == https ]] && printf 443 || printf 80)}"
}

set_new_env_value() {
  local file="$1" key="$2" value="$3" temporary
  temporary="$(mktemp "${file}.edit.XXXXXX")"
  awk -v key="$key" -v value="$value" '
    BEGIN { found=0 }
    $0 ~ "^[[:space:]]*" key "[[:space:]]*=" { print key "=" value; found=1; next }
    { print }
    END { if (!found) print key "=" value }
  ' "$file" > "$temporary"
  chmod 600 "$temporary"
  mv "$temporary" "$file"
}
