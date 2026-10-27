# Standalone Verification

Verified against the final `rebuild/src` tree on 2026-10-09. The copy was
created outside the repository, so no adjacent `mirror/`, root package, or
workspace dependencies were available.

## Commands and results

```text
node /Users/yukaijun/.codex/skills/website-rebuild/scripts/verify-standalone.mjs --src /Users/yukaijun/claude-gateway/rebuild/src
PASS - static assertions only (394 files scanned; no references escape src/)

node /Users/yukaijun/.codex/skills/website-rebuild/scripts/verify-standalone.mjs --src /Users/yukaijun/claude-gateway/rebuild/src --full
PASS - copied out, installed offline, built.
```

The full gate copied the source to a temporary directory outside the
repository, ran `npm install --offline --no-audit --no-fund`, and completed
`npm run build`. The resulting active bundle was 3,470,266 bytes with SHA-256
`477312b488627600aa6632b54e0ffbd70f679f53d8c930a9d39446c17c71e4ca`.

The final standalone contract check used a fresh copy at
`/var/folders/cc/dmp_h2zn3t58blt1rb542rh80000gn/T/tmp.dTyuR6Hlcp/src`:

```text
npm run build                         PASS
npm run verify:source                 PASS
npm run verify:fresh                  PASS
node --check server.mjs               PASS
server.mjs SHA-256: eb157b6231e5afdbec8778e2edb4ec8a3f98e55f43a4745903acd4267740530d
server.mjs bytes: 13395
```

The one-off `contract-check.mjs` probe was removed on 2026-10-24. Its
login/role-denial coverage is now part of `npm run verify:api` and
`npm run verify:backend`.

The final copied-out gate was rerun after manifest path cleanup and completed
with the same result (`standalone-ojPVnx/src`, offline install and build both
OK). Source reassembly also passed: 60 archived parts (`679916b67981...`) and
280 readable parts (`477312b48862...`) matched their live mirror counterparts
byte-for-byte.

Credentials and session tokens are intentionally omitted from this record.
