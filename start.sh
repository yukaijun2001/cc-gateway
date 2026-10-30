#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$ROOT_DIR/src"
RUNTIME_DIR="$ROOT_DIR/server/compat"
DATA_DIR="${LOCAL_DATA_DIR:-$APP_DIR/.data}"
WEB_PID_FILE="$DATA_DIR/web.pid"
WEB_LOG_FILE="$DATA_DIR/web.log"
VITE_SCRIPT="$ROOT_DIR/node_modules/vite/bin/vite.js"
PID_FILE="$DATA_DIR/server.pid"
LOG_FILE="$DATA_DIR/server.log"
NODE_BIN="${NODE_BIN:-$(command -v node || true)}"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-3000}"
LOCAL_API_PORT="${LOCAL_API_PORT:-3001}"
LOCAL_API_HOST="${LOCAL_API_HOST:-127.0.0.1}"
DATA_FILE="${DATA_FILE:-$DATA_DIR/state.json}"
TLS_SIDECAR_STATE_FILE="${TLS_SIDECAR_STATE_FILE:-$DATA_FILE}"
export DATA_FILE TLS_SIDECAR_STATE_FILE
# TLS Sidecar: local probe endpoint the console reads through
# GET /api/admin/system/components (component key "tls_sidecar"). The server
# only ever learns the address from the environment, so the launcher owns it.
TLS_SIDECAR_HOST="${TLS_SIDECAR_HOST:-127.0.0.1}"
TLS_SIDECAR_PORT="${TLS_SIDECAR_PORT:-39090}"
SIDECAR_PID_FILE="$DATA_DIR/sidecar.pid"
SIDECAR_LOG_FILE="$DATA_DIR/sidecar.log"
SIDECAR_SCRIPT="$RUNTIME_DIR/bin/tls-sidecar.mjs"
TLS_SIDECAR_PROBE_URL="${TLS_SIDECAR_PROBE_URL:-http://${TLS_SIDECAR_HOST}:${TLS_SIDECAR_PORT}/healthz}"
export TLS_SIDECAR_HOST TLS_SIDECAR_PORT TLS_SIDECAR_PROBE_URL

# Local external dependencies. Docker is preferred for Kafka-compatible
# Redpanda, Elasticsearch and Kibana; the webhook receiver is a small local
# process so its delivery can be verified from the persisted delivery record
# all the way to an actually received HTTP request.
INFRA_DIR="$ROOT_DIR/docker/local"
INFRA_COMPOSE="$INFRA_DIR/webhook-compose.yml"
INFRA_MARKER="$DATA_DIR/infra.started"
COMPOSE_BIN="${COMPOSE_BIN:-}"
if [[ -z "$COMPOSE_BIN" ]]; then
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    COMPOSE_BIN="docker compose"
  elif command -v docker-compose >/dev/null 2>&1; then
    COMPOSE_BIN="docker-compose"
  fi
