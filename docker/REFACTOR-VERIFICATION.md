# In-place Docker refactor verification

Run date: 2026-10-29. Environment: local Docker Engine 29.5.2 (Linux ARM64 in Colima), Compose 5.6.0. This is not a claim of deployment or inference verification on the cloud server.

## Verified using real containers

- Built all three production Dockerfiles: Gateway, nginx web, license issuer.
- Fixed an actual runtime import failure: TLS YAML parsing is now a backend module using the already-installed `js-yaml` dependency, not an import from the deleted frontend assets directory.
- `nginx:1.27.5`, `node:22.22.3-bookworm-slim` pulled from the image registry. Gateway compiled TypeScript, and frontend build checked TypeScript and exactly one application JS/CSS artifact.
- An isolated `cc-refactor-acceptance` Compose project reached healthy state for Gateway, web, both PostgreSQL databases, Redis, Redpanda, Elasticsearch, Kibana, issuer, TLS sidecar, runtime controller, Docker metrics, and log indexer. Redpanda initialization exited successfully.
- Gateway port 3000 had no host-port mapping. Only the test nginx and issuer ports were published to loopback.
- Nginx deep-link refresh `/admin/accounts`: 200, SPA root returned, `Server: nginx/1.27.5`, no `X-Powered-By`.
- Real static JS Range request: 206 and exactly 40 requested bytes, immutable cache header. Missing `/assets/missing.js`: 404, not the SPA shell.
- `/readyz`: 200, PostgreSQL/Redis-backed readiness, onboarding worker `enabled=true, running=true`, `X-Powered-By: Express`.
- Control-panel HS256 JWT login returned the required claims. Invalid bearer JWT returned 401. Allowed CORS preflight returned 204; disallowed origin returned 403 without an allow-origin header.
- Issuer provisioning and Gateway online activation returned HTTP 200 and an active license.
- Deployment acceptance script passed actual PostgreSQL HTTP write/direct SQL read/API reread/cleanup; Redis SET/GET/cleanup; TLS stored YAML; Kafka REST publish with a real acknowledged offset; authenticated Kibana reverse proxy and anonymous denial; 12 menu read contracts; real container statistics.

## Not covered by those checks

- Live Claude OAuth exchange or inference: no new live account was authorized during this Docker verification. No fake `pong` response was substituted.
- Cloud IP connectivity, cloud firewall, cloud CPU architecture, external webhook, external SMTP/proxy, a complete six-role browser interaction matrix, or performance/load acceptance.
- The deployment script's administrator check is not a claim that all five non-administrator roles have been exercised.

Test resources use explicit `cc-refactor-*` names. Clean up only these resources and their test volumes/images; never run a global Docker prune or remove unrelated containers.

The first frontend container acceptance above predates the user's subsequent instruction to preserve the original HTML/CSS appearance. Its infrastructure/header/Range results remain valid, but final UI appearance must be checked against the restored original UI build rather than this temporary frontend.

## Follow-up checks after API compatibility corrections

- Rebuilt the latest API image and recreated Gateway/TLS/runtime/metrics/indexer against the same database; all were healthy, and existing administrator data remained intact.
- Re-ran the full deployment acceptance script successfully against the latest API image.
- Anonymous `/api/not-real` now returns Express's default 404 (`Cannot GET`) rather than the legacy blanket-auth 401.
- SQL inspection of the fresh database: one recorded migration, one initial administrator, no `backend_state` table.
- Account-runtime controller was exercised with a credential-free temporary worker: start, restart, stop and remove each returned 200 with running/running/exited/missing states. The temporary worker was removed.
- Executed the real installer's `auto_configure_unified_license` function against the test deployment: JWT login, persistent instance lookup and preservation of an already-active license succeeded.
- Reverted the temporary random-bootstrap-password proposal following the user's instruction to preserve existing behavior. Only JWT signing-secret generation remains new; existing administrator initial-credential behavior is retained.

## Preserved original UI build verification

The frontend image was subsequently rebuilt from the restored original console page structure/styles through Vite and deployed to the same isolated nginx test service:

- Exactly one top-level application JS and one CSS file; captured font files and favicon also present.
- HTTP refresh of `/admin/accounts`, `/admin/vendors`, bare `/admin/kibana`, and `/api/auth/callback` returned the SPA root with 200 and no Express header.
- `/admin/kibana/api/status` still passed through Gateway authentication and returned the real Kibana response.
- Original extensionless Google Fonts stylesheet returned `Content-Type: text/css`, HTTP 200 and 13,510 bytes; favicon returned `image/svg+xml` and 200. This avoids browser MIME rejection changing the original appearance.
- Range 206, static missing-file 404, nginx version, JWT login, CORS and API readiness checks were repeated successfully against this rebuilt edge.
- `nginx -t` passed without the earlier file-descriptor warning; Compose sets the web container nofile limit to 65,535.

