# Claude console rebuild

This directory is the L3 readable-source delivery for the captured console at
`http://47.252.8.139:38080/`. `public/` contains the generated local asset
copy. The active JavaScript is built byte-for-byte from the 618 readable
declaration slices in `source/parts`, while the original minified bytes remain
preserved as the 60-piece archive under `readable/`. CSS remains byte-identical
to the mirror. Google Fonts are served from the captured local files, so the default
server makes no browser requests to the public internet.

## Run

```sh
npm run build
npm start
# browse http://127.0.0.1:3000/ (redirects to /login)
```

The server binds to `127.0.0.1` by default. Use `--host`, `--port`, or `PORT`
to change it. Non-asset routes use the SPA fallback. `/v1/messages` and
`/v1/messages/count_tokens` are the Claude data-plane gateway (with `/api/v1`
aliases); admin APIs manage the encrypted Claude account pool. Request bodies,
passwords, cookies,
authorization headers, and tokens are never logged. `/healthz` is the process
liveness check and `/readyz` verifies that persisted state can be read.

## Offline login

Credentials are opt-in environment configuration, not source code. To test the
administrator entry with the bundled local fixture, use the `wt000`/`00000000`
test account (local development only; never use these values in production):

```sh
OFFLINE_ADMIN_IDENTIFIER=wt000 \
OFFLINE_ADMIN_PASSWORD=00000000 \
OFFLINE_ADMIN_ROLE=admin \
npm start
```

The default offline role from the captured login is `vendor` with
`vendor_role=standard`, `can_view_pool_accounts=false`, and no permissions when
running `npm start` directly. The project-level `./start.sh` targets the
captured supplier-admin account: it defaults to `role=vendor` and
`vendor_role=admin`, and derives the visible username from the identifier's
local part unless `OFFLINE_ADMIN_USERNAME` is set. Explicit role environment
values override those defaults. Set `OFFLINE_ADMIN_ROLE=admin` to research the
distinct top-level administrator route gate. A normal user fixture can be
enabled with `OFFLINE_USER_IDENTIFIER`,
`OFFLINE_USER_PASSWORD`, and the corresponding optional `OFFLINE_USER_ROLE`.
Sessions use cryptographically random tokens, persist only a SHA-256 token hash,
expire according to `SESSION_TTL_MS`, survive a process restart, and are revoked
on logout or refresh.

## Production configuration

At minimum set explicit credentials, role, persistent data path, public origin,
and secure-cookie behavior. Run the Node process under the host's process
manager, terminate TLS at a trusted edge, and keep the Node listener private.

```sh
NODE_ENV=production \
HOST=127.0.0.1 PORT=3000 \
DATA_FILE=/var/lib/claude-console/state.json \
OFFLINE_ADMIN_IDENTIFIER=wt000 \
OFFLINE_ADMIN_PASSWORD='<secret-manager-value>' \
OFFLINE_ADMIN_ROLE=admin \
CORS_ORIGINS=https://console.example.com \
COOKIE_SECURE=true \
TRUST_PROXY=true \
npm start
```

Relevant controls: `SESSION_TTL_MS`, `MAX_REQUEST_BODY_BYTES`,
`REQUEST_TIMEOUT_MS`, `HEADERS_TIMEOUT_MS`, `KEEP_ALIVE_TIMEOUT_MS`,
`LOGIN_RATE_WINDOW_MS`, `LOGIN_RATE_MAX_FAILURES`, `LOGIN_LOCK_MS`, and
`HTTP_ACCESS_LOG`. Access logs are structured JSON and carry `x-request-id`.
Unknown API routes and resource actions return explicit 404/405 errors rather
than synthetic success.

`JsonStore` writes atomically, maintains `state.json.bak`, migrates older schema
versions, recovers a corrupt primary from the backup, serializes writers with a
lock file, and enforces mode `0600`. `JsonStore` is the default local backend;
the transactional `PostgresStore` (`PERSISTENCE_BACKEND=postgres`) and Redis
cache are optional adapters for externally managed services. Back up PostgreSQL
with database tooling and keep JSON backups for local/fallback environments.

Before release:

```sh
npm run verify:backend
npm run verify:production
node tests/http/api-contract-test.mjs
node build.mjs --check
node verify-source.mjs
```

For process management, reverse-proxy requirements, backup/restore, secret
rotation, and monitoring, see `../docs/OPERATIONS.md`. `.env.example` lists the
supported environment settings. OAuth Token import, license, Kafka, and
secret-provider adapters return explicit `not_configured` results until their
required credentials are supplied. Billing, plans, subscriptions, and the
pricing-expression preview are enabled locally. Paid checkout returns an
explicit `payment_not_configured` response until a payment gateway is supplied.

## Backend domain layer

The HTTP shell in `server.mjs` remains the browser-facing offline adapter. The
functional persistence layer is under `backend/`: `service.mjs` and
`store.mjs` provide a JSON-backed local backend, `router.mjs` maps its common
API routes, and `extended-api.mjs` covers the wider admin surface from the
shipped bundle (OAuth accounts, proxies, vendors, settings, alerts, groups,
users, logs, account usage, CC disguise templates, and monitoring) against the
same persistent store. OAuth Token import stores
credentials encrypted at rest; the Claude gateway forwards messages to the
configured Anthropic endpoint and records token/cache/concurrency telemetry.
Billing and subscription routes are active; only external payment settlement
depends on a configured gateway. See `backend/README.md` for integration and
run the focused checks from `src/` with:

```sh
node tests/backend/self-test.mjs
node tests/backend/router.test.mjs
node tests/backend/all-console-acl-audit.test.mjs
```

