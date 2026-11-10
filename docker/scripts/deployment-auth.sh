#!/usr/bin/env bash
# Sourced after common.sh. This file never persists a password, code or session.
DEPLOYMENT_ADMIN_ACCESS_TOKEN=""
DEPLOYMENT_ADMIN_ID=""
DEPLOYMENT_IDENTITY_JSON=""

deployment_can_prompt() { [[ -t 0 || -t 1 || -t 2 ]]; }

read_gateway_deployment_identity() {
  [[ -z "$DEPLOYMENT_ADMIN_ACCESS_TOKEN" ]] || return 0
  local admin_password totp challenge="" reply code message attempt entered_id
  DEPLOYMENT_ADMIN_ID="${ISSUER_BOOTSTRAP_ADMIN_ID:-$(env_value ISSUER_BOOTSTRAP_ADMIN_ID sys_wutong)}"
  admin_password="${ISSUER_BOOTSTRAP_ADMIN_PASSWORD:-$(env_value ISSUER_BOOTSTRAP_ADMIN_PASSWORD '')}"
  [[ -n "$admin_password" ]] || admin_password="$(cat "$SECRETS_DIR/bootstrap_admin_password")"
  totp="${ISSUER_BOOTSTRAP_ADMIN_TOTP:-}"
  for ((attempt=1; attempt<=5; attempt++)); do
    if reply="$(printf '%s\0%s\0%s\0%s\0%s\0' "$DEPLOYMENT_ADMIN_ID" "$admin_password" "$totp" "" "$challenge" |
      compose exec -T gateway node /app/server/dist/runtime/deployment-auth.js identity)"; then
      DEPLOYMENT_ADMIN_ACCESS_TOKEN="$(printf '%s' "$reply" | json_field_from_stdin accessToken)" || die "Gateway returned no deployment session."
      DEPLOYMENT_IDENTITY_JSON="$reply"
      unset admin_password totp challenge
      return 0
    fi
    code="$(printf '%s' "$reply" | json_field_from_stdin code 2>/dev/null || true)"
    message="$(printf '%s' "$reply" | json_field_from_stdin message 2>/dev/null || true)"
    [[ -n "$message" ]] || message="Gateway deployment authentication failed; check gateway readiness and logs."
    if ! deployment_can_prompt; then die "$message"; fi
    case "$code" in
      totp_required|totp_invalid|totp_challenge_expired)
        challenge="$(printf '%s' "$reply" | json_field_from_stdin challenge_token 2>/dev/null || true)"
        log "$message"
        IFS= read -r -s -p "Authenticator 6-digit code (hidden): " totp </dev/tty || die "Could not read Authenticator code."
        printf '\n' >/dev/tty
        [[ "$totp" =~ ^[0-9]{6}$ ]] || die "Authenticator code must contain exactly 6 digits."
        ;;
      credentials_missing|credentials_rejected)
        log "$message"
        IFS= read -r -p "Current platform administrator [$DEPLOYMENT_ADMIN_ID]: " entered_id </dev/tty || die "Could not read administrator identifier."
        [[ -z "$entered_id" ]] || DEPLOYMENT_ADMIN_ID="$entered_id"
        IFS= read -r -s -p "Current administrator password (hidden): " admin_password </dev/tty || die "Could not read administrator password."
        printf '\n' >/dev/tty
        challenge=""
        ;;
      *) die "$message" ;;
    esac
  done
  die "Gateway authentication was not completed after five attempts; rerun with the current administrator credentials and Authenticator code."
}

cleanup_deployment_auth() {
  if [[ -n "${DEPLOYMENT_ADMIN_ACCESS_TOKEN:-}" ]]; then
    printf '\0\0\0%s\0' "$DEPLOYMENT_ADMIN_ACCESS_TOKEN" |
      compose exec -T gateway node /app/server/dist/runtime/deployment-auth.js logout >/dev/null 2>&1 || true
  fi
  unset DEPLOYMENT_ADMIN_ACCESS_TOKEN DEPLOYMENT_IDENTITY_JSON
}
