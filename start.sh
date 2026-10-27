#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$ROOT_DIR/src"
DATA_DIR="$APP_DIR/.data"
PID_FILE="$DATA_DIR/server.pid"
LOG_FILE="$DATA_DIR/server.log"
NODE_BIN="${NODE_BIN:-$(command -v node || true)}"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-3000}"
# TLS Sidecar: local probe endpoint the console reads through
# GET /api/admin/system/components (component key "tls_sidecar"). The server
# only ever learns the address from the environment, so the launcher owns it.
TLS_SIDECAR_HOST="${TLS_SIDECAR_HOST:-127.0.0.1}"
TLS_SIDECAR_PORT="${TLS_SIDECAR_PORT:-39090}"
SIDECAR_PID_FILE="$DATA_DIR/sidecar.pid"
SIDECAR_LOG_FILE="$DATA_DIR/sidecar.log"
SIDECAR_SCRIPT="$APP_DIR/sidecar/tls-sidecar.mjs"
TLS_SIDECAR_PROBE_URL="${TLS_SIDECAR_PROBE_URL:-http://${TLS_SIDECAR_HOST}:${TLS_SIDECAR_PORT}/healthz}"
export TLS_SIDECAR_HOST TLS_SIDECAR_PORT TLS_SIDECAR_PROBE_URL

# Local external dependencies. Docker is preferred for Kafka-compatible
# Redpanda, Elasticsearch and Kibana; the webhook receiver is a small local
# process so its delivery can be verified from the persisted delivery record
# all the way to an actually received HTTP request.
INFRA_DIR="$ROOT_DIR/infra"
INFRA_COMPOSE="$INFRA_DIR/docker-compose.yml"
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
WEBHOOK_RECEIVER_SCRIPT="$ROOT_DIR/infra/webhook-receiver.mjs"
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
[[ -f "$APP_DIR/server.mjs" ]] || die "Cannot find $APP_DIR/server.mjs"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || die "PORT must be an integer from 1 to 65535"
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

process_command() {
  ps -p "$1" -o command= 2>/dev/null || true
}

is_server_process() {
  [[ "$(process_command "$1")" == *"$APP_DIR/server.mjs"* ]]
}

is_sidecar_process() {
  [[ "$(process_command "$1")" == *"$SIDECAR_SCRIPT"* ]]
}

is_webhook_process() {
  [[ "$(process_command "$1")" == *"$WEBHOOK_RECEIVER_SCRIPT"* ]]
}

is_healthy() {
  curl --noproxy '*' -fsS --max-time 1 "$BASE_URL/healthz" >/dev/null 2>&1
}

is_sidecar_healthy() {
  curl --noproxy '*' -fsS --max-time 1 "$TLS_SIDECAR_PROBE_URL" >/dev/null 2>&1
}

server_has_sidecar_env() {
  ps eww -p "$1" -o command= 2>/dev/null | tr ' ' '\n' | grep -q '^TLS_SIDECAR_PROBE_URL='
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

start_infra || exit 1
start_webhook_receiver || exit 1

if [[ -f "$PID_FILE" ]]; then
  read -r existing_pid < "$PID_FILE" || true
  [[ "${existing_pid:-}" =~ ^[1-9][0-9]*$ ]] || die "Invalid PID in $PID_FILE"
  if kill -0 "$existing_pid" 2>/dev/null; then
    is_server_process "$existing_pid" || die "PID $existing_pid is not this project's server; refusing to signal it"
    if ! server_has_sidecar_env "$existing_pid"; then
      printf 'Running server (PID %s) predates the TLS Sidecar probe setting; restarting it.\n' "$existing_pid"
      kill -TERM "$existing_pid" 2>/dev/null || true
      for ((attempt = 0; attempt < 20; attempt++)); do
        is_server_process "$existing_pid" || break
        sleep 0.25
      done
      if is_server_process "$existing_pid"; then
        kill -KILL "$existing_pid" 2>/dev/null || true
      fi
      unlink "$PID_FILE" 2>/dev/null || true
    fi
    for ((attempt = 0; attempt < 30; attempt++)); do
      if is_healthy; then
        start_sidecar || exit 1
        printf 'Already running: %s/admin-login and %s/auth (PID %s)\n' "$BASE_URL" "$BASE_URL" "$existing_pid"
        exit 0
      fi
      is_server_process "$existing_pid" || break
      sleep 1
    done
    die "Server process $existing_pid exists but did not become healthy; see $LOG_FILE"
  fi
  unlink "$PID_FILE"
fi

if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  die "Port $PORT is already in use; set PORT to another value"
fi

start_sidecar || exit 1

(cd "$APP_DIR" && npm run build)

cd "$APP_DIR"
# Detach a process session as well as its standard streams. A shell background
# job can otherwise disappear when the launching app closes its command group.
SERVER_PID="$("$NODE_BIN" --input-type=module - "$APP_DIR/server.mjs" "$HOST" "$PORT" "$LOG_FILE" <<'NODE'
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
child.unref();
closeSync(log);
console.log(child.pid);
NODE
)"
printf '%s\n' "$SERVER_PID" > "$PID_FILE"

for ((attempt = 0; attempt < 30; attempt++)); do
  if is_healthy; then
    printf 'Started: %s/admin-login and %s/auth (PID %s)\nLog: %s\n' "$BASE_URL" "$BASE_URL" "$SERVER_PID" "$LOG_FILE"
    exit 0
  fi
  is_server_process "$SERVER_PID" || break
  sleep 1
done

if is_server_process "$SERVER_PID"; then
  kill -TERM "$SERVER_PID" 2>/dev/null || true
  for ((attempt = 0; attempt < 10; attempt++)); do
    is_server_process "$SERVER_PID" || break
    sleep 1
  done
  if is_server_process "$SERVER_PID"; then
    kill -KILL "$SERVER_PID" 2>/dev/null || true
  fi
fi
if ! is_server_process "$SERVER_PID"; then
  unlink "$PID_FILE" 2>/dev/null || true
fi
printf 'Server failed to become healthy. Recent log output:\n' >&2
tail -n 40 "$LOG_FILE" >&2 || true
exit 1
