# Backend factory and file-worker entries

The final small backend implementations moved to strict TypeScript:
`server/compat/backend/index.mjs` (56 lines) now re-exports
`server/src/services/backend-entry.ts`, and the 12-line file-worker CLI delegates
to `server/src/runtime/store-worker.ts`. Frozen source is in
`server/test/fixtures/backend-entries-before-typescript.json`.

The standalone factory still defaults to `src/data/backend.json`, separately
from the HTTP runtime data path. REBUILD_DATA_FILE and explicit arguments,
adapter selection, service initialization, exported class identity, error DTOs,
bearer precedence, cookie decoding exceptions, worker argv/exit-code handling
and JSON lock semantics are unchanged. The factory's raw store-to-service cast
bridges the existing unvalidated persistence boundary; it does not validate
stored records or change runtime behavior.

Sixteen imports through former backend shims in backend-service and related
domain modules were redirected to their compiled TypeScript peers. Compatibility
paths remain available to external callers. Dependency module identity and
initialization timing remain covered by the existing regression suite.

Validation: strict server build passed; three new differential groups passed,
including actual isolated JSON initialization, default-path selection without
writing the real default path, malformed token/cookie input, and two concurrent
child processes inserting 40 distinct settings under the existing file lock.
The full existing source test suite plus backend-entry, integration and Claude
gateway differential suites passed 93/93 with zero skips/failures.

```sh
npm --prefix server run build
node --test server/test/backend-entries-migration.test.mjs
```
