#!/usr/bin/env bash
# Source after common.sh/select_compose. This is a non-fatal host prerequisite;
# it must never tune the CLI machine when Docker runs on another host or VM.

_gateway_host_warning() { printf 'WARNING: %s\n' "$*" >&2; }

_gateway_in_container() {
  [[ -e /.dockerenv || -e /run/.containerenv || -n "${container:-}" ]] && return 0
  if [[ -r /proc/1/cgroup ]] && grep -Eqs '(docker|kubepods|containerd|lxc)' /proc/1/cgroup; then return 0; fi
  if command -v systemd-detect-virt >/dev/null 2>&1 && systemd-detect-virt --container --quiet 2>/dev/null; then return 0; fi
  return 1
}

_gateway_kernel_as_root() {
  if [[ $EUID == 0 ]]; then "$@"
  elif command -v sudo >/dev/null 2>&1 && sudo -n true >/dev/null 2>&1; then sudo -n "$@"
  else return 126
  fi
}

prepare_host_kernel() {
  local endpoint context info daemon_os daemon_kernel daemon_distribution daemon_name
  local local_name local_fqdn sysctl_bin current result
  if [[ "$(uname -s)" != Linux ]]; then
    _gateway_host_warning 'Redis needs vm.overcommit_memory=1 inside the Docker Linux host/VM. This operating system was not modified; configure the Docker VM or cloud Linux server directly.'
    return 0
  fi
  if _gateway_in_container; then
    _gateway_host_warning 'Installer is running inside a container. Redis host-kernel tuning was skipped; run sudo sysctl -w vm.overcommit_memory=1 and persist it on the actual Docker host.'
    return 0
  fi
  if [[ ${#DOCKER_COMMAND[@]} == 0 ]]; then
    _gateway_host_warning 'Docker command is not selected; call select_compose before prepare_host_kernel. Host kernel was not modified.'
    return 0
  fi

  # DOCKER_CONTEXT has precedence over DOCKER_HOST in the Docker CLI. Refuse
  # TCP/SSH endpoints even when they happen to point back at this machine.
  if [[ -n "${DOCKER_CONTEXT:-}" ]]; then
    context="$DOCKER_CONTEXT"
    endpoint="$("${DOCKER_COMMAND[@]}" context inspect "$context" --format '{{.Endpoints.docker.Host}}' 2>/dev/null)" || endpoint=""
  elif [[ -n "${DOCKER_HOST:-}" ]]; then
    endpoint="$DOCKER_HOST"
  else
    endpoint="$("${DOCKER_COMMAND[@]}" context inspect --format '{{.Endpoints.docker.Host}}' 2>/dev/null)" || endpoint=""
  fi
  case "$endpoint" in
    unix:///var/run/docker.sock|unix:///run/docker.sock|unix:///run/user/[0-9]*/docker.sock) ;;
    *)
      _gateway_host_warning 'Docker uses a remote, VM, or unverified endpoint. Local sysctl settings were preserved; set vm.overcommit_memory=1 on the actual Linux Docker host.'
      return 0 ;;
  esac

  # A local Unix socket can itself forward to a VM/remote daemon. Check kernel
  # and host identity as well; Docker Desktop/Colima must not tune this host.
  info="$("${DOCKER_COMMAND[@]}" info --format '{{.OSType}}|{{.KernelVersion}}|{{.OperatingSystem}}|{{.Name}}' 2>/dev/null)" || info=""
  IFS='|' read -r daemon_os daemon_kernel daemon_distribution daemon_name <<< "$info"
  local_name="$(hostname 2>/dev/null)" || local_name=""
  local_fqdn="$(hostname -f 2>/dev/null)" || local_fqdn=""
  if [[ "$daemon_os" != linux || "$daemon_kernel" != "$(uname -r)" || -z "$daemon_name" ]] ||
     [[ "$daemon_name" != "$local_name" && "$daemon_name" != "$local_fqdn" ]] ||
     [[ "$daemon_distribution" == *[Dd]esktop* || "$daemon_distribution" == *[Cc]olima* ]]; then
    _gateway_host_warning 'Could not confirm that the Linux Docker daemon shares this host kernel. Host kernel was not modified; configure vm.overcommit_memory=1 on the daemon host/VM.'
    return 0
  fi
  sysctl_bin="$(command -v sysctl 2>/dev/null)" || sysctl_bin=""
  [[ -n "$sysctl_bin" ]] || { _gateway_host_warning 'sysctl is unavailable. Install the Linux procps package and configure vm.overcommit_memory=1 on the Docker host.'; return 0; }
  current="$("$sysctl_bin" -n vm.overcommit_memory 2>/dev/null)" || current="unknown"

  # Even when the runtime value is already 1, create/verify a persistent file.
  # The privileged section accepts no user content and never runs sysctl
  # --system (which would apply unrelated settings). Existing foreign files
  # and symlinks are preserved. A hard link gives atomic no-clobber creation.
  if result="$(_gateway_kernel_as_root sh -s -- /etc/sysctl.d/99-claude-gateway-redis.conf "$sysctl_bin" <<'HOST_KERNEL'
set -eu
config="$1"
sysctl_bin="$2"
directory="${config%/*}"
if [ -L "$directory" ] || [ -L "$config" ]; then
  printf '%s\n' 'Refusing a symlink at the managed sysctl configuration path.' >&2
  exit 1
fi
mkdir -p "$directory"
temporary="$(mktemp "$directory/.claude-gateway-redis.XXXXXX")"
trap 'rm -f "$temporary"' EXIT HUP INT TERM
printf '%s\n' '# Managed by Claude Gateway: Redis background-save prerequisite.' 'vm.overcommit_memory = 1' > "$temporary"
chmod 644 "$temporary"
if [ -e "$config" ]; then
  if [ ! -f "$config" ] || ! cmp -s "$temporary" "$config"; then
    printf '%s\n' 'The dedicated sysctl file already contains other configuration; it was not overwritten.' >&2
    exit 1
  fi
elif ! ln "$temporary" "$config"; then
  printf '%s\n' 'Could not create the dedicated sysctl file without overwriting an existing file.' >&2
  exit 1
fi
if [ "$("$sysctl_bin" -n vm.overcommit_memory)" != 1 ]; then
  "$sysctl_bin" -w vm.overcommit_memory=1 >/dev/null
fi
if [ "$("$sysctl_bin" -n vm.overcommit_memory)" != 1 ]; then
  printf '%s\n' 'vm.overcommit_memory did not become 1.' >&2
  exit 1
fi
printf '%s\n' 'ready'
HOST_KERNEL
  )"; then
    if [[ "$result" == ready ]]; then
      log 'Redis host prerequisite verified: vm.overcommit_memory=1; persistent configuration: /etc/sysctl.d/99-claude-gateway-redis.conf (other sysctl files preserved).'
    else
      _gateway_host_warning 'Host-kernel setup returned an unexpected result. Redis kernel readiness is not confirmed.'
    fi
  else
    _gateway_host_warning "Could not configure and verify Redis host overcommit (current value: $current). Root or non-interactive sudo is required; existing configuration was not overwritten. On the Docker host, run sudo sysctl -w vm.overcommit_memory=1 and persist vm.overcommit_memory = 1 in a dedicated /etc/sysctl.d/*.conf file."
  fi
  return 0
}
