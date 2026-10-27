import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Keep this contract test tied to the active detail slice. Older builds used a
// separate MQ detail component; the current build exposes GZ in 262-GZ.js.
const source = await readFile(new URL('../../source/parts/262-GZ.js', import.meta.url), 'utf8');

assert.match(source, /function GZ\(\{/);
assert.match(source, /Q\(`\/admin\/oauth-accounts\/\$\{g\.account\.id\}`,[\s\S]*?method: "PATCH"/,
  'account detail saves through the account PATCH endpoint');
assert.match(source, /await mt\(\), a\(\), S\(\{[\s\S]*?scope: "policy"/,
  'policy save reloads detail data and notifies the account list');
assert.match(source, /async function rt\(\)[\s\S]*?\/admin\/oauth-accounts\/\$\{g\.account\.id\}\/disguise-template[\s\S]*?method: "DELETE"/,
  'unbind uses the current disguise-template DELETE endpoint');
assert.match(source, /await Q\(`\/admin\/oauth-accounts\/\$\{g\.account\.id\}\/disguise-template`[\s\S]*?\), dt\(null\), H\("disguise"\)/,
  'unbind clears the loaded template and returns to the disguise tab');
assert.match(source, /L === "slots" && Qe === null[\s\S]*?\/admin\/oauth-accounts\/\$\{e\}\/session-slots/,
  'opening the slots tab loads session slot state lazily');
assert.match(source, /L === "disguise"[\s\S]*?\/admin\/oauth-accounts\/\$\{e\}\/disguise-status/,
  'opening the disguise tab loads binding state lazily');

console.log('PASS: current account detail component saves policy, unbinds templates, and lazily loads slots/disguise state');