These are HTTP/build checks, not a substitute for a pixel-level or full six-role browser regression.

## Final fresh-database run

After the relation-schema compatibility fixes were finalized, only the explicitly named local `cc-refactor-acceptance` test volumes were removed. The latest API image and preserved-UI web image were started together on fresh volumes; all long-running services became healthy and Redpanda initialization completed.

The installer's actual `auto_configure_unified_license` function was then executed against this fresh deployment (using only a Compose-command override for the isolated test project). It logged in with the unchanged original administrator initialization credential, provisioned the instance-bound API credential, recreated Gateway, activated the license and verified it. The final full deployment acceptance script passed, followed by the nginx/JWT/CORS/Range/deep-link checks.

This validates the real installer's license-provisioning function, not the entire host prerequisite installer on a fresh cloud OS. Cloud installation and live Anthropic access remain separately unverified.

## Final library/codec image refresh

The final frontend image was rebuilt again after the npm Recharts/lucide/xterm library substitutions, retaining original page rendering/style inputs. Container build emitted `index-Bv-kB5Xp.js` plus `style-B7ACWXdP.css` and the preserved font assets. The web service became healthy and all HTTP/JWT/CORS/Range/404/deep-link/Kibana checks passed again.

The final API image also includes the repository codec fixes for explicit nulls, scalar types, duplicated association values and original numeric formatting. It was rebuilt and recreated without changing the SQL migration or existing test database. The full deployment verification script passed again.

The isolated test deployment is temporarily retained at loopback port 19880 for the parent task's final browser inspection; cleanup status is recorded separately after inspection.

## Browser acceptance and cleanup

The parent task reported successful browser inspection of the final loopback deployment: original administrator login, management view, account pool, complete five-step new-account dialog and real host-monitor CPU/memory/network charts, with no browser console errors or warnings. Screenshots are stored under `docs/refactor/evidence/`.

After that inspection, cleanup completed successfully (exit 0):

- Removed the isolated project's 14 containers, 7 named test-data volumes and 6 networks using its exact Compose environment/override.
- Removed `cc-refactor-gateway:test`, `cc-refactor-web:test`, `cc-refactor-issuer:test` and the two base-image tags newly pulled for this task (`node:22.22.3-bookworm-slim`, `nginx:1.27.5`).
- Follow-up Docker inventories returned no task-scoped containers, volumes, networks or those image tags.
- Removed only this test project's generated credentials/tokens from the local cache/temp directory. Nonsecret verification logs remain in `/tmp/cc-refactor-acceptance/`.
- Existing unrelated Docker resources were retained; no global prune was used. No remote/cloud resources were changed.

Loopback port 19880 is no longer serving the test deployment after cleanup. Production source, deployment scripts and committed evidence remain available for deployment on the cloud server.

## CSS-first and typed-domain final refresh

A new isolated `cc-refactor-final` project was created after the previous resources had been deleted. It uses fresh local test secrets and fresh volumes, with no cloud requests or existing project credentials read.

- Production API now builds from the single `server/Dockerfile`, with the repository root as context. The previous `docker/Dockerfile` was moved, not copied.
- All three production images built successfully. Inside the actual API image Node reports `v22.22.3`; compiled Express route/domain modules are present.
- The web image contains the active CSS-first Tailwind source build. Build-time equivalence checks passed for 1719 scoped declarations and 58 property registrations; detailed source/AST evidence is documented in `docs/refactor/CSS-FIRST.md`. The one-JS/one-CSS chunk-size warning remains visible rather than being suppressed.
- Thirteen long-running Compose services reached healthy status; Redpanda initialization exited successfully. Only nginx and issuer published loopback ports; API port 3000 remained container-internal.
- The actual installer's `auto_configure_unified_license` helper provisioned and activated this fresh instance successfully.
- The real deployment verifier passed PostgreSQL HTTP/direct-SQL write/read/cleanup, Redis SET/GET/cleanup, TLS stored profile, Kafka acknowledged publish, Kibana authenticated proxy/anonymous rejection, administrator login, worker-running state, menu read contracts and container metrics.
- `nginx -t`, original SPA deep links, static Range 206, missing asset 404, JWT rejection, CORS allow/deny and Kibana checks all passed again.
- A separate temporary account runtime worker completed actual start/restart/stop/remove transitions and was removed. No upstream Claude credential was required or used.
- Direct SQL inspection confirmed one migration, one initial user and no `backend_state` table.
- The combined frontend/deployment contract run passed 26 tests.

