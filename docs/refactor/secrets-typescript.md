# Secrets provider TypeScript migration

Implementation moved in place to `server/src/domain/secrets.ts`. The existing `server/compat/backend/secrets.mjs` path is a pure compiled-module re-export, with a matching declaration entrypoint. The complete pre-migration implementation is frozen in `server/test/fixtures/secrets-before-typescript.mjs` for differential testing.

Preserved behavior:

- Explicit environment value, explicit `_FILE`, uppercase mounted secret, lowercase mounted secret precedence.
- Empty and unreadable files remain fail-soft; `required` retains the original `Missing secret: NAME` error.
- File hydration precedes Vault hydration; existing environment values are never overwritten.
- Vault token lookup order, KV v2 URL/mount/path normalization, namespace header, timeout and fallback response shape remain unchanged.
- KV hydration retains uppercase/lowercase/dash-name lookup and the original string conversion behavior.
- `hydrateSecrets` keeps original optional fail-soft behavior, rethrowing only for `SECRET_MANAGER=vault` (case-insensitive) or exact `VAULT_REQUIRED=true`.
- Default secret-name list is unchanged. No real credentials are embedded or read by these tests.

Validation (2026-10-29):

- `npm --prefix server run build`: strict TypeScript passed, without `any` or suppression directives in the migrated module.
- `node --test server/test/secrets-differential.test.mjs`: 3/3 passed, including a real loopback HTTP Vault server, temporary secret files, token/header/request inspection, malformed JSON, HTTP 503 and abort timeouts. Temporary directories and listener are cleaned up.
- `npm --prefix server test`: 28 passed, 1 PostgreSQL test skipped because `TEST_DATABASE_URL` was not set for that invocation.
- `npm --prefix src test`: 76/76 passed.

This verifies provider contract equivalence, not connectivity to a production Vault deployment. No production secret store or cloud host was accessed.
