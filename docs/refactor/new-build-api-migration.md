# Supplemental console routes migration

The complete 370-line `new-build-api.mjs` implementation moved in place to
`server/src/routes/new-build-api.ts`. The original MJS path and declaration
re-export the TypeScript implementation. The original source is frozen in
`server/test/fixtures/new-build-api-before-typescript.json`.

Archived-account role/supplier scope, owner lists, date and pagination gates,
Docker console sessions and log DTOs, runtime control actions, unsupported
mapping/PTY responses, proxy error settings, proxy test and vendor-query
routing, reauthorization run behavior, and client source-IP aggregation retain
their previous responses and validation order. Dynamic account-runtime imports
now resolve to the compiled domain peer. No route gained or lost capability.

Verification: strict server build passed and five frozen-source differential
groups passed (5/5, no skips). Tests cover all six roles, unsupported routes and
methods, malformed identifiers, archived DTO credential exclusion, persisted
settings insert/update, client IP scopes and time windows, worker/query
delegation, and actual loopback Docker-controller HTTP requests for status,
restart, remove and logs. This tests the existing controller protocol with an
isolated endpoint and does not claim a real Docker-engine deployment.

```sh
npm --prefix server run build
node --test server/test/new-build-api-migration.test.mjs
```
