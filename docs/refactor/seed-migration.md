# Seed and initialization migration

The replica capture loader, production/development account initializers and
seed CLI now live in strict TypeScript under `server/src/domain/replica-seed.ts`,
`development-accounts.ts`, `seed-contracts.ts`, and
`server/src/runtime/seed-development-accounts.ts`. Old MJS paths are runtime
entry/re-export shims with source-linked declarations. The original source is
frozen in `server/test/fixtures/seed-before-typescript.json`.

All captured DTO mappings, credential scrubbing, timestamp fallbacks, six-role
fixture definitions, production-only single-administrator creation, identity
conflict handling, parent/agent dependencies, existing-account preservation and
vendor projection repair retain their previous semantics. The CLI default
still points to `src/.data/state.json`; disabled development initialization
still constructs no adapter at all. No existing account is overwritten and no
new production fixture is introduced.

Validation: the full strict server build passed. Five new frozen-source
comparison groups and both existing production-bootstrap tests passed (7/7,
zero failures/skips). Tests use a real temporary capture directory, bad/missing
JSON, bcrypt verification, isolated JSON persistence, and baseline/current
CLI child processes covering help, argument errors, disabled adapter gating,
first initialization and repeated initialization. No real default data file,
remote database or production environment was touched.

```sh
npm --prefix server run build
node --test server/test/seed-migration.test.mjs src/test/production-admin-bootstrap.test.mjs
```
