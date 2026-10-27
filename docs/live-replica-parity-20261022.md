# 2026-10-22 live parity checkpoint

This is a contract-level reconstruction from the shipped client bundle and observed HTTP/browser evidence, not the original server implementation. No remote write operation was issued. The authenticated account is a vendor administrator; platform-admin routes returned 403 and were not probed by escalating the account.

## Evidence

- Current frontend artifact: `index-CSkK2mlg.js`; source census: `docs/census/api-calls-20261017.tsv` (160 call sites, 108 paths) and `docs/census/routes-20261017.tsv` (45 routes).
- Authenticated shape scan: `reports/live-20261022/shape-scan.json` (under `docs/`); credentials and record values are not reproduced here.
- Observed startup requests: `/api/admin/groups`, `/api/admin/oauth-accounts/today-summary`, `/api/admin/oauth-accounts/effective-capacity`, paginated `/api/admin/oauth-accounts`, `/api/admin/vendors`, and `/api/admin/oauth-accounts/model-usage`.
- Observed live shapes: pool-summary has nested `global`, `own`, `pool`, and `can_view_pool_accounts`; account list has `accounts` and `account_policy_visible`; group list has `items`; vendors list has `items`, `account_policy_manage`, and `creation_summary`.
- The supplied browser-replay attempt did not finish in a bounded time, so no six-page browser capture is claimed. The authenticated shape scan is the current online evidence for these contracts.

## Changes in this checkpoint

- `src/backend/extended-api.mjs`: vendor list/detail now derive account/proxy counts and usage/model-usage from local persisted rows and provide the observed policy, parent, group, and creation summary fields instead of returning constant zeroes/empty objects.
- `src/tests/backend/vendor-api.test.mjs`: regression test covers the envelope and computed child-vendor aggregates.
- The focused behavior is included in `npm run verify:backend`.

## Known parity gaps (not silently treated as complete)

- The existing shape scan records live/local structural differences for `/admin/oauth-accounts` and `/admin/oauth-accounts/pool-summary`; those require a separate contract pass. The local account page currently returns local pagination and summary wrappers, while the live account endpoint was observed to return its own account-list envelope.
- The scan also shows an authorization-response shape difference on forbidden platform-admin routes (live 403 body is `{error}`, local body includes a message), plus status differences for `/admin/plans` and `/admin/tls-profiles`. They are outside this vendor-admin login's allowed UI and were not invoked through privilege escalation.
- `/admin/archived-accounts` local implementation enumerates archived users. Verify whether the live phrase “archived accounts” represents users or OAuth accounts before changing the entity model; current shape capture is not enough to infer that safely.
- Exact response values, remote account data, and upstream OAuth/proxy state are intentionally not copied into local seed data. Functional local tests use synthetic data.

## Verification

- `npm run verify:source`: PASS
- `npm run verify:fresh`: PASS
- `npm run verify:backend`: PASS, including the new vendor API test
- `npm run verify:api`: PASS, 226/226 expected route outcomes; 28/28 state checks
- `npm run verify:console` and `npm run verify:frontend`: currently fail before parity assertions because existing tests hard-code removed `source/parts/*.js` names from an older build. One console integration test also assumes deleted frontend helper symbols. This is a stale-test fixture issue; it is not reported as a passing browser test.
