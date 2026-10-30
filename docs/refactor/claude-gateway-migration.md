# Claude inference gateway migration

The full 763-line gateway implementation now lives in strict TypeScript in
`server/src/domain/claude-gateway.ts`, with contracts in
`claude-gateway-contracts.ts`. The original MJS path and source declaration
re-export the canonical implementation. All gateway dependencies now resolve
to TS domain/service peers. Original source was frozen in
`server/test/fixtures/claude-gateway-before-typescript.json`.

API key authentication, license gates, public models, validation order, IP
allowlisting, moderation, log category switches, account eligibility and group
scope, transactional concurrency leases and fallback selection, token refresh,
proxy/TLS selection, Docker inference forwarding, retries/failover, request
rewrites, response/SSE forwarding, TTFT, semantic streaming errors, metrics and
billing retain their previous behavior. No pricing, multiplier, template,
credential or provider setting was changed by this migration.

Validation: strict server build passed. Seven new frozen-source differential
groups passed with actual loopback HTTP request/response traffic, including
OAuth refresh against an isolated loopback endpoint. Cases cover method/auth/
license/body errors, HEAD/models, transactional and legacy lease paths, real
settlement with a 0.5 group multiplier, cache token counters, disabled logs,
count_tokens, blocked moderation/IPs, 401/429 account failover, network errors,
missing proxies/templates/TLS/runtime, and the Docker control request envelope.
Streaming tests split UTF-8 input into one-byte and multi-byte chunks, compare
usage merge/TTFT/error semantics, and verify failed streams are not billed as
successes. External Anthropic, cloud-server and Docker-engine calls were not
made; those upstream boundaries use controlled responses. Oversized declared/actual
request bodies, SSE backpressure/drain, client disconnect and partial upstream
stream failure are also compared, including lease release and log semantics.

```sh
npm --prefix server run build
node --test server/test/claude-gateway-migration.test.mjs
```
