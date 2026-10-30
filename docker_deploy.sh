#!/usr/bin/env bash
# Stable update entry point; implementation lives under docker/scripts/.
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec bash "$ROOT/docker/scripts/deploy-latest.sh" "$@"
