#!/usr/bin/env bash
# Install only missing Docker prerequisites. Never restart a reachable daemon.
set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

if [[ "${1:-}" == --help || "${1:-}" == -h ]]; then
  cat <<'HELP'
Usage: bootstrap-docker.sh
Installs missing Docker/Compose prerequisites with the official Docker apt/dnf
repository on Ubuntu/Debian/RHEL-family Linux, or Homebrew + Colima on macOS.
A reachable Docker daemon is left running; this script never restarts it.
Linux administrative actions use root or sudo. Homebrew must already exist on macOS.
HELP
  exit 0
fi
[[ $# == 0 ]] || die "Unknown bootstrap argument: $1"

root_command() {
  if [[ $EUID == 0 ]]; then "$@"
  elif command -v sudo >/dev/null 2>&1; then sudo "$@"
  else die "Root or sudo is required to install/start Docker on Linux."
  fi
}
compose_available() {
  docker compose version >/dev/null 2>&1 || (command -v docker-compose >/dev/null 2>&1 && docker-compose version >/dev/null 2>&1)
}
buildx_available() { docker buildx version >/dev/null 2>&1; }
linux_daemon_ready() {
  docker info >/dev/null 2>&1 && return 0
  if [[ $EUID == 0 ]]; then return 1; fi
  command -v sudo >/dev/null 2>&1 && sudo -n docker info >/dev/null 2>&1
}
os_release_value() {
  awk -F= -v key="$1" '$1==key { value=substr($0,index($0,"=")+1); gsub(/^"|"$/, "", value); print value; exit }' /etc/os-release
}

install_linux_packages() {
  local engine_needed="$1" distro like base codename arch
  [[ -r /etc/os-release ]] || die "Cannot identify Linux distribution (/etc/os-release missing)."
  distro="$(os_release_value ID)"; like="$(os_release_value ID_LIKE)"
  case " $distro $like " in
    *ubuntu*|*debian*)
      if [[ "$distro" == ubuntu || " $like " == *" ubuntu "* ]]; then base=ubuntu; else base=debian; fi
      codename="$(os_release_value VERSION_CODENAME)"
      if [[ "$base" == ubuntu && "$distro" != ubuntu ]]; then codename="$(os_release_value UBUNTU_CODENAME)"; fi
      [[ "$codename" =~ ^[a-z][a-z0-9-]*$ ]] || die "Cannot determine the Debian/Ubuntu base codename. Install Docker manually for this distribution."
      root_command apt-get update
      root_command env DEBIAN_FRONTEND=noninteractive apt-get install -y ca-certificates curl
      root_command install -m 0755 -d /etc/apt/keyrings
      root_command curl -fsSL "https://download.docker.com/linux/$base/gpg" -o /etc/apt/keyrings/docker.asc
      root_command chmod a+r /etc/apt/keyrings/docker.asc
      arch="$(dpkg --print-architecture)"
      printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/%s %s stable\n' "$arch" "$base" "$codename" |
        root_command tee /etc/apt/sources.list.d/claude-gateway-docker.list >/dev/null
      root_command apt-get update
      if [[ "$engine_needed" == 1 ]]; then
        root_command env DEBIAN_FRONTEND=noninteractive apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
      else root_command env DEBIAN_FRONTEND=noninteractive apt-get install -y docker-buildx-plugin docker-compose-plugin
      fi
      ;;
    *rhel*|*centos*|*rocky*|*almalinux*|*fedora*)
      command -v dnf >/dev/null 2>&1 || die "This RHEL-family host needs dnf (or install Docker manually)."
      case "$distro" in rhel) base=rhel ;; fedora) base=fedora ;; *) base=centos ;; esac
      root_command dnf install -y dnf-plugins-core ca-certificates curl
      root_command curl -fsSL "https://download.docker.com/linux/$base/docker-ce.repo" -o /etc/yum.repos.d/claude-gateway-docker.repo
      if [[ "$engine_needed" == 1 ]]; then root_command dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
      else root_command dnf install -y docker-buildx-plugin docker-compose-plugin
      fi
      ;;
    *) die "Unsupported automatic Docker installation for '$distro'. Install Docker Engine and Compose v2+, then rerun docker_install.sh." ;;
  esac
}

