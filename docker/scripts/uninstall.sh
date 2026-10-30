#!/usr/bin/env bash
set -Eeuo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

usage() {
  cat <<'HELP'
Usage: ./docker_uninstall.sh [--env-file PATH] [--purge [--yes]]
  --env-file PATH  The same deployment dotenv file used for installation.
  --purge          Also remove this Compose project's persistent data volumes.
  --yes            Confirm volume destruction (only valid with --purge).
  --help           Show help without changing anything.

Default uninstall stops/removes this project's containers, networks and the
three images built for it (claude-gateway:local, claude-gateway-web:local,
claude-license-issuer:local).
PostgreSQL/Redis/Kafka/Elasticsearch volumes, env files and secrets are retained,
as are shared database/runtime images used by other projects.
Even --purge preserves env files, secret files, source code and Docker Engine.
Other Docker projects, volumes and images are never pruned. Reinstall with the
same --env-file to reuse retained data. CONFIRM_PURGE=yes also confirms --purge.
HELP
}

PURGE=0
ASSUME_YES=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file) [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || die "--env-file requires a path."; ENV_FILE="$(absolute_file "$2")"; shift 2 ;;
    --purge) PURGE=1; shift ;;
    --yes) ASSUME_YES=1; shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unknown option: $1 (see --help)." ;;
  esac
done
[[ "$ASSUME_YES" == 0 || "$PURGE" == 1 ]] || die "--yes is only meaningful together with --purge."
if [[ ! -f "$ENV_FILE" ]]; then log "No deployment configuration at $ENV_FILE; nothing was uninstalled."; exit 0; fi
resolve_secrets_dir
select_compose
compose config --quiet
if [[ "$PURGE" == 1 ]]; then
  log "This will delete this Compose project's PostgreSQL, Redis, Kafka, Elasticsearch and other named data volumes."
  if [[ "$ASSUME_YES" != 1 && "${CONFIRM_PURGE:-}" != yes ]]; then
    [[ -t 0 ]] || die "Noninteractive purge requires --purge --yes or CONFIRM_PURGE=yes. No resources were changed."
    read -r -p 'Type PURGE to continue: ' confirmation
    [[ "$confirmation" == PURGE ]] || die "Purge cancelled; no resources were changed."
  fi
  compose stop account-runtime-controller
  remove_account_runtime_workers
  compose --profile '*' down --remove-orphans --volumes || die "Uninstall failed; inspect Compose status before retrying."
  remove_project_images
  log "Project containers/networks/data volumes and project-built images were removed. Shared images, configuration and encryption keys were retained at $ENV_FILE and $SECRETS_DIR."
else
  compose stop account-runtime-controller
  remove_account_runtime_workers
  compose --profile '*' down --remove-orphans || die "Uninstall failed; inspect Compose status before retrying."
  remove_project_images
  log "Project containers/networks and project-built images were removed. Data volumes, shared images, configuration and secret contents were retained."
  log "Reinstall with the same --env-file to rebuild the application images and resume. Use --purge only when intentionally deleting stored data."
fi
