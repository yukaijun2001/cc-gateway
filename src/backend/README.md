# Local backend service

`backend/` is the persistence/domain layer for the L3 reconstruction. It is
deliberately independent from the static HTTP adapter in `server.mjs`, so a
route handler can be added without changing the captured browser bundle.

## Data and safety

- The HTTP service stores state in `src/.data/state.json` by default (the
  `DATA_FILE` environment variable overrides it). The framework-neutral
  `createBackend()` factory uses the same JSON store when `REBUILD_DATA_FILE`
  is supplied, otherwise it defaults to `src/data/backend.json` for isolated
  library use. Both paths use the same `JsonStore` implementation.
- `JsonStore` is the persistence module seam. Its small interface hides schema
  version checks/migrations, atomic replacement, a rolling `.bak` recovery
  file, `0600` file permissions, and a sibling lock file shared by every store
  instance and Node process using the same data path.
- Transactions reload state while holding the lock, so concurrent writers do
  not overwrite each other's committed changes. Stale locks are reclaimed only
  when their recorded owner process is gone; active locks time out explicitly.
- Startup restores a malformed primary from the last valid backup, rewrites
  legacy unversioned state at the current schema version, and rejects state
  written by a newer unsupported schema instead of silently downgrading it.
- Passwords are scrypt hashes; sessions and client keys are stored only as
  SHA-256 hashes. Raw credentials are returned only at creation/login time.
- OAuth/proxy methods store metadata and explicit `offline` results. They do
  not perform upstream requests, probe remote proxies, or persist raw OAuth
  secrets.
- `auditLogs` records the actor, action, resource and changed field names;
  secret-like keys are stripped before persistence.

## Integration

```js
import { createBackend, createBackendRouter, requestToken } from "./backend/index.mjs";

const backend = await createBackend();
const user = await backend.resolveSession(requestToken(req), { touch: true });
const route = createBackendRouter(backend);
const result = await route({ method: req.method, pathname: req.url, body, user, token: requestToken(req) });
```

`router.mjs` maps the common `/api` authentication, client, usage, billing,
subscription, admin-group/user/plan/vendor, OAuth-account, proxy and audit
transitions to the service. The service exposes domain methods for
authentication, sessions, users,
clients, groups, plans/subscriptions, logs/usage, vendors, OAuth-account pool
metadata, outbound-proxy metadata, and audit/health. A route adapter should map
`BackendError.status` and `.code`; the router converts those errors rather than
inventing success responses for unsupported remote actions.

## Admin route surface

The wider admin surface (OAuth accounts, outbound proxies, vendors, groups,
identity, alerts, logging/metrics/audit, model pricing, CC disguise templates)
is implemented directly in `extended-api.mjs` against the same persistent store
as `router.mjs`. Both adapters are mounted from `server.mjs`, so there is no
separate in-memory route-shape layer: every admin transition reads and writes
`.data/state.json` through `store.mjs`.

Unavailable upstream behavior is explicit rather than fabricated: OAuth
exchange, token refresh, proxy probes, Kafka tests, license online/refresh,
notification delivery, and Kibana sessions return `ok:false` with
`status:"not_configured"` until a real adapter confirms the operation. Secret
input fields are scrubbed before a response is returned.

Kafka log export stores its desired configuration in
`settings.monitoring_kafka_config`. Broker addresses, TLS, SASL mechanism and
username are persisted as configuration; the SASL password is stored only as
`password_enc` and is decrypted in memory for the duration of a publish. When
`rest_url` is set, the service uses the Kafka REST Proxy adapter and honors
`KAFKA_REST_AUTH_MODE` (`none`, `basic`, or `bearer`) for REST authentication.
The default is `none`: broker SASL credentials are not silently reused as REST
credentials because those are separate protocol hops. Without `rest_url`,
the native KafkaJS producer uses the persisted brokers/TLS/SASL settings. A
configured but unreachable broker is reported as `configured_but_unreachable`;
the API never reports a test as successful without a real transport response.

Run `node tests/backend/store.test.mjs` for migration, backup/recovery, permissions,
lock timeout/stale-lock recovery, multi-instance, and multi-process concurrency
checks.

## Claude data-plane gateway

`claude-gateway.mjs` is the single-provider data-plane seam. The HTTP server
mounts it at `POST /v1/messages` (and `/api/v1/messages`) plus
`POST /v1/messages/count_tokens`. It authenticates a client key, leases an
active Anthropic account transactionally, decrypts `access_token_enc` only in
memory, proxies Claude Messages JSON or SSE, refreshes near-expiry OAuth
tokens, retries transient 401/429/5xx responses with account failover, and
records token/cache/request/concurrency telemetry. Account leases are stored
with an expiry so crashed processes recover capacity. No OpenAI or other
provider branch exists.

Relevant settings are `ANTHROPIC_MESSAGES_URL`, `ANTHROPIC_VERSION`,
`CLAUDE_OAUTH_BETA`, `CLAUDE_UPSTREAM_TIMEOUT_MS`,
`CLAUDE_UPSTREAM_RETRIES`, `CLAUDE_ACCOUNT_MAX_CONCURRENCY`, and
`CLAUDE_MAX_BODY_BYTES`.

An OAuth account with `outbound_proxy_mode=manual` is now routed through its
active `outbound_proxy_id` for the Messages request and any token refresh in
that request. Missing, disabled, deleted, or malformed manual bindings fail
closed with `account_proxy_unavailable`; they do not silently escape through a
direct connection. Direct/auto accounts without a selected proxy use the
transport's normal route, including Docker's `HTTPS_PROXY`/`ALL_PROXY` when
configured. In the default curl transport, per-account proxy URL credentials
are kept out of argv and written only to a mode-0600 curl config in a private
temporary directory, then removed when curl exits. The upstream OAuth token
continues to be supplied in the HTTPS request header; it is never put in the
container environment or proxy config. HTTP(S) and SOCKS proxy schemes are
accepted by the existing proxy model.

## Production adapters (PostgreSQL and Redis)

`backend/adapters.mjs` provides drop-in adapters behind the same small `JsonStore`
repository seam:

- `PostgresStore` stores the migrated state document in a single JSONB row and
  uses `SELECT ... FOR UPDATE` transactions, so concurrent app replicas cannot
  lose updates. Enable it with `PERSISTENCE_BACKEND=postgres` and
  `DATABASE_URL=postgres://...` (the `pg` runtime package is included in the
  project dependencies).
- `RedisCache` is an optional key/value cache seam. Set `REDIS_URL` to enable it;
  without that variable `createConfiguredCache()` returns `NullCache`, keeping
  local tests deterministic. Redis is not used as the source of truth.

`createConfiguredStore({dataFile, seed, env})` selects Postgres when explicitly
configured (or when `DATABASE_URL` is present), otherwise it uses `JsonStore`.
The HTTP server and `createBackend()` factory both use this selector, so no route
code changes are needed when switching adapters.
