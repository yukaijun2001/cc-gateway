#!/usr/bin/env bash
# Pull the current branch, replace only this project's containers/images, and
# redeploy while retaining every Docker volume, dotenv file and secret.
set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

usage() {
  cat <<'HELP'
Usage: ./docker_deploy.sh [options]
  --env-file PATH    Deployment dotenv file (default: docker/.env).
  --branch NAME      Fast-forward this existing local branch (default: current).
  --skip-verify      Forwarded to docker_install.sh after image replacement.
  --help             Show help without pulling, stopping or deleting anything.

The script updates only the Git checkout containing it. The worktree must be
clean, and docker/.env, docker/secrets and docker/license-issuer/secrets are
never reset. It stops this Compose project and removes its built images, then
runs docker_install.sh. Named data volumes and shared base images are retained.
HELP
}

BRANCH=""
INSTALL_ARGS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || die "--env-file requires a path."
      ENV_FILE="$(absolute_file "$2")"
      INSTALL_ARGS+=(--env-file "$ENV_FILE")
      shift 2 ;;
    --branch)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || die "--branch requires a name."
      BRANCH="$2"
      shift 2 ;;
    --skip-verify) INSTALL_ARGS+=(--skip-verify); shift ;;
    --help|-h) usage; exit 0 ;;
    *) die "Unknown option: $1 (see --help)." ;;
  esac
done
[[ -z "$BRANCH" || "$BRANCH" =~ ^[A-Za-z0-9._/-]+$ ]] || die "Branch name contains unsupported characters."
[[ ! "$BRANCH" =~ ^- && "$BRANCH" != *".."* && "$BRANCH" != */*/* ]] || die "Branch name is not accepted."

command -v git >/dev/null 2>&1 || die "git is required. No containers or data were changed."
git -C "$PROJECT_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "Deployment directory is not a Git checkout. No containers or data were changed."
repo_root="$(git -C "$PROJECT_ROOT" rev-parse --show-toplevel)"
[[ "$repo_root" == "$PROJECT_ROOT" ]] || die "Refusing to update a Git checkout whose root is not $PROJECT_ROOT."
current_branch="$(git -C "$PROJECT_ROOT" branch --show-current)"
[[ -n "$current_branch" ]] || die "Detached Git checkout cannot be updated safely. Check out the deployment branch first."
[[ -z "$BRANCH" || "$BRANCH" == "$current_branch" ]] || die "Checkout is on $current_branch, not $BRANCH. Refusing to switch branches automatically."
git -C "$PROJECT_ROOT" diff --quiet && git -C "$PROJECT_ROOT" diff --cached --quiet || die "Git worktree has local changes. Commit/stash them first; deployment files and data were not changed."
untracked="$(git -C "$PROJECT_ROOT" ls-files --others --exclude-standard)"
[[ -z "$untracked" ]] || die "Git worktree has untracked files. Move them first; deployment files and data were not changed."

select_compose
[[ -f "$ENV_FILE" ]] || die "Existing deployment config $ENV_FILE was not found. Run docker_install.sh for a first deployment; nothing was deleted."
resolve_secrets_dir
compose config --quiet

log "Fetching origin/$current_branch without changing local data or configuration..."
git -C "$PROJECT_ROOT" fetch --ff-only origin "$current_branch"
before="$(git -C "$PROJECT_ROOT" rev-parse --verify HEAD)"
git -C "$PROJECT_ROOT" merge --ff-only "origin/$current_branch"
after="$(git -C "$PROJECT_ROOT" rev-parse --verify HEAD)"
log "Source updated: $before -> $after"

log "Stopping this Compose project and removing only its built images..."
compose stop account-runtime-controller
remove_account_runtime_workers
compose --profile '*' down --remove-orphans || die "Could not stop project containers. No volumes were removed."
remove_project_images
log "Project containers and built images were removed. Volumes, configuration and secrets were retained."

log "Deploying the fetched source with the existing configuration..."
exec bash "$PROJECT_ROOT/docker/scripts/install.sh" "${INSTALL_ARGS[@]}"
