# Account detail panels migration

The active `qZ`, `KZ`, `EZ` and `r6` bodies now live in strict TSX in `src/pages/accounts/account-detail-panels.tsx`. Template source badges (`Rk`), option text (`gy`) and reauthorization mode labels (`cT`) are exported with explicit types. The fixture freezes all seven assembled declarations including current API resource seams.

The migration preserves all existing classes, markup, labels and events. Session slots retain the no-policy branch, per-slot expansion and ten-event preview. Template binding retains learned/no-identity/loading states, current-template disabling and unbind callbacks. Docker restart retains native browser confirmation, request path, busy state and notices. Reauthorization retains all OAuth, setup-token, SI, OAT, session-key and RT/AT flows, callback normalization, one-entry validation, existing-account endpoint, resets and error alerts. Account ownership, identity checks and updates remain enforced by the existing backend.

`createAccountDetailPanels` injects the existing scoped notice (`id`), Docker console (`NZ`), alert, subscription error extraction and clipboard helpers. The nested `NZ` session/log/terminal bodies are a separate migration task; this batch does not claim them converted. API methods only gained caller-supplied return generics. No live credentials, cloud systems or upstream tokens were contacted.

Verification:

- `node --test test/account-detail-panels-migration.test.mjs test/account-details-migration.test.mjs`: 15/15 passing.
- Panel tests compare exact React trees, props, HTML and side-effect traces against the frozen active implementation, including cancellation, errors and busy release.
- Real OAuth and Docker API resource factories verify URL/method/body values without network calls.
- `node_modules/.bin/tsc --noEmit`: passed.
