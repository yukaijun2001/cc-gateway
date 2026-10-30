# Console data migration

`server/compat/backend/console-data.mjs` is now a compatibility shim. The canonical
implementation is `server/src/domain/console-data.ts`, compiled to
`server/dist/domain/console-data.js` by the normal server build. This keeps the
legacy backend import graph and the existing browser/API DTOs unchanged while
moving console pricing, usage deduplication, account projections, usage-window
summaries, and private/public usage handlers into the strict TypeScript domain.

## Contract and compatibility

- Inputs remain extensible JSON records; unknown persisted fields are preserved.
- Pricing, positive multiplier precedence, cache accounting, usage identity and
  log/usage deduplication are unchanged.
- Account list/detail/patch DTO key sets and role/range/status filtering are
  unchanged.
- Public key-usage rate limiting (4 requests per minute, then fixed 60-second
  penalty with escalation) and cursor/range response shapes are unchanged.
- Legacy callers load the dist shim only after `npm --prefix server run build`.
  The declaration shim points at the source contracts so a clean bootstrap does
  not depend on an already-generated `server/dist` directory.

## Verification

`server/test/console-data-migration.test.mjs` loads the frozen original source
from `server/test/fixtures/console-data-before-typescript.json` and compares it
with the migrated module under a fixed clock. Its nine groups cover
null/coercion and exception behavior, pricing/multiplier precedence, cache
accounting and deduplication, all six role/visibility paths, account DTO keys,
session/quota edge cases, sorting and filtering, time boundaries, private usage
and log cursors, public key-usage quotas/pagination, and the complete rate-limit
cooldown/escalation lifecycle. Result: 9 passed, 0 failed, 0 skipped.

Final local test sweep at 2026-10-29: `npm --prefix server test` passed 82/82
with zero skips and a dedicated PostgreSQL database; the combined server,
legacy source, and project suites passed 163/163 with zero skips and a separate
dedicated PostgreSQL database. Both temporary databases were dropped after the
runs.

```sh
npm --prefix server run build
node --test server/test/console-data-migration.test.mjs
```
