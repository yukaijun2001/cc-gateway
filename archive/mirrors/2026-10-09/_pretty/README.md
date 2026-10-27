# _pretty/ — beautified bundle coordinate system

Beautified with **js-beautify@1.15.1** (PINNED — a version bump shifts
line numbers and invalidates every recorded `file:line` provenance reference;
never regenerate with a different version).

Generated 2026-10-09T09:57:00.042Z by scripts/beautify-bundle.mjs.

| pretty file | source | source sha256 | tokens vs source | regenerate |
|---|---|---|---|---|
| index-BWX3RG5e.js | rebuild/mirror/assets/index-BWX3RG5e.js | `679916b6798181e6…` | equal | `npx -y js-beautify@1.15.1 --type js -f rebuild/mirror/assets/index-BWX3RG5e.js -o mirror/_pretty/index-BWX3RG5e.js` |

Token column: `equal` = safe to deliver these bytes (re-emit / slice); `DIFFER@n` = js-beautify
changed content (nested template literal) — COORDINATES ONLY, deliver from the minified original.

Rules:
- Files in _pretty/ are READ-ONLY reference material; never edit them.
- If a source bundle changes upstream (sha256 mismatch), re-mirror first,
  regenerate, and re-audit every line-number citation that pointed into it.
