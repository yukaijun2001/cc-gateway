# Docker runtime services: implementation-level TypeScript migration

## Production entry points

The original service implementations now live in `server/src/runtime/` and are compiled under the same strict configuration as Express (`strict`, `noUncheckedIndexedAccess`, declaration/source-map emission). No suppression comments or `any` annotations were introduced.

| Service | Canonical source | Runtime entry |
| --- | --- | --- |
| Account controller | `account-runtime-controller.ts` | `/app/server/dist/runtime/account-runtime-controller.js` |
| Per-account worker | `account-runtime-worker.ts` | `/app/server/dist/runtime/account-runtime-worker.js` |
| TLS profile sidecar | `tls-sidecar.ts` | `/app/server/dist/runtime/tls-sidecar.js` |
| Docker inventory/stats | `docker-metrics-proxy.ts` | `/app/server/dist/runtime/docker-metrics-proxy.js` |
| Elasticsearch indexer | `log-indexer.ts` | `/app/server/dist/runtime/log-indexer.js` |

Protocol codecs and transport interfaces are in `account-runtime-protocol.ts`, `account-runtime-backend.ts` and `runtime-contracts.ts`. The transport interface preserves the original source path. The curl/uTLS business transport is now implemented in `server/src/domain/curl-fetch.ts`, reached through its original MJS compatibility export; see `transport-typescript.md` for the separate migration and verification. The original `docker/services/*.mjs` and `server/compat/bin/tls-server/compat/bin/tls-sidecar.mjs` paths are compatibility exports only. The image does not copy a second service implementation under `/app/docker-services`.

The controller now launches the compiled worker path. Request validation, Docker labels, resource controls, scoped container discovery, HTTP statuses, SSE forwarding, token handling, log checkpoint/ack ordering and TLS profile selection remain unchanged. Log-indexer import-versus-execute behavior is retained.

## Issuer

The independent issuer now has its own `docker/license-issuer/src/issuer.ts`, strict `tsconfig.json`, and build-only TypeScript/node/pg declarations. Its runtime dependencies remain **pg only**. The Docker build compiles first, removes dev dependencies, and executes `dist/issuer.js`.

`node issuer.mjs provision-client|rotate-client|revoke-client|create-code|revoke|list` remains compatible through a thin wrapper. Existing installer commands, schema, HTTP endpoints, RSA key requirements, JWS claims, credential hashes, activation binding, expiry limits, transaction lock order and refresh-token rotation are preserved. No key rotation, schema redesign or licensing-rule change is part of this conversion.

## Verification

- `npm --prefix server run build`: strict build passes.
- `node --test server/test/runtime-services.test.mjs docker/test/deployment-contract.test.mjs`: **12/12 passed**.
- Runtime differential baselines are frozen in `server/test/fixtures/runtime-before-typescript.json`.
- Tests use actual loopback HTTP, an isolated Unix socket modelling the Docker API, a temporary locally trusted HTTPS upstream, temporary state files and loopback Elasticsearch/Kibana endpoints. They exercise controller lifecycle/ownership, stats allowlisting, worker authorization and SSE headers, TLS metadata errors, sidecar state failures, indexer partial lines, failed bulk acknowledgment/retry with stable IDs, checkpoints and truncation.
- Issuer baseline: `docker/license-issuer/test/fixtures/issuer-before-typescript.mjs`.
- `ISSUER_TEST_DATABASE_URL=postgresql://localhost/ISOLATED_TEST_DB npm --prefix docker/license-issuer test`: **4/4 passed with none skipped**, against a newly created local PostgreSQL database that was dropped afterwards. This includes exact signing/config comparison, actual HTTP behavior, activation/replay rejection, binding mismatch, refresh rotation/concurrent refresh, revocation and the original CLI against PostgreSQL.
- `npm --prefix docker/license-issuer test` without `ISSUER_TEST_DATABASE_URL` intentionally skips the two PostgreSQL tests; it must not be reported as full database verification.

Live Claude OAuth/inference and cloud network behavior are outside these local compatibility tests. Full actual Docker-stack acceptance and exact resource cleanup are recorded separately in `docker/REFACTOR-VERIFICATION.md`.