This final-refresh deployment is temporarily retained at `http://127.0.0.1:19880` for the parent task's final browser check. Its status supersedes the preceding cleanup note for the older test project; final cleanup is recorded after browser acceptance. Nonsecret logs are under `/tmp/cc-refactor-final/`.

After the final domain-type and raw-path compatibility corrections, Gateway was rebuilt once more; Gateway, TLS, runtime controller, metrics and indexer were recreated and became healthy. The complete deployment verifier plus edge/JWT/CORS/Range/deep-link/Kibana checks passed again. SHA-256 comparison of every one of the 48 emitted API JavaScript modules inside the running image matched the final local `server/dist` exactly, so these checks cover the final compiled code rather than a stale image. Existing administrator/license/database state survived this update.

## Final CSS-first browser acceptance and scoped cleanup

The parent task reported that the final browser check passed against this refreshed Gateway: login persisted after reload, the original account onboarding dialog worked, real host CPU/memory/network charts rendered, dark theme applied and was restored to light, and no browser warning/error was present. Evidence: `docs/refactor/evidence/docker-cssfirst-monitor.png` and `docs/refactor/evidence/docker-cssfirst-onboarding.png`. The parent also reported the final PostgreSQL-backed suite passed all 115 tests and its separate test database was dropped.

After the browser tab was closed, final cleanup completed with exit 0:

- Deleted this `cc-refactor-final` project's 14 containers, 7 named volumes and 6 networks through its exact Compose environment and override.
- Deleted the three `cc-refactor-*:test` built images. The exact replaced Gateway manifest `sha256:2a3489551bde54bf686fc9bc5147a2ed1d980842001c84793fdc05c51c3b4624` was checked and already absent.
- Subsequent label-filtered inventories returned no task containers, account workers, named volumes or networks, and no `cc-refactor-*` image tags remained.
- Removed this run's generated secret directory, login credential cache and bearer token; retained nonsecret verification logs under `/tmp/cc-refactor-final/`.
- Confirmed the unrelated `kibana-check-16343-es` container remained running. No global Docker prune was executed, and no cloud resources were accessed or modified.

The local test deployment is stopped; loopback port 19880 is no longer serving it. This final cleanup status supersedes the temporary-retention notes above.

## Runtime services and issuer strict-TypeScript acceptance

A fresh isolated `cc-refactor-runtime` Docker project was created for the implementation-level runtime/issuer migration. It uses new local test credentials and fresh data volumes, with only loopback ports `19880` and `19887` published. This status supersedes the older cleanup/retention notes for other test projects.

- Gateway, preserved-UI web and the independent issuer images built successfully. Runtime services now execute `server/dist/runtime/*.js`; issuer executes `dist/issuer.js` from its own strict TS build with production `pg` only.
- All 13 long-running services reached healthy status; Redpanda initialization exited successfully.
- The real installer's `auto_configure_unified_license` helper successfully used the compatibility `node issuer.mjs` CLI, provisioned a client credential, recreated Gateway with the mounted credential and activated the instance license. The signed state was verified active by Gateway.
- The real deployment verifier passed PostgreSQL write/direct-SQL read/API read/cleanup, Redis SET/GET/cleanup, TLS profile state, Kafka acknowledged publish, Kibana protected reverse proxy and anonymous denial, runtime/onboarding checks, admin menu contracts and real Docker statistics.
- nginx syntax, original deep links, JavaScript Range 206, static missing-file 404, JWT login/rejection, CORS allow/deny and protected Kibana subpaths passed.
- A real credential-free per-account Docker worker was started, restarted, stopped and removed through the compiled controller. The temporary worker is absent after the test.
- Independent runtime/deployment regression suite: 12/12 passed. Independent issuer differential/HTTP/real-PostgreSQL/CLI suite: 4/4 passed, with no skipped database tests. The dedicated local issuer test database was dropped afterwards.

The current test deployment is retained for final source refresh and parent browser inspection. Evidence/logs are under `/tmp/cc-refactor-runtime/`; only generated local test credentials are used. Final image/source hash comparison and scoped cleanup will be recorded after all other in-place migrations settle. Live Claude OAuth/inference, cloud installation and external SMTP/proxy/webhooks are not claimed by these checks.

