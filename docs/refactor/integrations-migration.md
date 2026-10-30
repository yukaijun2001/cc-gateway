# OAuth / encryption / Kafka / license integration migration

The complete 685-line `server/compat/backend/integrations.mjs` implementation is now
`server/src/domain/integrations.ts`, with contracts in
`server/src/domain/integrations-contracts.ts`. The original import path is a
runtime re-export shim and its declaration points to the source TypeScript.
The original source was frozen before editing in
`server/test/fixtures/integrations-before-typescript.json`.

This migration preserves OAuth login/setup-token endpoints, callback/scopes,
PKCE construction, request serialization and ordering, native/curl/uTLS
selection, control-plane headers and TLS profile references. AES-GCM wire
format, cross-version decryption, webhook HMAC/timestamp checks, signed-license
algorithms and claim validation, online refresh validation, Kafka native
producer caching, REST acknowledgements and runtime counters are unchanged.
No billing/payment service was changed.

KafkaJS resolves from the existing `src/package.json` anchor. Transport and
TLS domain imports target compiled peer modules directly. The cyclic
transport/integrations relationship retains the original deferred use of
`openSecret`; it no longer crosses a source shim. Transport request values are
passed through unchanged, with no extra body/header coercion. Generic override
return contracts preserve caller-provided fields without claiming that they
were normalized.

## Verification

```sh
npm --prefix server run build
node --test server/test/integrations-migration.test.mjs
```

The strict build passed. Seven frozen-source differential groups passed with
zero failures/skips. Tests cover:

- AES-GCM ciphertext compatibility in both directions, malformed envelopes,
  missing/wrong keys, PKCE and webhook time boundaries.
- OAuth provider/flow/environment precedence, authorization URL query values,
  all three transport selectors, control-plane header order, successful and
  unsuccessful token/refresh responses, malformed JSON and timeout/network
  classification.
- RSA/PSS/ECDSA/EdDSA signatures, mismatched key types, unsupported headers,
  malformed compact encoding, expiry/nbf/skew, issuer/audience and claim types.
- Actual loopback HTTP request/response parity for identity lookup, Kafka REST
  acknowledgement success/failure and signed-license refresh.
- Kafka disabled/scope/drop/publish counters and native producer
  reuse/reconfiguration/failure/disconnect behavior with a controlled KafkaJS
  producer. This final producer test is not a real broker acceptance claim.

The complete existing source-backend test suite plus all seven integration
regression groups also passed (83/83, zero skips). There were no calls to a real OAuth provider, production
license issuer, cloud server or external Kafka broker in these tests.
