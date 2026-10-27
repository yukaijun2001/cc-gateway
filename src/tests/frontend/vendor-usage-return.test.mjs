import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const page = await readFile(new URL('../../source/parts/612-Sbe.js', import.meta.url), 'utf8');
const routes = await readFile(new URL('../../source/parts/081-Nk.js', import.meta.url), 'utf8');

assert.match(page, /function Sbe\(\)/);
assert.match(page, /onClick: \(\) => s\(CK\(i\.toString\(\)\)\)/,
  'vendor usage return control must use the shared route helper');
assert.match(page, /children: "返回"/);

// Resolve the active route helper instead of asserting the removed accounts
// route from the older console bundle.
const context = vm.createContext({URLSearchParams, ox: [10, 20, 50, 100], kk: ['all']});
vm.runInContext(routes, context);
assert.equal(vm.runInContext('CK("")', context), '/admin/vendors',
  'vendor usage return route must point to the current vendor list');
assert.equal(vm.runInContext('CK("?page=2&page_size=20")', context), '/admin/vendors?page=2',
  'vendor usage return must preserve the shared vendor-list query contract');

console.log('vendor usage return: PASS');