## Runtime migration final source refresh

After the backend/billing, console usage DTO, license and runtime utility implementations were frozen, all three production images were built with `--no-cache`. A final Gateway-only rebuild incorporated the last declaration-only license error-field edit; no stale image was accepted as final.

- The running Gateway's **75 emitted JavaScript modules** match the current local `server/dist` SHA-256 hashes exactly. The standalone issuer's emitted module also matches. All **20 frontend output files** match the actual nginx-served bytes. Manifest: `/tmp/cc-refactor-runtime/final-image-source-manifest.json`.
- All **13 long-running containers** are healthy; Redpanda initialization exited with status 0.
- The actual installer helper preserved the already-active instance license and credentials. The full deployment verifier passed again, including PostgreSQL, Redis, acknowledged Kafka publish, protected Kibana, controller/onboarding status, menu read contracts and real Docker statistics.
- nginx syntax, deep links, static Range 206/404, JWT rejection/login, CORS allow/deny and protected Kibana passed again.
- Actual temporary worker start/restart/stop/remove returned running/running/exited/missing. Its container was removed.
- Direct SQL inspection still reports no `backend_state` table, one administrator and one migration record. Existing database/license state survived the image refresh.

The final build is retained at loopback port 19880 for the parent task's browser inspection. Nonsecret final verification logs use the `/tmp/cc-refactor-runtime/final-*` prefix. Cleanup follows that inspection; these checks do not exercise live Anthropic credentials or cloud networking.

## Runtime migration browser acceptance and final cleanup

The parent task completed browser acceptance against that exact refreshed image: actual temporary-administrator login, account-pool loading, original five-step onboarding dialog, real CPU/memory/I/O/network charts, dark-theme switching and persisted login after refresh. Browser warning/error output was empty. Screenshots: `docs/refactor/evidence/docker-runtime-onboarding.png` and `docs/refactor/evidence/docker-runtime-monitor.png`. The browser tab was closed before cleanup.

Scoped cleanup then completed with exit 0:

- Removed the `cc-refactor-runtime` project's 14 containers, 7 named data volumes and 6 networks with its exact Compose environment/override. No test account worker remained.
- Removed all three task-built `cc-refactor-*:test` image tags. Checked all seven exact recorded task-image manifest IDs, including replaced builds; none remain.
- Post-cleanup label-filtered inventories contain zero test containers, volumes, networks, account workers or image tags.
- Deleted this run's generated secret directory and temporary credential/token cache. Retained nonsecret logs and the image/source manifest under `/tmp/cc-refactor-runtime/`; cleanup evidence is in `cleanup-final.log` and `cleanup-*-after.txt`.
- Preserved the unrelated running `kibana-check-16343-es` container and shared base/middleware images. No global Docker prune and no cloud operation occurred.

The local test deployment is now stopped and loopback port 19880 no longer serves it. This cleanup status supersedes the temporary-retention notes above.

## Strict-domain and container bootstrap acceptance — 2026-10-30

A fresh isolated Compose project, `cc-refactor-domain`, rebuilt the complete current TypeScript Gateway/Issuer and nginx/Vite web images. It uses fresh local PostgreSQL/Redis/issuer credentials, isolated volumes/networks and loopback ports 19880/19887. An additional **internal-only controlled HTTPS upstream** returns deterministic OAuth/Claude-message fixtures; it does not call Anthropic or a cloud server. Production `utls` transport remains selected and verifies a local test CA through `UTLS_CA_PEM_FILE`; TLS verification is not disabled for the Gateway.

Verified against running containers:

- All 13 production services healthy, Redpanda initialization exits 0, and the additional HTTPS fixture healthy.
- Real installer instance provisioning and enforced online license activation; real PostgreSQL, Redis, Redpanda acknowledgements, Elasticsearch, protected Kibana, host metrics, thirteen monitoring/read contracts and resource cleanup in `docker/verify-deployment.mjs` all pass.
- Six identities created through actual HTTP routes: platform admin, general agent, supplier admin, supplier, user, account viewer. Supplier hierarchy, role-specific login/JWT identity, shared read surfaces, scoped rosters, user admin denials and observer write denial pass.
- Real SK model discovery and three messages pass through nginx → Express → compiled domain → native Go uTLS → internal HTTPS fixture, including nonstream and SSE. The fixture observes TLS 1.3, the existing `claude-cli/2.1.290 (external, cli)` User-Agent, and the existing template/thinking injection.
- Each fixture response contains 1000 input, 20 output, 2000 cache-write and 3000 cache-read tokens. Two requests at multiplier 0.5 settle at $0.00585 each; changing the group to 2 leaves those historical records unchanged and bills the third at $0.0234. Console total is $0.0351 with 50% cache hit rate. SSE completion is asynchronous to persistence, so verification waits for authoritative request counts to converge.
- Direct PostgreSQL verification confirms six role rows, three request logs and three matching usage records, $0.0351 SK spend, retained multipliers `[0.5, 0.5, 2]`, cache-read 9000/cache-write 6000, encrypted OAuth credentials, hashed API key and account/group join.
- OAuth authorization produces fresh PKCE/state per request with the original manual callback URI. Actual uTLS token exchange/profile/roles against the controlled HTTPS fixture overwrites the existing identity, preserves its group/template/creation/history and rejects replay of consumed state.
- Account-runtime controller start/restart/stop/remove runs an actual isolated worker container and reports running/running/exited/missing. Worker cleanup succeeds.
- nginx syntax, SPA deep links, protected Kibana subpath, byte ranges, missing-asset 404, CORS and bad-JWT boundary pass.
- Container entrypoint migrated to strict TypeScript with no bootstrap behavior changes. Frozen original vs emitted module vs compatibility shim real-process tests (including signals and flattened Docker path) plus deployment contracts pass 10/10. Rebuilt Gateway and reran the production verifier successfully.

Evidence is retained under `/tmp/cc-refactor-domain/`: `build.log`, `health.log`, `license.log`, `verify.log`, `roles-billing.log`, `billing-settlement.log`, `roles-billing-result.json`, `relational-result.json`, `upstream-observed.json`, `oauth-result.json`, `worker.log`, `entrypoint-tests.log`, and `entrypoint-container-verify.log`. Current source/image SHA-256 verification covers 121 server JS files, the standalone issuer and 20 web files; frontend is still being migrated, so final web rebuild/hash/browser acceptance remains pending.

One inherited API limitation was observed without modifying it: the single-token `/admin/oauth-accounts/import-access-token` route is rejected by its pre-existing credential validator; the existing UI uses the batch route and this acceptance imports via the working `/import-token` route. Frozen pre-migration code has the same behavior. This is not a TypeScript regression.

This test project is temporarily retained for the final frontend rebuild/browser acceptance. No cloud host was touched. The unrelated `kibana-check-16343-es` container and shared middleware images remain unchanged. Final exact-resource cleanup will be recorded below once browser acceptance completes.


## Static production entry acceptance and scoped cleanup — 2026-10-30

The final local `npm run build` and the running `cc-refactor-domain-web:test` image were verified against the same source after the static TypeScript console entry was switched in.

- Hash comparison passed for all 121 Gateway JavaScript modules, the standalone issuer module, and all 20 nginx web files. Manifest: `/tmp/cc-refactor-domain/final-image-source-manifest.json`.
- Build manifest digest: `dbf7da19b5d06261a9bbf62915f4c74508a2fe11213c89e774b7c01e2be60f84`; entry `src/console-application.tsx`; 134 application TypeScript modules and zero legacy application modules.
- Real Chrome traversed 58 sidebar states across admin (26), vendor (17), user (7), and account viewer (8), covering 34 routes plus account detail. Application page errors, console errors, and HTTP 4xx/5xx API responses were zero. The only recorded message was Kibana's own CSP blocking its inline script. Result: `/tmp/cc-refactor-domain/six-role-browser-result.json`.
- Deployment verification, edge checks, and worker start/restart/stop/remove passed again. Logs use the `/tmp/cc-refactor-domain/static-*` prefix.

Scoped cleanup then completed with exit 0:

- Removed this project's 15 containers, 7 named volumes, and 6 networks with its exact Compose environment and override.
- Removed `cc-refactor-domain-gateway:test`, `cc-refactor-domain-web:test`, and `cc-refactor-domain-issuer:test`; previously replaced exact image IDs were already absent.
- Post-cleanup inventories contain no project containers, volumes, networks, account workers, or image tags.
- Deleted the generated secret directory and temporary credential/token files. Nonsecret logs and manifests remain under `/tmp/cc-refactor-domain/`.
- Preserved the unrelated `kibana-check-16343-es` container and shared base images. No global prune or cloud operation occurred.

Loopback port 19880 no longer serves this test deployment. This section supersedes the temporary retention note in the strict-domain section above.
