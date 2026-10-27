#!/bin/sh
# Runs inside the official PostgreSQL container. Never print the secret or put
# it in argv/SQL; psql \password sends a SCRAM verifier, not the raw password.
set -eu
export LC_ALL=C PGCONNECT_TIMEOUT=3
mode="${1:---check}"
case "$mode" in --check|--ensure) ;; *) printf '%s\n' 'Expected --check or --ensure.' >&2; exit 1 ;; esac

fail() { printf 'PostgreSQL: %s\n' "$1" >&2; exit 1; }
user="${POSTGRES_USER:-claude_gateway}"
database="${POSTGRES_DB:-claude_gateway}"
# Avoid libpq treating a database name as a connection string. These are the
# normal identifier characters supported by this deployment's configuration.
case "$user" in ''|*[!A-Za-z0-9_.-]*) fail 'POSTGRES_USER must use letters, numbers, underscores, dots or hyphens; no database changes were made.' ;; esac
case "$database" in ''|*[!A-Za-z0-9_.-]*) fail 'POSTGRES_DB must use letters, numbers, underscores, dots or hyphens; no database changes were made.' ;; esac
secret_file="${POSTGRES_PASSWORD_FILE:-/run/secrets/postgres_password}"
[ -r "$secret_file" ] || fail 'Password secret is not readable.'
password="$(cat "$secret_file")"
case "$password" in
  ''|*[![:print:]]*|[[:space:]]*|*[[:space:]])
    fail 'Password secret must be non-empty, single-line, and have no surrounding whitespace. Its contents were preserved.' ;;
esac

# initdb may trust 127.0.0.1 even when other hosts require SCRAM. Probe a real
# container-network IP so this check exercises the same auth rule as Gateway.
addresses="$(hostname -i)"
tcp_check() {
  local address result last='' rc
  for address in $addresses; do
    case "$address" in 127.*|::1) continue ;; esac
    result="$(PGPASSWORD="$password" psql -Xw -h "$address" -p 5432 -U "$user" -d "$database" \
      -v ON_ERROR_STOP=1 -Atqc 'SELECT 1' 2>&1)" || rc=$?
    rc=${rc:-0}
    if [ "$rc" -eq 0 ] && [ "$result" = 1 ]; then
      printf '%s' "$result"
      return 0
    fi
    # Once a real server has rejected this credential, do not let an
    # unreachable secondary IPv6 address hide the password-mismatch signal.
    case "$result" in *'password authentication failed'*) printf '%s' "$result"; return 1 ;; esac
    last="$result"
    unset rc
  done
  [ -n "$last" ] && printf '%s' "$last"
  return 1
}

if result="$(tcp_check)"; then
  [ "$result" = 1 ] || fail 'Authenticated query returned an unexpected result.'
  [ "$mode" != --ensure ] || printf '%s\n' 'PostgreSQL credentials verified over the container network; existing data and secret preserved.'
  exit 0
fi
if [ "$mode" = --check ]; then
  fail 'Authenticated TCP query failed; rerun docker_install.sh to check credentials and dependencies.'
fi
case "$result" in
  *'password authentication failed'*) ;;
  *) fail 'TCP connection/database query failed for a reason other than a password mismatch. Check POSTGRES_USER, POSTGRES_DB and server readiness; no password or data was changed.' ;;
esac

# Only an existing local administrator can repair this mismatch. Do not relax
# pg_hba.conf, enable trust, create roles/databases, or reinitialize the volume.
if ! local_admin="$(psql -Xw -h /var/run/postgresql -p 5432 -U "$user" -d "$database" \
  -v ON_ERROR_STOP=1 -Atqc 'SELECT rolsuper AND rolcanlogin AND NOT pg_is_in_recovery() FROM pg_roles WHERE rolname = current_user' 2>/dev/null)" || [ "$local_admin" != t ]; then
  fail 'Password mismatch detected, but the configured role/database cannot be accessed as an existing local administrator. Restore the original configuration or ask the database administrator to synchronize the role password. Volume and secret were preserved.'
fi
printf '%s\n' 'PostgreSQL password mismatch detected in the existing volume; synchronizing the existing role to the mounted secret (no data reset).'
if ! printf '%s\n%s\n' "$password" "$password" | \
  PGOPTIONS='-c password_encryption=scram-sha-256' psql -Xw -h /var/run/postgresql -p 5432 -U "$user" -d "$database" \
    -v ON_ERROR_STOP=1 -c '\password' >/dev/null 2>&1; then
  fail 'Role password synchronization failed. No data or secret was removed; contact the database administrator.'
fi
if ! result="$(tcp_check)" || [ "$result" != 1 ]; then
  fail 'Password synchronization did not pass the authenticated TCP query. Data and secret were retained; deployment was stopped.'
fi
printf '%s\n' 'PostgreSQL password synchronized and authenticated TCP query passed; existing data and secret preserved.'
