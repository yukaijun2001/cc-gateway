# Shared console UI and pure-function migration

The active console now imports shared components and formatting functions from strict TypeScript/TSX under `src/components`. Existing business-page source, original call names, prop shapes, route tree, API modules, CSS and wording are unchanged. This is an in-place extraction into the existing Vite application, not a second frontend.

## Moved boundaries

| Source module | Existing names | Implementation |
| --- | --- | --- |
| `src/components/console-controls.tsx` | `_r`, `te`, `ge`, `nt`, `Ga`, `he`, `tj`, `Sr`, `qn` | Segmented controls, field labels, input/select, toolbar, badge/tag, generic data table and metric grid |
| `src/components/console-mini-charts.tsx` | `O9`, `A9` | Existing miniature SVG line/bar charts |
| `src/components/supplier-options.ts` | `_9`, `y9`, `b9`, `aA` | Supplier search text, filtering, selected label and identity label |
| `src/components/chart-formatters.ts` | `T9`/`dA`, `P9`/`L9`, `M9`/`R9` | Shared chart axis maximum, tick spacing and compact number rendering |

This removes **21 function declarations and one private badge-class constant** from the active assembled JavaScript, totaling 9,544 characters of frozen implementation. There are 11 actual React component implementations and seven distinct pure helpers; the two charts' originally duplicated numerical helpers share one implementation each. Their old call signatures remain connected by import aliases.

The new modules have explicit prop contracts (`ReactNode`, DOM `ComponentProps`, `CSSProperties`, typed event payloads, generic table rows/columns and option values). They use no `any`, `@ts-ignore`, `@ts-nocheck` or asserted generic object as a substitute for a real implementation. No runtime prop validation or coercion changes were introduced.

## Assembly and baseline protection

`baseline/frontend/migration/shared-ui-catalog.mjs` records the exact SHA-256 of each selected top-level declaration. `baseline/frontend/migration/shared-ui-seams.mjs` parses the active assembly and requires one exact matching declaration for each entry. A missing, changed or duplicate declaration fails the build. Only those declarations are removed; the existing page callers and all unrelated bytes remain identical. The adapter adds TypeScript imports under the existing names.

`test/fixtures/shared-ui-before-typescript.json` holds the complete original declarations for independent differential execution. Original `baseline/frontend/source/parts` and `baseline/frontend/source/local-overrides` were not edited. The established 618-part and pre-existing override hash tests continue to pass. `baseline/frontend/migration/build-inputs.mjs` now includes `src/components` in the production freshness fingerprint.

## Behavioral evidence

`test/shared-ui-migration.test.mjs` adds eight test groups:

- Exact 22-declaration extraction and byte equality everywhere outside the recorded boundaries.
- Rejection of altered, missing and duplicate declarations.
- Original/new React element type, key, prop and child ordering, plus actual server-rendered HTML.
- Input/select forwarding, false/zero conditional children and original unknown-tone behavior.
- Segmented selections, callback values, table row callback object identity, render order, row keys and empty/density variants.
- Metric grid column/tone mappings and empty/zero/false sublabels.
- SVG coordinates/path strings for empty, flat, negative, fractional and unusual dimension inputs.
- Supplier case/whitespace/search precedence, unchanged empty-query array identity and first-match selection; chart thresholds, negative rounding, non-finite numbers and small/large magnitudes.

Verification on 2026-10-30:

```sh
npm test
# 41 passed, 0 failed

npm run build
# strict TypeScript and Vite production build passed
# single JS and CSS bundle, freshness verified
# CSS equivalence: 1719 declarations, 58 @property registrations
```

The resulting CSS file remains `style-C6SLSmbP.css`. No package dependency was added. Browser E2E coverage for all page states and the remaining large stateful page components is not implied by these component equivalence checks. Later page and locale extraction is documented in `frontend-auth-pages.md` and `frontend-locale-settings.md`; route guards and overlays in `frontend-guards-overlays.md`. Other full pages, advanced interactive charts and the RE2 rule editor still require their own migration boundaries.
