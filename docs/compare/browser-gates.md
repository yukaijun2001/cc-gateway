# Browser Gate Report

Run date: 2026-10-09 (Asia/Shanghai)

The mirror was served read-only from `rebuild/mirror`; no mirror files or
remote endpoints were modified. Offline login runs used the configured local
vendor-standard fixture; identifier, password, access tokens, and cookies are
intentionally omitted here.

## Public and Visual Gates

Mirror server command:

```sh
node rebuild/scripts/serve.mjs --side mirror --root rebuild/mirror \
  --origin-host 47.252.8.139 --ext-hosts fonts.googleapis.com,fonts.gstatic.com \
  --port 39001
```

The live reference probes were:

```sh
node rebuild/scripts/probe.mjs http://47.252.8.139:38080/ --shot <redacted-path> \
  --format jpeg --quality 92 --width 1280 --height 800 --wait 5000
node rebuild/scripts/probe.mjs http://47.252.8.139:38080/admin-login --shot <redacted-path> \
  --format jpeg --quality 92 --width 1280 --height 800 --wait 5000
node rebuild/scripts/probe.mjs http://47.252.8.139:38080/admin-login --shot <redacted-path> \
  --format jpeg --quality 92 --width 390 --height 844 --mobile --wait 5000
```

Reference screenshots are at:

- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/reference-live/home-desktop.jpg`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/reference-live/admin-desktop.jpg`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/reference-live/admin-mobile.jpg`

The live reference returned the expected unauthenticated `401` responses for
`/api/auth/me` and `/api/auth/refresh`, plus one Google Fonts request. Those
are recorded as probe problems, not treated as visual failures.

Cross-side pixel commands (local rebuild first, read-only mirror second):

```sh
node rebuild/scripts/pixelcompare.mjs --a http://127.0.0.1:3000/admin-login \
  --b http://127.0.0.1:39001/admin-login --name admin-desktop \
  --out rebuild/docs/compare/cross-desktop --width 1280 --height 800 \
  --settle 3000 --format png --label-a REBUILD --label-b MIRROR
node rebuild/scripts/pixelcompare.mjs --a http://127.0.0.1:3000/admin-login \
  --b http://127.0.0.1:39001/admin-login --name admin-mobile \
  --out rebuild/docs/compare/cross-mobile --width 390 --height 844 \
  --settle 3000 --format png --label-a REBUILD --label-b MIRROR
```

Observed results:

- Desktop: `meanAbsDiff 0`, `worstCellDiff 0`, `similarityPct 100`.
- Mobile: `meanAbsDiff 0`, `worstCellDiff 0`, `similarityPct 100`.
- Both captures were nonblank (563 distinct colors); desktop dominant white
  was 97.2%, mobile 91.3%.
- Composite artifacts:
  - `/Users/yukaijun/claude-gateway/rebuild/docs/compare/cross-desktop/side-by-side-admin-desktop.jpg`
  - `/Users/yukaijun/claude-gateway/rebuild/docs/compare/cross-mobile/side-by-side-admin-mobile.jpg`

Self-band runs collected four samples per side for desktop and mobile. All
admin-login desktop and mobile samples had `meanAbsDiff 0`; the separate
`/auth` self-band had mirror `0..0.01` and rebuild `0..0.01` mean difference,
with worst-cell differences `0.7..2.7`. The band reports are in:

- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-mirror-desktop/metric.json`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-local-desktop/metric.json`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-mirror-mobile/metric.json`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-local-mobile/metric.json`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-mirror-auth/metric.json`
- `/Users/yukaijun/claude-gateway/rebuild/docs/compare/band-local-auth/metric.json`

## Offline CLEAN and Route Sweep

The public local sweep used the following route list and explicitly registered
the expected anonymous `401` responses:

```sh
node rebuild/scripts/sweep-routes.mjs --base http://127.0.0.1:3000 \
  --routes '/,/admin-login,/auth,/login,/register,/key-usage,/auth/callback,/404' \
  --wait 1800 --allow-errors '401.*api/auth/(me|refresh)' \
  --allow-failures 'HTTP 401 .*api/auth/(me|refresh)' \
  --out rebuild/docs/compare/sweep-local.tsv --width 1280 --height 800
```

Result: `PASS — 8/8 route(s) clean (15s, one browser)`, zero external
requests. Report: `/Users/yukaijun/claude-gateway/rebuild/docs/compare/sweep-local.tsv`.

The authenticated vendor-standard sweep used a browser interaction that enters
the local fixture without recording its values. The exact route and gate
shape, with sensitive input redacted, was:

```sh
node rebuild/scripts/sweep-routes.mjs --base http://127.0.0.1:3000 \
  --routes '/admin-login,/admin/accounts,/admin/proxies,/admin/vendor-usage' \
  --wait 1600 --interact '<local fixture login interaction; values redacted>' \
  --interact-wait 4200 \
  --allow-errors 'status 401|status 501|api/(auth/(me|refresh)|admin/oauth-accounts/(pool-summary|model-usage))' \
  --allow-failures 'HTTP (401|501) .*api/(auth/(me|refresh)|admin/oauth-accounts/(pool-summary|model-usage))' \
  --out rebuild/docs/compare/sweep-vendor-standard-final.tsv
```

Result: `PASS — 4/4 route(s) clean (23s, one browser)`, zero external
requests. `/admin/proxies` and `/admin/vendor-usage` had no errors or
failures. `/admin/accounts` reached the vendor-standard account-pool shell;
its uncaptured `pool-summary` and `model-usage?ids=` requests returned the
intentional local `501 not_captured` response and were counted as allowed
fixture gaps (not silently hidden). Report:
`/Users/yukaijun/claude-gateway/rebuild/docs/compare/sweep-vendor-standard-final.tsv`.

Direct authenticated API evaluation (fixture values redacted) observed:

| Request | Status | Observation |
|---|---:|---|
| `GET /api/auth/me` | 200 | vendor, standard vendor role, pool visibility false |
| `GET /api/admin/vendors` | 403 | exact captured Chinese authorization body |
| `GET /api/admin/vendor-usage` | 200 | empty deterministic usage fixture |
| `GET /api/admin/outbound-proxies` | 200 | empty list, total 0 |
| `GET /api/admin/oauth-accounts/pool-summary` | 501 | not captured; no behavior invented |
| `GET /api/admin/oauth-accounts/model-usage?ids=` | 501 | not captured; no behavior invented |

The raw browser evaluation/probe record is at
`/Users/yukaijun/claude-gateway/rebuild/docs/compare/authenticated-api-contract-final.txt`.

## Source Gate

`node rebuild/src/verify-source.mjs` returned exit `0` after the active
readable bundle was intentionally switched to the 280-part readable
reassembly. It reports active JS SHA-256
`477312b488627600aa6632b54e0ffbd70f679f53d8c930a9d39446c17c71e4ca`, archived
minified 60-part SHA-256
`679916b6798181e674efbbf7a195dc469c9358997a2521d3022bf276f8d1e28d`, and the
mirror CSS hash unchanged.

Known gate caveat: a direct `probe.mjs --no-external` of authenticated pages
also observes the expected pre-login `401` refresh sequence, and the account
pool page observes the two explicitly uncaptured `501` fixture endpoints.
Those statuses are retained in the logs and only the exact registered patterns
were allow-listed in the breadth sweep.
