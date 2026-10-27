# Node service operations

This runbook covers running the reconstructed console as a host-managed Node
process. Production process supervision, TLS termination, and external service
provisioning are responsibilities of the host environment.

## Runtime contract

- **Runtime:** Node.js 20 or newer.
- **Listener:** `HOST` defaults to `127.0.0.1`; `PORT` defaults to `3000`. Keep
  the listener private when an external reverse proxy terminates TLS.
- **State:** `DATA_FILE` defaults to `.data/state.json`. `JsonStore` writes an
  atomic primary, keeps `state.json.bak`, serializes writers with a lock file,
  and enforces mode `0600`. Persist the data directory across process restarts.
- **Authentication:** Local `start.sh` enables the five test identities listed
  in `DEVELOPMENT-ACCOUNTS.md` and the target's existing password-login form.
  `ENABLE_DEVELOPMENT_ACCOUNTS=false` disables this initialization. Direct
  production startup requires explicit credentials and does not seed these
  accounts without a separate production opt-in.
- **Persistence:** JSON is the default. `PERSISTENCE_BACKEND=postgres` selects
  the transactional PostgreSQL adapter when `DATABASE_URL` is configured.
  Redis is an optional cache; it is not the source of truth.
- **Claude Code 2.1.280 seed:** A fresh state automatically installs the exact
  `cc-2.1.280-405` disguise template from
  `src/fixtures/cc-2.1.280-template-11tools.json` (11 tools and 2 system
  blocks) together with its matching `claude-code 2.1.280 · darwin-arm64` TLS
  profile from `src/fixtures/claude-code-2.1.280-tls-fingerprint.yaml`. Both
  become defaults when no default exists. Snapshot/upgrade startup adds either
  missing record without replacing an existing default selection or editing
  an existing full record; metadata-only legacy template rows are enriched
  from the bundled Claude Code 2.1.280 fixture. The TLS profile remains
  removable through the console, matching the current UI behavior.
- **CC account binding:** The original native form omits `cc_template_id` when
  the deployment default is selected. Local creation resolves and saves that
  concrete template ID inside the account transaction. Changing the default
  leaves existing bindings intact; deleting a template clears its bindings.
  `ClaudeGateway.prepareRequest()` now loads that binding and applies the local
  CC transformation pipeline: template tools/system blocks, request option
  rewrites, cache limits, tool-name compatibility mapping, outbound identity
  headers, and JSON/SSE response restoration. A canonical CC account without a
  usable binding fails closed with `503 cc_template_required`. The supplied
  template is a user-provided sample; Anthropic's private attestation token,
  TLS fingerprint behavior, and any target-only rewrite rules remain unproven.
- **Client IP allowlist:** Gateway authentication is followed by source-IP
  classification from the socket address, or from the first
  `X-Forwarded-For` value only when `TRUST_PROXY=true`. Modes are `off`,
  `monitor`, and `enforce`; `enforce` returns `403 permission_error` with
  `block_reason=ip_not_allowed`, while `monitor` serves the request and records
  a would-block event. IPv4, IPv6, and CIDR rules are supported. Logs retain the
  normalized `client_ip`; `GET /api/clients/:id/ips?days=N` aggregates the
  rolling window into `request_count`, `blocked_count`,
  `would_block_count`, `last_seen_at`, and `in_allowlist`.
- **Usage settlement:** Successful Messages requests select an enabled
  `modelPricing` row by exact or wildcard model pattern and latest effective
  date, then calculate fixed MTok pricing or the visible `v1:` billing
  expression. The selected group's `cost_multiplier` is applied to
  `spend_usd`. Missing pricing and evaluation errors leave the request served
  but append a `billingFailures` row shaped for
  `GET /api/admin/invoices/billing-evaluation-failures` (`trace_id`,
  `usage_snapshot.model`, `prebill_usd`, `error`). The target's private
  evaluator and precharge/settlement transaction semantics are not recovered.
- **Upstream integrations:** OAuth exchange, Kafka, licensing and notification
  delivery require their configured adapters. Proxy connectivity performs a
  real request to `PROXY_TEST_URL` (default Cloudflare trace) with a 5s timeout
  (`PROXY_TEST_TIMEOUT_MS`). Test tasks persist and resume at service startup.
  The target's private upload-quality endpoints remain unknown; nonempty
  quality tasks fail explicitly and successful imports currently verify only
  connectivity. See the all-console report for this implementation gap.