fi
START_INFRA="${START_INFRA:-true}"
START_WEBHOOK_RECEIVER="${START_WEBHOOK_RECEIVER:-true}"
WEBHOOK_RECEIVER_HOST="${WEBHOOK_RECEIVER_HOST:-127.0.0.1}"
WEBHOOK_RECEIVER_PORT="${WEBHOOK_RECEIVER_PORT:-18081}"
WEBHOOK_RECEIVER_FILE="${WEBHOOK_RECEIVER_FILE:-$DATA_DIR/webhook-received.jsonl}"
WEBHOOK_RECEIVER_PID_FILE="$DATA_DIR/webhook-receiver.pid"
WEBHOOK_RECEIVER_LOG_FILE="$DATA_DIR/webhook-receiver.log"
WEBHOOK_RECEIVER_SCRIPT="$ROOT_DIR/server/compat/bin/webhook-receiver.mjs"
KIBANA_URL="${KIBANA_URL:-http://127.0.0.1:5601/admin/kibana}"
KIBANA_BASE_PATH="${KIBANA_BASE_PATH:-/admin/kibana}"
KIBANA_UPSTREAM_BASE_PATH="${KIBANA_UPSTREAM_BASE_PATH:-/admin/kibana}"
DOCKER_METRICS_ENABLED="${DOCKER_METRICS_ENABLED:-true}"
DOCKER_BIN="${DOCKER_BIN:-$(command -v docker || true)}"
export WEBHOOK_RECEIVER_HOST WEBHOOK_RECEIVER_PORT WEBHOOK_RECEIVER_FILE KIBANA_URL KIBANA_BASE_PATH KIBANA_UPSTREAM_BASE_PATH DOCKER_METRICS_ENABLED DOCKER_BIN
# This launcher is for local development. Production still requires the
# account module's separate ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION opt-in.
ENABLE_DEVELOPMENT_ACCOUNTS="${ENABLE_DEVELOPMENT_ACCOUNTS:-true}"
export ENABLE_DEVELOPMENT_ACCOUNTS
if [[ "$ENABLE_DEVELOPMENT_ACCOUNTS" == "true" ]]; then
  # The live target currently advertises exactly ["magic_code"]
  # (GET /api/auth/methods). Keep that as the default so /auth renders the
  # single email-code flow with no mode-tab bar. Set
  # LOCAL_AUTH_METHODS=magic_code,password_login explicitly when a local
  # password entry point is needed for seeded fixture accounts.
  LOCAL_AUTH_METHODS="${LOCAL_AUTH_METHODS:-magic_code}"
  export LOCAL_AUTH_METHODS
fi

# The captured login is a supplier administrator. Explicit environment values
# still take precedence for other local roles.
OFFLINE_ADMIN_ROLE="${OFFLINE_ADMIN_ROLE:-vendor}"
if [[ "$OFFLINE_ADMIN_ROLE" == "vendor" ]]; then
  OFFLINE_VENDOR_ROLE="${OFFLINE_VENDOR_ROLE:-admin}"
fi
if [[ -n "${OFFLINE_ADMIN_IDENTIFIER:-}" && -z "${OFFLINE_ADMIN_USERNAME:-}" ]]; then
  OFFLINE_ADMIN_USERNAME="${OFFLINE_ADMIN_IDENTIFIER%%@*}"
fi
export OFFLINE_ADMIN_ROLE
[[ -z "${OFFLINE_VENDOR_ROLE:-}" ]] || export OFFLINE_VENDOR_ROLE
[[ -z "${OFFLINE_ADMIN_USERNAME:-}" ]] || export OFFLINE_ADMIN_USERNAME

die() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

[[ -n "$NODE_BIN" ]] || die "Node.js is not installed or not on PATH"
command -v npm >/dev/null 2>&1 || die "npm is not installed or not on PATH"
command -v curl >/dev/null 2>&1 || die "curl is required for the readiness check"
[[ -f "$RUNTIME_DIR/bin/server.mjs" ]] || die "Cannot find $RUNTIME_DIR/bin/server.mjs"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || die "PORT must be an integer from 1 to 65535"
[[ "$LOCAL_API_PORT" =~ ^[0-9]+$ ]] && (( LOCAL_API_PORT > 0 && LOCAL_API_PORT < 65536 )) || die "LOCAL_API_PORT must be an integer from 1 to 65535"
[[ "$PORT" != "$LOCAL_API_PORT" ]] || die "PORT and LOCAL_API_PORT must differ"
[[ "$TLS_SIDECAR_PORT" =~ ^[0-9]+$ ]] && (( TLS_SIDECAR_PORT > 0 && TLS_SIDECAR_PORT < 65536 )) || die "TLS_SIDECAR_PORT must be an integer from 1 to 65535"
[[ -f "$SIDECAR_SCRIPT" ]] || die "Cannot find $SIDECAR_SCRIPT"

PROBE_HOST="$HOST"
if [[ "$PROBE_HOST" == "0.0.0.0" || "$PROBE_HOST" == "::" ]]; then
  PROBE_HOST="127.0.0.1"
fi
if [[ "$PROBE_HOST" == *:* ]]; then
  PROBE_HOST="[$PROBE_HOST]"
