# CC template / TLS default modules: strict TypeScript migration

The five original modules are now runtime re-export shims:

- `server/compat/backend/tls-profile-yaml.mjs` → `server/src/domain/tls-profile-yaml.ts`
- `server/compat/backend/tls-profiles.mjs` → `server/src/domain/tls-profiles.ts`
- `server/compat/backend/cc-template-payload.mjs` → `server/src/domain/cc-template-payload.ts`
- `server/compat/backend/bundled-client-defaults.mjs` → `server/src/domain/bundled-client-defaults.ts`
- `server/compat/backend/target-catalog.mjs` → `server/src/domain/target-catalog.ts`

The original 706 lines were frozen before editing in
`server/test/fixtures/client-defaults-before-typescript.json`. Each declaration
shim points at source TypeScript rather than generated `dist`, preserving clean
builds. Shared unknown-valued records/options live in
`server/src/domain/client-defaults-contracts.ts`; declarations contain no `any`.

## Preserved behavior

All template text/data, published fixture hashes, UUIDs, JA3 values, supplied
capture paths, TLS array values, labels, default selection, original YAML text
retention, field precedence and installation/update/idempotence rules are
unchanged. Unknown persisted fields remain extensible and are not assigned
unvalidated types.

Fixture file reads now resolve from the compiled domain directory back to the
same `src/fixtures` files. YAML resolves the existing `src/node_modules/js-yaml`
from a `createRequire` anchor at the original backend module path; no new YAML
version, duplicate dependency, runtime source import or dist-to-shim cycle was
introduced.

## Verification

```sh
npm --prefix server run build
node --test server/test/client-defaults-migration.test.mjs src/test/fingerprint-profile-selection.test.mjs
```

The strict server build passed. The five new frozen-source differential groups
and two existing fingerprint/profile-selection tests passed: **7 passed,
0 failed, 0 skipped**.

The existing deduplication/billing display test had a fixed request timestamp
on October 29 but compared it against the real current day. When local time
crossed midnight into October 30, its `todaySummary` assertion failed even
though deduplication and accounting were unchanged. The test now fixes `Date`
to the same recorded day; production billing code is untouched. The expanded
source-backend suite plus these differential tests passed **81/81** afterward.

The differential matrix checks all exports/constants and nested values,
fixture bytes/hashes, payload copy isolation, YAML aliases/comments/metadata,
invalid scalars/array entries, tree complexity and cyclic aliases, 16-bit ID
validation, exact error names/messages/codes/property order, JA3, form-vs-YAML
precedence, reference counts, existing custom/default template/profile edits,
UUID bindings, persisted mutations and repeat-install identity.

No upstream calls, TLS profile changes, template updates, UI edits, cloud
operations or live account operations were performed.
