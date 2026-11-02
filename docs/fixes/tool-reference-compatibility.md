# Tool-search reference compatibility (2026-11-02)

## Failure and root cause

`Tool reference 'mcp__rea__collect_adb_bugreport' not found in available tools`
was reproducible on `ba23833` with a valid `ToolSearch` call whose
`tool_result.content[]` contained a `tool_reference` to a tool absent from the
final `tools` array. The previous fix handled historical `tool_use` only,
not nested search references. Passthrough skipped that fix as well.

Anthropic's [tool-search contract](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool)
requires definitions for every referenced tool. No private tool definitions are
added to the gateway template by this repair.

## Repair

- Reconcile protocol references after selecting/renaming outbound tools, for
  aggressive, canonical, third-party, passthrough and count-token paths.
- Retain valid references; synchronize renamed historical calls/references.
- Replace absent custom-search references with descriptive text inside their
  original tool-result envelope when all references are missing. When valid
  references remain, keep only references inside the envelope and move ordinary
  content to sibling message blocks after all results. Upstream empirically
  rejects mixed reference/text results with `Tool definitions/code execution
  functions cannot be mixed with other content`. Filter absent entries from typed server-search
  reference arrays, where plain text would violate the schema.
- Do not recursively rewrite application JSON in tool inputs or schemas.
- Keep the existing fixed-template historical-call fallback; preserve image,
  document, text and error information in detached results.
- Clear gateway-owned stale errors after successful inference; retain historical
  request logs and unrelated identity/configuration faults.

```mermaid
flowchart LR
  A[Incoming request] --> B[Select template and outbound tools]
  B --> C[Apply tool-name mapping]
  C --> D[Reconcile content-block references]
  D --> E[Keep valid references]
  D --> F[Convert missing custom references to text]
  D --> G[Filter missing typed server references]
  E --> H[Native or Docker transport]
  F --> H
  G --> H
  H --> I[Successful inference clears stale gateway error]
```

## Regression commands

```sh
npm --prefix server run build
node --test server/test/cc-request-rewrite-migration.test.mjs server/test/claude-gateway-migration.test.mjs
npm --prefix server test
```

The targeted suite includes a 16-case loopback HTTP matrix (four policies,
two transports and messages/count-tokens). Its upstream validator reproduces
the missing-definition error and asserts on the actual outbound body; this is
protocol validation, not evidence of a live upstream generation.