fi
BASE_URL="http://${PROBE_HOST}:${PORT}"
API_PROBE_HOST="$LOCAL_API_HOST"
[[ "$API_PROBE_HOST" != "0.0.0.0" && "$API_PROBE_HOST" != "::" ]] || API_PROBE_HOST="127.0.0.1"
[[ "$API_PROBE_HOST" != *:* ]] || API_PROBE_HOST="[$API_PROBE_HOST]"
API_BASE_URL="http://${API_PROBE_HOST}:${LOCAL_API_PORT}"
export VITE_API_PROXY="$API_BASE_URL"
# Keep public URLs on the original console entrypoint, never the private API
# listener. Explicit settings remain authoritative; Docker does not use this file.
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-$BASE_URL}"
CORS_ORIGINS="${CORS_ORIGINS:-$BASE_URL}"
export PUBLIC_BASE_URL CORS_ORIGINS

process_command() {
  ps -p "$1" -o command= 2>/dev/null || true
}

is_server_process() {
  [[ "$(process_command "$1")" == *"$RUNTIME_DIR/bin/server.mjs"* ]]
}

is_sidecar_process() {
  [[ "$(process_command "$1")" == *"$SIDECAR_SCRIPT"* ]]
}

is_webhook_process() {
  [[ "$(process_command "$1")" == *"$WEBHOOK_RECEIVER_SCRIPT"* ]]
}

is_healthy() {
  curl --noproxy '*' -fsS --max-time 1 "$API_BASE_URL/healthz" >/dev/null 2>&1
}

is_sidecar_healthy() {
  curl --noproxy '*' -fsS --max-time 1 "$TLS_SIDECAR_PROBE_URL" >/dev/null 2>&1
}

is_web_process() {
  [[ "$(process_command "$1")" == *"$VITE_SCRIPT"* ]]
}

is_web_healthy() {
  curl --noproxy '*' -fsS --max-time 2 "$BASE_URL/healthz" >/dev/null 2>&1 &&
    curl --noproxy '*' -fsS --max-time 2 "$BASE_URL/admin-login" | grep -q 'id="root"'
}

start_sidecar() {
  mkdir -p "$DATA_DIR"
  if [[ -f "$SIDECAR_PID_FILE" ]]; then
    read -r existing_sidecar_pid < "$SIDECAR_PID_FILE" || true
    if [[ "${existing_sidecar_pid:-}" =~ ^[1-9][0-9]*$ ]] && kill -0 "$existing_sidecar_pid" 2>/dev/null && is_sidecar_process "$existing_sidecar_pid"; then
      for ((attempt = 0; attempt < 20; attempt++)); do
        if is_sidecar_healthy; then
          printf 'TLS Sidecar already running: %s (PID %s)\n' "$TLS_SIDECAR_PROBE_URL" "$existing_sidecar_pid"
          return 0
        fi
        sleep 0.25
      done
      kill -TERM "$existing_sidecar_pid" 2>/dev/null || true
      sleep 0.5
    fi
    unlink "$SIDECAR_PID_FILE" 2>/dev/null || true
  fi

  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$TLS_SIDECAR_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    die "Port $TLS_SIDECAR_PORT is already in use; set TLS_SIDECAR_PORT to another value"
  fi

  SIDECAR_PID="$("$NODE_BIN" --input-type=module - "$SIDECAR_SCRIPT" "$SIDECAR_LOG_FILE" <<'NODE'
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { openSync, closeSync } from 'node:fs';
import path from 'node:path';
const [script, logFile] = process.argv.slice(2);
const log = openSync(logFile, 'a', 0o600);
const child = spawn(process.execPath, [script], {
  cwd: path.dirname(path.dirname(script)), env: process.env, detached: true, stdio: ['ignore', log, log],
});
await once(child, 'spawn');
child.unref();
closeSync(log);
console.log(child.pid);
NODE
)"
  printf '%s\n' "$SIDECAR_PID" > "$SIDECAR_PID_FILE"

  for ((attempt = 0; attempt < 40; attempt++)); do
    if is_sidecar_healthy; then
      printf 'TLS Sidecar started: %s (PID %s)\n' "$TLS_SIDECAR_PROBE_URL" "$SIDECAR_PID"
      return 0
    fi
    is_sidecar_process "$SIDECAR_PID" || break
    sleep 0.25
  done

  if is_sidecar_process "$SIDECAR_PID"; then
    kill -TERM "$SIDECAR_PID" 2>/dev/null || true
  fi
  unlink "$SIDECAR_PID_FILE" 2>/dev/null || true
  printf 'TLS Sidecar failed to become healthy. Recent log output:\n' >&2
  tail -n 20 "$SIDECAR_LOG_FILE" >&2 || true
  return 1
}

