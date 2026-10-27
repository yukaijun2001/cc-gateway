#!/usr/bin/env bash
# Ensure host-side public IPv4 detection tools exist before creating settings.
# This helper never inspects, installs, or restarts Docker.
set -Eeuo pipefail

die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
log() { printf '%s\n' "$*"; }
available() { command -v "$1" >/dev/null 2>&1 && "$1" --version >/dev/null 2>&1; }

missing=()
available curl || missing+=(curl)
available python3 || missing+=(python3)
if [[ ${#missing[@]} == 0 ]]; then
  log "Public-IP detection prerequisites are available (curl, python3); no packages installed."
  exit 0
fi

install_as_root() {
  if [[ "$EUID" == 0 ]]; then "$@"
  elif command -v sudo >/dev/null 2>&1; then sudo "$@"
  else die "Installing missing public-IP detection tools requires root or sudo: $*"
  fi
}

case "$(uname -s)" in
  Linux)
    [[ -r /etc/os-release ]] || die "Cannot identify Linux distribution (/etc/os-release missing); install missing tools manually."
    distro="$(awk -F= '$1=="ID" { value=substr($0,index($0,"=")+1); gsub(/^"|"$/, "", value); print value; exit }' /etc/os-release)"
    id_like="$(awk -F= '$1=="ID_LIKE" { value=substr($0,index($0,"=")+1); gsub(/^"|"$/, "", value); print value; exit }' /etc/os-release)"
    case " $distro $id_like " in
      *ubuntu*|*debian*)
        command -v apt-get >/dev/null 2>&1 || die "Missing curl/python3; this Debian/Ubuntu host has no apt-get. Install the missing tools manually."
        install_as_root apt-get update || die "apt-get update failed while preparing curl/python3. No Docker services were changed."
        install_as_root env DEBIAN_FRONTEND=noninteractive apt-get install -y "${missing[@]}" || die "apt-get could not install ${missing[*]}. No Docker services were changed."
        ;;
      *)
        command -v dnf >/dev/null 2>&1 || die "Missing ${missing[*]} on unsupported Linux distribution '$distro'. Automatic installation supports Ubuntu/Debian (apt-get) or Linux hosts with dnf."
        install_as_root dnf install -y "${missing[@]}" || die "dnf could not install ${missing[*]}. No Docker services were changed."
        ;;
    esac
    ;;
  Darwin)
    command -v brew >/dev/null 2>&1 || die "Missing ${missing[*]}. Homebrew is required to install these tools on macOS; install it from https://brew.sh, then rerun docker_install.sh."
    packages=()
    for name in "${missing[@]}"; do
      case "$name" in curl) packages+=(curl) ;; python3) packages+=(python) ;; esac
    done
    brew install "${packages[@]}" || die "Homebrew could not install ${packages[*]}. No Docker services were changed."
    ;;
  *) die "Missing ${missing[*]} on unsupported OS '$(uname -s)'. Install working curl and python3 manually, then rerun docker_install.sh." ;;
esac

hash -r
for name in curl python3; do
  available "$name" || die "The package installation completed, but '$name --version' is still unavailable. Install a working $name and rerun the deployment."
done
log "Public-IP detection prerequisites are ready."