## Start and verify

For the local project, run the launchers from
`/Users/yukaijun/claude-gateway/project`:

```sh
./start.sh
./stop.sh
```

To run npm directly, use
`/Users/yukaijun/claude-gateway/project/src`:

```sh
npm ci
npm run build
npm start
```

The default server listens on `http://127.0.0.1:3000`. `/` serves the SPA;
the target client chooses the login or role-specific route. Background
process logs and PID are in `src/.data/server.log` and `src/.data/server.pid`.
`start.sh` uses a detached Node process session so the service survives the
terminal/launcher command ending; `stop.sh` still checks the PID's command
before signalling it.
Check liveness and persisted-state readiness with:

```sh
curl -fsS http://127.0.0.1:3000/healthz
curl -fsS http://127.0.0.1:3000/readyz
```

Before a release, run the repository checks:

```sh
npm run verify:fresh
npm run verify:source
npm run verify:backend
npm run verify:console
npm run verify:production
npm run verify:api
```

## Host configuration

Use a service manager to set environment values, restart the process on failure,
and direct stdout/stderr to the host's structured log collector. A production
process should set explicit credentials, `DATA_FILE`, `CORS_ORIGINS`,
`TRUST_PROXY=true` only when behind a trusted proxy, and `COOKIE_SECURE=true`
when browser traffic uses HTTPS. The proxy must overwrite forwarded headers,
allow bodies no larger than `MAX_REQUEST_BODY_BYTES`, and use a read timeout no
longer than `REQUEST_TIMEOUT_MS`.

Keep secrets out of source control and logs. `backend/secrets.mjs` supports
environment values, `*_FILE` paths, a mounted secret directory, and optional
Vault KV v2 hydration. Store the OAuth token-encryption key with the same secret
provider as the OAuth credentials.

## State backup and restore

For the JSON backend, stop the process or otherwise quiesce writes before
copying the primary and rolling backup:

```sh
cp /var/lib/claude-console/state.json /var/backups/state.json
cp /var/lib/claude-console/state.json.bak /var/backups/state.json.bak
```

Store backups encrypted and outside the service host. Validate a backup on an
isolated path before relying on it. Restore only while the process is stopped;
preserve the current files before replacing them. If PostgreSQL is selected,
use the database service's backup and restore tools. Redis is only a cache and
does not replace the persistent store.

## Monitoring and incident handling

- Probe `/healthz` for process liveness and `/readyz` for state-store readiness.
- Enable `HTTP_ACCESS_LOG=true` to emit structured request records with request
  IDs. Do not collect request bodies, passwords, cookies, authorization headers,
  or session tokens.
- Alert on sustained 5xx responses, repeated 401/403 responses, readiness
  failures, store lock timeouts, failed backups, and disk or memory exhaustion.
- During an incident, preserve request IDs and timestamps, stop writes before a
  restore, rotate potentially exposed credentials, and verify health and an
  authenticated read after recovery.

The admin monitoring pages expose application metrics and alert state from the
captured client contract; they are not a replacement for host-level metrics,
durable log shipping, or an external alert manager.

## Monitoring menu acceptance boundary

The twelve monitoring/system pages use persisted local state and real adapters
as follows: request, moderation, audit, key-usage, metrics, and account
lifecycle read the `logs`, `moderationLogs`, `auditLogs`, `clients`, and
`oauthAccounts` collections; alert rules/channels/deliveries are stored in the
`monitoring_alert_*` settings collections; proxy configuration uses the real
HTTP/SOCKS probe and test-run worker; system settings and gateway workers are
stored in `settings`; host monitoring samples the running host with Node
`os`/`/proc`/`netstat` facilities. Kafka uses the REST/native transport described
in `src/backend/README.md`. The system-log/Kibana page deliberately renders its
captured error state until a real Kibana session adapter is configured. Empty
windows and unavailable host/container metrics are returned as explicit empty
or unavailable states, never generated demo rows.