start_infra() {
  [[ "$START_INFRA" == "true" ]] || return 0
  [[ -f "$INFRA_COMPOSE" ]] || die "Cannot find $INFRA_COMPOSE"
  [[ -n "$COMPOSE_BIN" ]] || die "Docker Compose is required for local Kafka/Kibana dependencies"
  # shellcheck disable=SC2086
  $COMPOSE_BIN -f "$INFRA_COMPOSE" up -d
  printf '%s\n' "$(date -u +%FT%TZ)" > "$INFRA_MARKER"
  for ((attempt = 0; attempt < 60; attempt++)); do
    if curl --noproxy '*' -fsS --max-time 2 http://127.0.0.1:9200/_cluster/health >/dev/null 2>&1 && \
       curl --noproxy '*' -fsS --max-time 2 http://127.0.0.1:5601/admin/kibana/api/status >/dev/null 2>&1; then
      printf 'Docker dependencies ready (Redpanda :19092/:18082, Elasticsearch :9200, Kibana :5601).\n'
      return 0
    fi
    sleep 2
  done
  printf 'Docker dependencies did not become ready. Recent status:\n' >&2
  # shellcheck disable=SC2086
  $COMPOSE_BIN -f "$INFRA_COMPOSE" ps >&2 || true
  return 1
}

start_webhook_receiver() {
  [[ "$START_WEBHOOK_RECEIVER" == "true" ]] || return 0
  [[ -f "$WEBHOOK_RECEIVER_SCRIPT" ]] || die "Cannot find $WEBHOOK_RECEIVER_SCRIPT"
  if [[ -f "$WEBHOOK_RECEIVER_PID_FILE" ]]; then
    read -r existing_webhook_pid < "$WEBHOOK_RECEIVER_PID_FILE" || true
    if [[ "${existing_webhook_pid:-}" =~ ^[1-9][0-9]*$ ]] && kill -0 "$existing_webhook_pid" 2>/dev/null && is_webhook_process "$existing_webhook_pid"; then
      if curl --noproxy '*' -fsS --max-time 1 "http://${WEBHOOK_RECEIVER_HOST}:${WEBHOOK_RECEIVER_PORT}/healthz" >/dev/null 2>&1; then
        printf 'Webhook receiver already running: http://%s:%s (PID %s)\n' "$WEBHOOK_RECEIVER_HOST" "$WEBHOOK_RECEIVER_PORT" "$existing_webhook_pid"
        return 0
      fi
    fi
    unlink "$WEBHOOK_RECEIVER_PID_FILE" 2>/dev/null || true
  fi
  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$WEBHOOK_RECEIVER_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    die "Port $WEBHOOK_RECEIVER_PORT is already in use; set WEBHOOK_RECEIVER_PORT to another value"
  fi
  mkdir -p "$DATA_DIR"
  WEBHOOK_PID="$($NODE_BIN --input-type=module - "$WEBHOOK_RECEIVER_SCRIPT" "$WEBHOOK_RECEIVER_LOG_FILE" <<'NODE'
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { openSync, closeSync } from 'node:fs';
import path from 'node:path';
const [script, logFile] = process.argv.slice(2);
const log = openSync(logFile, 'a', 0o600);
const child = spawn(process.execPath, [script], { cwd: path.dirname(path.dirname(script)), env: process.env, detached: true, stdio: ['ignore', log, log] });
await once(child, 'spawn');
child.unref();
closeSync(log);
console.log(child.pid);
NODE
  )"
  printf '%s\n' "$WEBHOOK_PID" > "$WEBHOOK_RECEIVER_PID_FILE"
  for ((attempt = 0; attempt < 20; attempt++)); do
    if curl --noproxy '*' -fsS --max-time 1 "http://${WEBHOOK_RECEIVER_HOST}:${WEBHOOK_RECEIVER_PORT}/healthz" >/dev/null 2>&1; then
      printf 'Webhook receiver started: http://%s:%s (PID %s)\n' "$WEBHOOK_RECEIVER_HOST" "$WEBHOOK_RECEIVER_PORT" "$WEBHOOK_PID"
      return 0
    fi
    is_webhook_process "$WEBHOOK_PID" || break
    sleep 0.25
  done
  tail -n 20 "$WEBHOOK_RECEIVER_LOG_FILE" >&2 || true
  return 1
}

