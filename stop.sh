#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$ROOT_DIR/src"
PID_FILE="$APP_DIR/.data/server.pid"
SIDECAR_PID_FILE="$APP_DIR/.data/sidecar.pid"
SIDECAR_SCRIPT="$APP_DIR/sidecar/tls-sidecar.mjs"
INFRA_DIR="$ROOT_DIR/infra"
INFRA_COMPOSE="$INFRA_DIR/docker-compose.yml"
INFRA_MARKER="$APP_DIR/.data/infra.started"
COMPOSE_BIN="${COMPOSE_BIN:-}"
if [[ -z "$COMPOSE_BIN" ]]; then
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then COMPOSE_BIN="docker compose"; elif command -v docker-compose >/dev/null 2>&1; then COMPOSE_BIN="docker-compose"; fi
fi
WEBHOOK_RECEIVER_PID_FILE="$APP_DIR/.data/webhook-receiver.pid"
WEBHOOK_RECEIVER_SCRIPT="$ROOT_DIR/infra/webhook-receiver.mjs"

die() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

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

stop_server() {
  if [[ ! -f "$PID_FILE" ]]; then
    printf 'Server not running (no PID file).\n'
    return 0
  fi

  read -r SERVER_PID < "$PID_FILE" || true
  [[ "${SERVER_PID:-}" =~ ^[1-9][0-9]*$ ]] || die "Invalid PID in $PID_FILE"

  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    unlink "$PID_FILE"
    printf 'Server already stopped; removed stale PID file.\n'
    return 0
  fi

  is_server_process "$SERVER_PID" || die "PID $SERVER_PID is not this project's server; refusing to signal it"
  kill -TERM "$SERVER_PID"

  for ((attempt = 0; attempt < 20; attempt++)); do
    if ! kill -0 "$SERVER_PID" 2>/dev/null || ! is_server_process "$SERVER_PID"; then
      unlink "$PID_FILE"
      printf 'Stopped server (PID %s).\n' "$SERVER_PID"
      return 0
    fi
    sleep 0.5
  done

  is_server_process "$SERVER_PID" || {
    unlink "$PID_FILE"
    printf 'Stopped server (PID %s).\n' "$SERVER_PID"
    return 0
  }
  kill -KILL "$SERVER_PID"
  for ((attempt = 0; attempt < 10; attempt++)); do
    if ! kill -0 "$SERVER_PID" 2>/dev/null || ! is_server_process "$SERVER_PID"; then
      unlink "$PID_FILE"
      printf 'Force-stopped server (PID %s) after graceful shutdown timed out.\n' "$SERVER_PID"
      return 0
    fi
    sleep 0.5
  done

  die "Could not stop server PID $SERVER_PID; PID file retained at $PID_FILE"
}

stop_sidecar() {
  if [[ ! -f "$SIDECAR_PID_FILE" ]]; then
    printf 'TLS Sidecar not running (no PID file).\n'
    return 0
  fi

  read -r SIDECAR_PID < "$SIDECAR_PID_FILE" || true
  if [[ ! "${SIDECAR_PID:-}" =~ ^[1-9][0-9]*$ ]]; then
    unlink "$SIDECAR_PID_FILE"
    printf 'TLS Sidecar had an invalid PID file; removed it.\n'
    return 0
  fi

  if ! kill -0 "$SIDECAR_PID" 2>/dev/null || ! is_sidecar_process "$SIDECAR_PID"; then
    unlink "$SIDECAR_PID_FILE"
    printf 'TLS Sidecar already stopped; removed stale PID file.\n'
    return 0
  fi

  kill -TERM "$SIDECAR_PID"
  for ((attempt = 0; attempt < 10; attempt++)); do
    if ! kill -0 "$SIDECAR_PID" 2>/dev/null || ! is_sidecar_process "$SIDECAR_PID"; then
      unlink "$SIDECAR_PID_FILE"
      printf 'Stopped TLS Sidecar (PID %s).\n' "$SIDECAR_PID"
      return 0
    fi
    sleep 0.25
  done

  kill -KILL "$SIDECAR_PID" 2>/dev/null || true
  unlink "$SIDECAR_PID_FILE" 2>/dev/null || true
  printf 'Force-stopped TLS Sidecar (PID %s).\n' "$SIDECAR_PID"
}

stop_webhook_receiver() {
  if [[ ! -f "$WEBHOOK_RECEIVER_PID_FILE" ]]; then
    printf 'Webhook receiver not running (no PID file).\n'
    return 0
  fi
  read -r WEBHOOK_PID < "$WEBHOOK_RECEIVER_PID_FILE" || true
  if [[ "${WEBHOOK_PID:-}" =~ ^[1-9][0-9]*$ ]] && kill -0 "$WEBHOOK_PID" 2>/dev/null && is_webhook_process "$WEBHOOK_PID"; then
    kill -TERM "$WEBHOOK_PID" 2>/dev/null || true
    for ((attempt = 0; attempt < 20; attempt++)); do
      if ! kill -0 "$WEBHOOK_PID" 2>/dev/null || ! is_webhook_process "$WEBHOOK_PID"; then break; fi
      sleep 0.25
    done
    kill -KILL "$WEBHOOK_PID" 2>/dev/null || true
    printf 'Stopped webhook receiver (PID %s).\n' "$WEBHOOK_PID"
  else
    printf 'Webhook receiver already stopped.\n'
  fi
  unlink "$WEBHOOK_RECEIVER_PID_FILE" 2>/dev/null || true
}

stop_infra() {
  if [[ ! -f "$INFRA_MARKER" ]]; then
    printf 'Docker dependencies were not started by this project.\n'
    return 0
  fi
  if [[ -n "$COMPOSE_BIN" ]]; then
    # shellcheck disable=SC2086
    $COMPOSE_BIN -f "$INFRA_COMPOSE" down
  fi
  unlink "$INFRA_MARKER" 2>/dev/null || true
}

stop_server
stop_sidecar
stop_webhook_receiver
stop_infra
