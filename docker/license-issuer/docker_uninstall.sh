#!/usr/bin/env bash
set -Eeuo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PURGE=0
YES=0
usage() { echo 'Usage: ./docker_uninstall.sh [--purge --yes]'; }
while (($#)); do
  case "$1" in
    --purge) PURGE=1; shift ;;
    --yes) YES=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; usage >&2; exit 2 ;;
  esac
done
if (( PURGE && ! YES )); then echo '--purge also requires --yes; it deletes the issuer database volume.' >&2; exit 2; fi
command -v docker >/dev/null 2>&1 || { echo 'Docker CLI is required.' >&2; exit 1; }
if docker compose version >/dev/null 2>&1; then COMPOSE=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then COMPOSE=(docker-compose)
else echo 'Docker Compose v2+ is required.' >&2; exit 1
fi
[[ -f "$DIR/.env" ]] || { echo 'No issuer .env found; nothing to stop.'; exit 0; }
ARGS=(--project-directory "$DIR" --env-file "$DIR/.env" -f "$DIR/compose.yml")
if (( PURGE )); then "${COMPOSE[@]}" "${ARGS[@]}" down --volumes --remove-orphans
else "${COMPOSE[@]}" "${ARGS[@]}" down --remove-orphans
fi
echo 'Issuer containers stopped. Signing/database secrets on disk are retained.'
if (( PURGE )); then echo 'Issuer database volume deleted. This cannot be undone; secrets were retained.'; else echo 'Issuer database volume preserved.'; fi
