# _pretty/ — beautified bundle coordinate system

Beautified with **js-beautify@1.15.1** (PINNED — a version bump shifts
line numbers and invalidates every recorded `file:line` provenance reference;
never regenerate with a different version).

Generated 2026-10-22T08:40:45.082Z by scripts/beautify-bundle.mjs.

| pretty file | source | source sha256 | tokens vs source | regenerate |
|---|---|---|---|---|
| index-CSkK2mlg.js | mirror/assets/index-CSkK2mlg.js | `4f88be2ed83ec3c1…` | equal | `npx -y js-beautify@1.15.1 --type js -f mirror/assets/index-CSkK2mlg.js -o mirror/_pretty/index-CSkK2mlg.js` |

Token column: `equal` = safe to deliver these bytes (re-emit / slice); `DIFFER@n` = js-beautify
changed content (nested template literal) — COORDINATES ONLY, deliver from the minified original.

Rules:
- Files in _pretty/ are READ-ONLY reference material; never edit them.
- If a source bundle changes upstream (sha256 mismatch), re-mirror first,
  regenerate, and re-audit every line-number citation that pointed into it.
