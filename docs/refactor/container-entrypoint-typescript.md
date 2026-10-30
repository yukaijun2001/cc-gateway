# Docker entrypoint TypeScript migration

The complete container bootstrap now lives in `server/src/runtime/container-entrypoint.ts` and is emitted by the existing strict server build. `docker/entrypoint.mjs` only imports that emitted implementation, retaining both the checkout path and the historical flattened `/app/docker-entrypoint.mjs` image path. Importing the entrypoint still executes it; there is no new CLI-only guard.

Runtime behavior is unchanged: retained JWT file loading, environment-over-file secret precedence, PostgreSQL/Redis URL assembly and encoding, child argv/environment inheritance, missing-file/missing-command failures, spawn error text, child exit status and SIGTERM/SIGINT forwarding. The source adds only string/non-null/constant-tuple annotations.

`server/test/fixtures/container-entrypoint-before-typescript.json` freezes the complete pre-migration implementation. `server/test/container-entrypoint-migration.test.mjs` executes the frozen original, emitted implementation and compatibility entry in separate real child processes and compares their observable behavior. It also exercises import-triggered execution and the flattened image path. Together with `docker/test/deployment-contract.test.mjs`, 10 tests passed without skips.

The updated image was built and restarted in isolated Compose project `cc-refactor-domain`; all 13 production services and the internal controlled HTTPS fixture became healthy, and the actual image entrypoint passed the production deployment verifier. Its 121 emitted server JavaScript files and standalone issuer match the local compiled sources by SHA-256. External/cloud deployment and live Anthropic authorization were not attempted.