The complete test layout and matching npm scripts are listed in `tests/README.md`.

This backend is a local functional substitute based on captured client
contracts, not the original service's private source or database.

## TLS Sidecar

`GET /api/admin/system/components` reports a `tls_sidecar` component. The
address comes only from the environment (`TLS_SIDECAR_PROBE_URL`, falling back
to `TLS_SIDECAR_URL`); with no value the card renders "未配置 TLS Sidecar
探测地址".

`sidecar/tls-sidecar.mjs` is the local probe endpoint. It listens on
`127.0.0.1:39090` and exposes:

| Path | Purpose |
| --- | --- |
| `GET /healthz` (also `/health`, `/`) | liveness payload: service, version, pid, uptime, active profile id, JA3, JA4, ALPN |
| `GET /fingerprint` | the default TLS profile from the configured store (native JSON or Compose PostgreSQL) |

The probe target is the active `claude-code 2.1.280 · darwin-arm64` profile
(`ja3 1523504b38f0fae0d881d4b6554aac1b`). The sidecar reports configured state,
not evidence of the handshake actually emitted. Compose defaults to
`CLAUDE_UPSTREAM_TRANSPORT=utls` to apply the account's CC template TLS profile
(or the default profile) through the compiled Go helper. Explicit `curl`
selection uses ordinary curl TLS and does not apply a stored custom ClientHello.
Native development without an explicit transport setting still defaults to `curl`;
OAuth refresh uses the separate `OAUTH_HTTP_TRANSPORT=curl` setting by default.
Container images include `/usr/local/bin/gateway-utls`; native development must build the
helper and set `UTLS_TRANSPORT_BIN` to its absolute path. See
`../docker/TLS-TRANSPORT.md` for supported fields, proxy protocols and measured
fingerprint boundaries. Neither transport mode guarantees upstream acceptance.

`../start.sh` launches the sidecar before the server, exports
`TLS_SIDECAR_PROBE_URL`, writes `.data/sidecar.pid`/`.data/sidecar.log`, and
`../stop.sh` stops it. Overrides: `TLS_SIDECAR_HOST`, `TLS_SIDECAR_PORT`,
`TLS_SIDECAR_PROBE_URL`, `TLS_SIDECAR_STATE_FILE`. Run it standalone with
`npm run start:sidecar`.

## Account-isolated runtime and SMTP

With the runtime controller configured, accounts using `inference_backend=docker`
are forwarded to one isolated HTTP inference worker per account. Native accounts
continue through the local adapter. Start/status/restart/stop/delete/log operations
are implemented, with internal authentication, project-scoped worker ownership,
resource constraints, read-only roots and a private `/tmp` tmpfs. These are not
Claude Code CLI sessions: interactive PTY/REPL is explicitly unsupported. The
system `workers` setting does not start arbitrary numbers of Gateway processes.

Switching Docker accounts to Native, archiving or deleting removes their worker;
disabling stops it. Active request leases reject destructive operations, and
controller failures do not commit a successful state transition. Those boundaries
have automated coverage; real cloud multi-instance concurrency remains unverified.
See [container deployment](../docker/README.md) and [validation](../docker/VALIDATION.md)
for real local daemon evidence versus production prerequisites.

SMTP settings use the dedicated `/api/admin/settings/smtp` API and encrypted
persistence. Passwords are not returned, and leading/trailing spaces are preserved.
Blank form inputs preserve an existing password; explicit removal requires clearing
the username too. Changing destinations requires re-entering credentials. Unreadable
encrypted credentials cannot be silently overwritten by an ordinary edit.

Implicit TLS and mandatory STARTTLS enforce certificate validation in production.
Email alert delivery/retry and verification-code dispatch use the same transport;
unconfigured or failed delivery cannot masquerade as success. Local tests include
actual TLS/STARTTLS connections, certificate/authentication rejection and refusal to
send credentials when mandatory STARTTLS is unavailable. `accepted_by_smtp` does
not imply inbox placement. Production SMTP/Webhook credentials and a valid Claude
account are still required for end-to-end acceptance; the last real OAuth refresh
returned HTTP 403, so real inference has not been marked successful. Production
egress-proxy work is excluded from this iteration.

From this directory (SMTP TLS fixtures require `openssl`):

```sh
npm run verify:runtime
npm run verify:smtp
npm run verify:tls
npm run verify:oauth-transport
```

## Source verification

The original captured bundle stays byte-identical. The served application is
`public/assets/app-local.js`, built from those same parts with overrides explicitly
registered in `source/local-overrides/manifest.json`. These include the user-requested
`source/local-overrides/319-Mte.js` change making the TLS YAML textarea an editable, persistent
configuration: edit loads `config_yaml`, save parses the current text, and the
same admin TLS endpoint validates and stores both the exact text and its TLS
fields. The user's nested capture and the original inline-array format are
accepted. Invalid YAML stays in the editor and cannot overwrite saved data.
The manifest also records SMTP settings/email alert handling, malformed settings,
runtime metric labels and Kibana session handling. There is no scroll or focus adapter. See `../docs/tls-yaml-editor.md` for the
source coordinates, deviation record, and verification commands.

```sh
npm run verify:source
```

The check verifies the built active JS exactly equals reassembled readable
source (the current SHA-256 is printed by the check), the original 60-piece archive equals the
minified capture (SHA-256 `679916b6…`), CSS and non-localized assets match
`../mirror` when adjacent, and fonts have no external references. It also
works when `src/` is copied to a standalone directory. The mirror is never
modified.
