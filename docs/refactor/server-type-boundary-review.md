# Strict-server type boundary review

Snapshot: 2026-10-30, after the backend-entry and inference migrations. This is
a review of remaining boundaries, not a claim that TypeScript validates all
historical JSON records.

- No explicit `any`, `as any`, `as never`, `@ts-ignore`, `@ts-nocheck` or
  `@ts-expect-error` was found in `server/src/**/*.ts`.
- Declaration-file review also identified inferred `any` escaping through TLS
  array results, public-user permissions, store removal results and moderation
  secret-field results. Explicit `unknown`-based result contracts now close
  those boundaries without changing runtime behavior. The rebuilt emitted
  declarations contain no actual `any` type (remaining text matches are
  comments). Relevant source, entry, gateway and moderation tests passed 91/91.
- A snapshot search found 23 `as unknown as` expressions. Most bridge the
  unvalidated persistence record model to narrower operation-specific views or
  connect existing route interfaces. Source changes in parallel may alter this
  count; use the command below for an exact current inventory.
- Strict types do not substitute for input validation. `JSON.parse` inherently
  returns `any`, and internal `Record<string, unknown>`/operation-view casts
  retain historical data interpretation. The migration intentionally preserves
  existing exceptions and validation order instead of introducing schema
  normalization under a type-only refactor.
- Backend factory and gateway JSON boundaries are exercised against the frozen
  source with malformed values and actual temporary persistence. Inference
  response/SSE, body limits, token refresh, lease release, error metrics and
  billing behavior have additional differential coverage. These tests found no
  behavior drift in the migrated boundary operations.
- Gateway runtime route/service composition contains the largest remaining
  cluster of double assertions. It is owned by the separate runtime migration;
  it requires full startup/HTTP/database acceptance, not merely a successful
  compiler run. The actual production database and upstream provider are not
  claimed verified by unit/loopback checks.

```sh
rg -n '@ts-nocheck|@ts-ignore|@ts-expect-error|:\s*any\b|<any>|as any|as unknown as|as never' server/src --glob '*.ts'
npm --prefix server run build
```

A future validated repository DTO layer could reduce these assertions. Such a
change would alter acceptance and failure behavior for malformed persisted
records and should be treated as a separate business-contract change, with
explicit migration and regression design.
