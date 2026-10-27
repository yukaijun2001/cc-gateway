# Runtime API contracts and offline fixtures

The source is a Vite/React client with an API-backed service, not a fully
static site. The pinned client is `../mirror/_pretty/index-BWX3RG5e.js`;
line references below are 1-based. This document records a limited,
authorized `vendor` / `vendor_role=standard` observation on 2026-10-09. It is
not a claim that server implementation or other roles were recovered.

## Request wrapper and route protection

At 11440-11557 the `V(path)` wrapper adds `/api`, sends cookies, and adds
`Authorization: Bearer <access_token>` if localStorage has a token. On 401 it
tries `POST /api/auth/refresh` and retries once, then removes the token and
redirects as appropriate. `fetchMe` at 11679-11700 requests `/api/auth/me`.
The authenticated route tree and per-role guards are catalogued in
`route-api-map.md` (14008-14037 and 85985-86257).

The anonymous `GET /api/auth/me` returned HTTP 401 with the literal body
`{"error":"Missing or invalid authorization header"}`. Existing, authorized
refresh-cookie state returned HTTP 200 from `POST /api/auth/refresh`; its
short-lived token was only used in memory during the observation. Neither
token, cookie, nor password is in the repository. The raw authorized capture
is outside the deliverable; the JSON under `fixtures/` redacts account IDs,
email, name, group name, and timestamps. `<...>` are slots, not server values.

## Observed GET responses

All statuses below were observed with that authorized vendor-standard role.
The attached fixture paths are relative to `fixtures/`; only array/object
shape and nonsensitive numeric values were retained. The corresponding
offline server may generate its own in-memory identity and current timestamps.

| URL | HTTP | Fixture | Observation |
|---|---:|---|---|
| `/api/auth/me` | 200 | `auth-me.json` | User object, `role=vendor`, `vendor_role=standard`, `can_view_pool_accounts=false`, `permissions=[]`. Identity fields redacted. |
| `/api/clients?include_deleted=1` | 200 | `clients.json` | Literal `[]`. |
| `/api/me/logs?limit=50` | 200 | `logs.json` | Literal `{"items":[],"cursor":null}`. Same with 24-hour `since`/`until`. |
| `/api/me/usage?granularity=hour` | 500 | `usage-error.json` | Literal `{"error":"could not determine data type of parameter $1"}`. |
| `/api/me/usage?granularity=day` | 500 | `usage-error.json` | Same. The same error occurred with valid `since`/`until` for both granularities. |
| `/api/admin/vendors` | 403 | `vendors-error.json` | Literal role-denial error. Standard vendors cannot manage vendors. |
| `/api/admin/vendor-usage?days=7` | 200 | `vendor-usage.json` | `days=[]`, `accounts=[]`, `model_usage={opus:0,fable:0}`, generated timestamp. Same shape with `since`/`until`. |
| `/api/admin/oauth-accounts` | 200 | `oauth-accounts.json` | Literal `{"accounts":[]}`. |
| `/api/admin/groups` | 200 | `admin-groups.json` | One group returned, identifiers/name and times redacted; account/client counts zero. |
| `/api/admin/oauth-accounts/today-summary` | 200 | `oauth-today-summary.json` | Zero cost/request/cache counts, multiplier 1, hit rates null. |
| `/api/admin/oauth-accounts/usage-windows/all` | 200 | `oauth-usage-windows-all.json` | Empty map, total accounts zero, generated timestamp. |
| `/api/admin/oauth-accounts/effective-capacity` | 200 | `oauth-effective-capacity.json` | Six count fields zero, timestamp and null oldest update. |
| `/api/admin/outbound-proxies` | 200 | `admin-outbound-proxies.json` | `proxies=[]`, `total=0`, `page=1`, `limit=50`. |

These are read-only initial-mount GETs. No state-changing endpoint, foreign
account, refresh credential, or external proxy was queried. The UI source has
additional dynamic API calls; those are **source-level contracts only**, not
verified server behavior. The complete call inventory and line numbers are
in `route-api-map.md`.

## Usage and vendor-usage client contract

`/usage` (`$q`, 15801-15868) is authenticated. It first fetches clients,
optionally `/admin/vendors` for an eligible role, then:

- `Oq` (15661-15666) constructs `/api/me/usage` with `granularity=hour|day`,
  `since`/`until` or `created_at`, optional `client_id`, `model`,
  `owner_user_id`. It expects `buckets` and falls back to `[]` on request error.
- `Aq` (15668-15673) constructs `/api/me/logs` with `limit=50`, the same
  filters, and optional `cursor_at`, `cursor_id`. It expects `items` and
  `cursor`; request error also displays an empty list. The default range is
  24 hours (`lk`, 15598-15613).

`/admin/vendor-usage` (`d_e`, 85613-85683) permits admin/vendor and requests
`/api/admin/vendor-usage?days=7` by default. Valid custom dates become ISO
`since` and `until`; eligible roles can add `owner_user_id`. It reads `days`,
`accounts`, `model_usage`, and `model_usage_generated_at`. It polls every five
seconds until generated model usage arrives, then every 60 seconds while
visible. This interval is a client fact, not a server-side guarantee.

The observed 500 usage result is a source-service database error, not a
rebuild defect. Replacing it with a fabricated successful `buckets` payload
would hide the observed behavior. An offline fixture should replay the 500;
the unchanged client then renders its empty-state fallback.

## Public endpoint drift

The immutable mirror recorded 200 JSON bodies for `/api/auth/methods`
(`{"methods":["magic_code"]}`) and `/api/public/console-identifier`
(`{"value":""}`). A later unauthenticated resample on 2026-10-09 returned
500, and another timed out without bytes. Those are distinct live observations
at a later instant, not evidence that the captured 200 bytes were false.
The offline fixture replays the pinned capture. Dynamic API bytes, logged-in
user data, server routes, and writes cannot be covered by the static mirror
closure gate.
