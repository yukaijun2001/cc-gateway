# Claude request/response rewrite migration

The complete 475-line request rewrite implementation now lives in
`server/src/domain/cc-request-rewrite.ts`, with explicit JSON boundary contracts
in `cc-request-contracts.ts`. The previous MJS import path is a re-export shim;
its declaration resolves to the source TypeScript. The original source is
frozen in `server/test/fixtures/cc-request-rewrite-before-typescript.json`.

Request modes, captured templates, policy normalization, thinking budgets and
max-token adjustment, tool names/schemas, system rewrite rules, cache-control
priority, header filters/overrides, beta flags, UUID generation, response tool
restoration and SSE line buffering preserve the previous implementation.
Existing unvalidated JSON behavior is retained through internal operation
views, with no `any` or type-check suppression. No provider configuration,
default template, model behavior or API response shape was intentionally changed.

The full strict server build passed and six frozen-source differential groups
passed (6/6, zero failures/skips). Comparisons include all four request modes,
both bundled templates, malformed input, original-input immutability, thinking
and count-token combinations, malformed and capped system rules, cache limits,
all existing header override modes, repeated tool schemas, random UUID shape
and uniqueness, nested response restoration, CRLF and arbitrarily split SSE.
The legacy SSE final-tail behavior was compared unchanged rather than silently
altered during migration. No real upstream request was submitted.

```sh
npm --prefix server run build
node --test server/test/cc-request-rewrite-migration.test.mjs
```