mkdir -p "$DATA_DIR"

# Ensure all three existing package boundaries are present before starting any
# long-running services. npm ci is only needed for missing/stale dependencies.
for package_dir in "$ROOT_DIR" "$ROOT_DIR/server" "$APP_DIR"; do
  if ! npm --prefix "$package_dir" ls --depth=0 >/dev/null 2>&1; then
    printf 'Installing locked dependencies: %s\n' "$package_dir"
    npm --prefix "$package_dir" ci --no-audit --no-fund
  fi
done
npm --prefix "$ROOT_DIR/server" run build
npm --prefix "$APP_DIR" run build

# Local sessions remain signed and stable across restarts. Never print the
# secret, put it in argv, or generate a production fallback.
if [[ "${NODE_ENV:-development}" != "production" && -z "${JWT_SECRET:-}" && -z "${JWT_SECRET_FILE:-}" ]]; then
  JWT_SECRET_FILE="$DATA_DIR/.jwt-secret"
  "$NODE_BIN" --input-type=module - "$JWT_SECRET_FILE" <<'NODE'
import { randomBytes } from 'node:crypto';
import { chmodSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
try { writeFileSync(file, randomBytes(48).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 }); }
catch (error) { if (error.code !== 'EEXIST') throw error; }
if (!lstatSync(file).isFile()) throw new Error('Local JWT secret must be a regular file');
chmodSync(file, 0o600);
if (Buffer.byteLength(readFileSync(file, 'utf8').trim()) < 32) throw new Error('Local JWT secret must contain at least 32 bytes');
NODE
  export JWT_SECRET_FILE
fi

# A failed start only signals processes created by this invocation.
STARTED_SERVER_PID=""
STARTED_WEB_PID=""
cleanup_failed_start() {
  local result=$?
  if [[ "$result" != "0" ]]; then
    if [[ -n "$STARTED_WEB_PID" ]] && is_web_process "$STARTED_WEB_PID"; then kill -TERM "$STARTED_WEB_PID" 2>/dev/null || true; unlink "$WEB_PID_FILE" 2>/dev/null || true; fi
    if [[ -n "$STARTED_SERVER_PID" ]] && is_server_process "$STARTED_SERVER_PID"; then kill -TERM "$STARTED_SERVER_PID" 2>/dev/null || true; unlink "$PID_FILE" 2>/dev/null || true; fi
    if [[ -n "${SIDECAR_PID:-}" ]] && is_sidecar_process "$SIDECAR_PID"; then kill -TERM "$SIDECAR_PID" 2>/dev/null || true; unlink "$SIDECAR_PID_FILE" 2>/dev/null || true; fi
  fi
}
trap cleanup_failed_start EXIT

start_infra || exit 1
start_webhook_receiver || exit 1

