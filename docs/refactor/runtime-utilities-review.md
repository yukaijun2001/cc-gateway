# Runtime utility migration equivalence review

Reviewed the complete TypeScript implementations of `system-info`, `system-monitor`, `access-log-sink` and `alert-scheduler` against their frozen pre-migration MJS fixtures. No runtime behavior difference was found in the source comparison or the expanded differential tests. This review changes tests and documentation only; production sources and frozen fixtures are unchanged.

The reviewed changes consist of type annotations, property assertions and import paths. The access-log default error callback reads `error.code` through a typed helper; it retains the original property access and fallback behavior. Metadata file paths in `system-info` still resolve to the original `src/package.json` and `src/build-info.json` from compiled `server/dist/domain`.

## Expanded verification

`server/test/runtime-utilities-migration.test.mjs` now has 14 test groups. Each group executes the same operation against the frozen original and the compiled TypeScript implementation and compares complete relevant results. Critical boundaries also have explicit expectations, so equality alone cannot hide an incorrect shared expectation.

| Area | Covered behavior |
| --- | --- |
| Runtime facts | Package/build metadata precedence; version, commit and ISO timestamp grammar; leap-date validation; deployment/container fallback; uptime coercion; actual default metadata file resolution |
| Network view | Exact enable-flag grammar; interval coercion; whitespace/duplicate port handling; unavailable sampler contract; complete timestamp equality |
| Cache statistics | Inclusive time-window endpoints; invalid/future rows; hours clamping; exact 5/10/30/60-minute session boundaries; session reset above one hour; zero-denominator ratios; legacy token/cost/session aliases; numeric coercion; stable owner ranking and top-ten limit; no mutation of input rows |
| Cache repository | Concurrent collection reads, missing/invalid repository fallback and unchanged synchronous/asynchronous database failure propagation |
| Access log formatting | Actual JSONL file contents/order; allowed-field projection; query stripping; Unicode byte accounting; path/user-agent truncation; absent-path defaults; disabled sink and serialization failures |
| File rotation | Actual append/stat/rename/remove operations; append at an exact byte threshold; rotation above the threshold; oversized first record; backup bounds and deletion of the oldest backup |
| Queue pressure | Exact UTF-8 queue bound; rejected writes; drop counts; warnings on drops 1 and 1000; accepting subsequent writes after drain |
| File errors | Parent path occupied by a file, output path occupied by a directory, and blocked rotation backup; whole-batch drop accounting; queue/size reset and successful recovery after repairing the path |
| Logging defaults | Environment-selected output/size/backups; default stderr shape exposing only event/level/code; original throwing callback behavior |
| Alert scheduling | Enable/period/first-delay coercion; disabled ticks; stop before first run; identical pending promise for simultaneous ticks; no overlap with scheduled ticks; stop waiting for in-flight work; full interval after completion; no rearm after stopping |
| Alert failures | Synchronous throw, rejected evaluator, invalid result, throwing logger; sanitized failure logs; successful later tick; real default evaluator import using a repository with no saved rules |

The network timestamp flake was removed by fixing `Date` during relevant tests. `generated_at` remains present and is asserted against the exact fixed timestamp; no production timestamp behavior was changed. Scheduler tests use controlled timers and deferred evaluator promises, without wall-clock sleeps. File tests use real isolated temporary directories and remove only those test directories afterwards.

## Results

```sh
node --test server/test/runtime-utilities-migration.test.mjs
# 14 passed, 0 failed

npm --prefix server test
# strict TypeScript build passed
# 94 tests: 92 passed, 0 failed, 2 skipped
```

The two skipped full-suite cases require the optional PostgreSQL integration environment. These utility tests do not replace live Docker/cloud acceptance or the PostgreSQL integration suite. No dependency, production source, cloud state or Docker artifact was modified by this review.
