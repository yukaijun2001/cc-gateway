# License domain migration

`license-config` and `license-service` now run from `server/src/domain` TypeScript. The original MJS entry points are runtime re-exports of `server/dist/domain`. Declaration bridges target `server/src/domain`, so clean builds and editors do not depend on existing compiled output. `license-contracts.ts` describes the repository, verifier adapter, persisted configuration and revocation result. Persisted configuration fields retain `unknown` until the original runtime code validates or projects them; the migration does not add coercion or validation changes.

## Preserved behavior

- Production trust-root locking, environment-only verifier configuration and online-only enforcement.
- Environment/database configuration precedence, encrypted API-key handling, URL and PEM validation, and configuration compare-and-swap snapshots.
- Compact JWS signatures, numeric dates, issuer/audience checks and instance/application binding, through the unchanged verifier adapter.
- User/account billable counts, capacity limits, overage administrative access and transaction capacity checks.
- Online authorization-code activation, encrypted refresh-token persistence, renewal deduplication and endpoint binding.
- Remote `/status` revocation checks, 10-second cache including failures, revision invalidation and fail-closed errors.
- Public DTO redaction, failure preservation of the existing signed license and Kafka notifications.

## Verification

`server/test/license-service-migration.test.mjs` loads independently frozen pre-migration config/service sources and compares return values, errors, repository state and outbound HTTP requests against the TypeScript implementation. The original service imports the frozen config module, not the new bridge.

Six test groups cover:

1. Configuration grammar/ranges, PEM and URL rejection, encryption, public projection, unreadable keys and compare-and-swap conflicts.
2. Production database trust-root ignore/write lock, existing production whitespace behavior, malformed instance identity repair and public settings redaction.
3. Ed25519 signature, instance/application, issuer/audience and date validation; exact capacity, legacy limits, overage behavior and offline replacement of online secrets.
4. A real loopback HTTP issuer and cryptographic signed licenses: activation, five simultaneous refresh requests collapsing to one upstream renewal, failed renewal preserving the license and a subsequent successful retry.
5. Revocation body validation, revoked/expired/not-found/error responses, cache hits, configuration revision invalidation and cache expiry.
6. Activation/renewal endpoint and credential guards, legacy plaintext refresh handling and an issuer-response-time configuration race.

Dates are fixed for deterministic comparison. Random UUIDs are normalized; encrypted strings are decrypted for equality checks while the tests also confirm that public results omit credential/signature material. Local HTTP servers bind to random loopback ports and close after each test. No cloud account or existing deployment is accessed.

Commands:

```sh
npm --prefix server run build
node --test server/test/license-service-migration.test.mjs
npm --prefix server test
```

The shared `integrations.mjs` cryptographic/HTTP adapters remain JavaScript. This change migrates the complete configuration/service behavior and adds precise adapter declarations; it does not claim those adapters are fully migrated.