case "$(uname -s)" in
  Linux)
    if [[ -d /www/server/panel ]]; then
      log "BaoTa panel detected. Its Nginx, databases and Docker engine will not be replaced."
      command -v docker >/dev/null 2>&1 || die "BaoTa host has no Docker command. Install Docker from the BaoTa app store, then rerun. No panel package was changed."
      linux_daemon_ready || die "BaoTa Docker daemon is not reachable. Start it from the BaoTa Docker app, then rerun. No engine was installed."
      compose_available || die "BaoTa Docker has no Compose v2. Enable Compose in the BaoTa Docker app, then rerun. Official docker-ce packages were not installed."
      buildx_available || die "BaoTa Docker has no Buildx. Install the Docker Buildx plugin from the BaoTa Docker app, then rerun. Official docker-ce packages were not installed."
    else
    engine_needed=0
    if ! command -v docker >/dev/null 2>&1; then engine_needed=1
    elif ! linux_daemon_ready && ! command -v dockerd >/dev/null 2>&1; then engine_needed=1
    fi
    if [[ "$engine_needed" == 1 ]] || ! compose_available || ! buildx_available; then install_linux_packages "$engine_needed"; fi
    fi
    if ! linux_daemon_ready; then
      if root_command docker info >/dev/null 2>&1; then :
      elif command -v systemctl >/dev/null 2>&1; then root_command systemctl enable --now docker
      elif command -v service >/dev/null 2>&1; then root_command service docker start
      else die "Docker is installed but no supported service manager is available. Start dockerd, then rerun."
      fi
    fi
    if ! docker info >/dev/null 2>&1; then
      root_command docker info >/dev/null 2>&1 || die "Docker was installed/started but its daemon remains unreachable."
    fi
    ;;
  Darwin)
    missing=()
    command -v docker >/dev/null 2>&1 || missing+=(docker)
    if ! compose_available; then missing+=(docker-compose); fi
    if ! buildx_available; then missing+=(docker-buildx); fi
    daemon_ready=0
    docker info >/dev/null 2>&1 && daemon_ready=1
    if [[ "$daemon_ready" == 0 ]] && ! command -v colima >/dev/null 2>&1; then missing+=(colima); fi
    if [[ ${#missing[@]} -gt 0 ]]; then
      command -v brew >/dev/null 2>&1 || die "Homebrew is required for automatic macOS setup. Install it from https://brew.sh, then rerun."
      brew install "${missing[@]}"
    fi
    if ! buildx_available && command -v brew >/dev/null 2>&1; then
      # Homebrew keeps CLI plugins outside Docker's default plugin lookup.
      # Symlink only absent plugin names; never replace an existing plugin.
      plugin_source="$(brew --prefix)/lib/docker/cli-plugins/docker-buildx"
      plugin_dir="${DOCKER_CONFIG:-$HOME/.docker}/cli-plugins"
      if [[ -x "$plugin_source" && ! -e "$plugin_dir/docker-buildx" && ! -L "$plugin_dir/docker-buildx" ]]; then
        mkdir -p "$plugin_dir"
        ln -s "$plugin_source" "$plugin_dir/docker-buildx"
      fi
    fi
    if [[ "$daemon_ready" == 0 ]]; then
      log "Starting Colima (4 CPUs, 8 GiB RAM, 60 GiB disk; reachable daemons are never restarted)."
      colima start --cpu "${COLIMA_CPU:-4}" --memory "${COLIMA_MEMORY:-8}" --disk "${COLIMA_DISK:-60}"
    fi
    docker info >/dev/null 2>&1 || die "Colima started but Docker is unreachable. Inspect docker context ls and colima status."
    ;;
  *) die "Automatic setup supports Linux and macOS only. Install Docker Engine and Compose v2+ manually." ;;
esac
compose_available || die "Docker Compose is still unavailable after bootstrap. Check package-manager output."
buildx_available || die "Docker Buildx is unavailable after bootstrap. Install/register the Docker buildx plugin before building."
log "Docker Engine and Compose are available. Existing running services were not restarted."