SERVER_PID=""
if [[ -f "$PID_FILE" ]]; then
  read -r existing_pid < "$PID_FILE" || true
  [[ "${existing_pid:-}" =~ ^[1-9][0-9]*$ ]] || die "Invalid PID in $PID_FILE"
  if kill -0 "$existing_pid" 2>/dev/null; then
    is_server_process "$existing_pid" || die "PID $existing_pid is not this project's server; refusing to signal it"
    is_healthy || die "Existing API is not healthy at $API_BASE_URL; run ./stop.sh before changing ports"
    SERVER_PID="$existing_pid"
  else
    unlink "$PID_FILE"
  fi
fi

if [[ -z "$SERVER_PID" ]]; then
  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$LOCAL_API_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    die "Port $LOCAL_API_PORT is already in use; set LOCAL_API_PORT to another value"
  fi
  SERVER_PID="$("$NODE_BIN" --input-type=module - "$RUNTIME_DIR/bin/server.mjs" "$LOCAL_API_HOST" "$LOCAL_API_PORT" "$LOG_FILE" <<'NODE'
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { openSync, closeSync } from 'node:fs';
import path from 'node:path';
const [script, host, port, logFile] = process.argv.slice(2);
const log = openSync(logFile, 'a', 0o600);
const child = spawn(process.execPath, [script, '--host', host, '--port', port], {
  cwd: path.dirname(script), env: process.env, detached: true, stdio: ['ignore', log, log],
});
await once(child, 'spawn');
child.unref(); closeSync(log); console.log(child.pid);
NODE
)"
  STARTED_SERVER_PID="$SERVER_PID"
  printf '%s\n' "$SERVER_PID" > "$PID_FILE"
fi
for ((attempt = 0; attempt < 30; attempt++)); do
  is_healthy && break
  is_server_process "$SERVER_PID" || break
  sleep 1
done
if ! is_healthy; then tail -n 40 "$LOG_FILE" >&2 || true; die "API failed to become healthy at $API_BASE_URL"; fi

# The sidecar probes persisted state, which a fresh API initializes first.
start_sidecar || exit 1

WEB_PID=""
if [[ -f "$WEB_PID_FILE" ]]; then
  read -r existing_web_pid < "$WEB_PID_FILE" || true
  [[ "${existing_web_pid:-}" =~ ^[1-9][0-9]*$ ]] || die "Invalid PID in $WEB_PID_FILE"
  if kill -0 "$existing_web_pid" 2>/dev/null; then
    is_web_process "$existing_web_pid" || die "PID $existing_web_pid is not this project's console; refusing to signal it"
    WEB_PID="$existing_web_pid"
  else
    unlink "$WEB_PID_FILE"
  fi
fi
if [[ -z "$WEB_PID" ]]; then
  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    die "Port $PORT is already in use; set PORT to another value"
  fi
  WEB_PID="$("$NODE_BIN" --input-type=module - "$VITE_SCRIPT" "$ROOT_DIR" "$HOST" "$PORT" "$WEB_LOG_FILE" <<'NODE'
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { openSync, closeSync } from 'node:fs';
const [script, root, host, port, logFile] = process.argv.slice(2);
const log = openSync(logFile, 'a', 0o600);
const child = spawn(process.execPath, [script, '--host', host, '--port', port, '--strictPort'], {
  cwd: root, env: process.env, detached: true, stdio: ['ignore', log, log],
});
await once(child, 'spawn');
child.unref(); closeSync(log); console.log(child.pid);
NODE
)"
  STARTED_WEB_PID="$WEB_PID"
  printf '%s\n' "$WEB_PID" > "$WEB_PID_FILE"
fi
for ((attempt = 0; attempt < 30; attempt++)); do
  if is_web_healthy; then
    printf 'Started: %s/admin-login and %s/auth (console PID %s, API PID %s)\nAPI: %s\nLogs: %s and %s\n' "$BASE_URL" "$BASE_URL" "$WEB_PID" "$SERVER_PID" "$API_BASE_URL" "$WEB_LOG_FILE" "$LOG_FILE"
    exit 0
  fi
  is_web_process "$WEB_PID" || break
  sleep 1
done
tail -n 40 "$WEB_LOG_FILE" >&2 || true
die "Console failed to become healthy at $BASE_URL"
