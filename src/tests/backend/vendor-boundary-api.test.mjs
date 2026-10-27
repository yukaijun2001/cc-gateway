import assert from 'node:assert/strict';
import { handleExtendedAdminApi } from '../../backend/extended-api.mjs';
import { handleNewBuildApi } from '../../backend/new-build-api.mjs';

const collections = {
  users: [{ id: 'manager', username: 'manager' }],
  vendors: [{ id: 'child', username: 'child', parent_vendor_id: 'manager' }, { id: 'other', username: 'other', parent_vendor_id: 'elsewhere' }],
  oauthAccounts: [
    { id: 'own-account', owner_user_id: 'manager', provider: 'anthropic', auth_kind: 'oauth', status: 'active', cc_template_id: 'cc-imported', group_ids: ['group-wutong'] },
    { id: 'child-active', owner_user_id: 'child', provider: 'anthropic', auth_kind: 'oauth', status: 'active' },
    // The target only accepts a UUID detail segment for vendor callers; a
    // non-UUID segment is answered with "Not available for vendor accounts".
    { id: '6f6f0b2c-6d0f-4d0e-9b5e-3d9f7a1c0001', owner_user_id: 'child', provider: 'anthropic', auth_kind: 'oauth', status: 'active', deleted_at: '2026-10-20T00:00:00.000Z', created_at: '2026-10-19T16:00:00.000Z' },
    { id: '6f6f0b2c-6d0f-4d0e-9b5e-3d9f7a1c0002', owner_user_id: 'other', provider: 'anthropic', auth_kind: 'oauth', status: 'active', deleted_at: '2026-10-20T00:00:00.000Z' },
  ],
  logs: [], usage: [],
  groups: [{ id: 'group-wutong', name: 'wutong', is_default: false, vendor_assignable: true, cost_multiplier: '1.000' }],
  policyTemplates: [{ id: 'policy-default', name: 'default', is_default: true, group_ids: ['group-wutong'], rules: { hidden: true }, policy: { hidden: true }, account_options: { hidden: true } }],
  disguiseTemplates: [{ id: 'cc-imported', name: 'cc-2.1.280-405', description: 'Observed template summary', source: 'imported', source_ua: 'claude-cli/2.1.280 (external, cli)', is_default: true, tools_count: 11, system_blocks_count: 2, tls_profile_id: null }],
  outboundProxies: [],
};
const store = { collection: async name => collections[name] ?? [], get: async (name,id) => (collections[name] ?? []).find(row=>row.id===id) ?? null };
const user = { id:'manager',role:'vendor',vendor_role:'admin',can_view_account_policy:false };
const json = (_r,status,value) => ({status,value});
const error = (_r,status,code,message) => ({status,value:{code,message}});
const extended = async url => handleExtendedAdminApi({url:new URL(url),req:{method:'GET'},res:{},store,u:user,json,error,readJson:async()=>({}),text:()=>null});
const newer = async url => handleNewBuildApi({url:new URL(url),req:{method:'GET'},res:{},store,u:user,json,error,readJson:async()=>({})});

const paged=await extended('http://local/api/admin/oauth-accounts?page_mode=1&page=1&page_size=2&status=all');
assert.equal(paged.value.accounts.length,2);
assert.equal(paged.value.pagination.page_size,20);
assert.deepEqual(new Set(paged.value.accounts.map(row=>row.id)),new Set(['own-account','child-active']));
assert.equal(paged.value.summary.total_rows,2);
assert.equal(paged.value.account_policy_visible,false);
assert.equal(paged.value.accounts.find(row=>row.id==='own-account').stats.disguise.tools_count,11);
const unpaged=await extended('http://local/api/admin/oauth-accounts?status=all');
assert.equal(unpaged.value.accounts.length,2);
assert.equal('pagination' in unpaged.value,false);

const catalog=await extended('http://local/api/admin/cc-disguise-templates');
assert.equal(catalog.status,200);
assert.deepEqual(catalog.value.items,[{
  id:'cc-imported',name:'cc-2.1.280-405',description:'Observed template summary',
  source:'imported',source_ua:'claude-cli/2.1.280 (external, cli)',is_default:true,
  tools_count:11,system_blocks_count:2,tls_profile_id:null,
}]);
assert.equal((await extended('http://local/api/admin/cc-disguise-templates/cc-imported')).status,403);
const policyCatalog=await extended('http://local/api/admin/account-policy-templates');
assert.equal(policyCatalog.value.account_policy_visible,false);
assert.equal(policyCatalog.value.items[0].group_ids[0],'group-wutong');
assert.equal('rules' in policyCatalog.value.items[0],false);
assert.equal('policy' in policyCatalog.value.items[0],false);
assert.equal('account_options' in policyCatalog.value.items[0],false);

const archived=await newer('http://local/api/admin/archived-accounts?page=1&page_size=20');
assert.equal(archived.value.items.length,1);
assert.equal(archived.value.items[0].id,'6f6f0b2c-6d0f-4d0e-9b5e-3d9f7a1c0001');
assert.equal(archived.value.items[0].owner_user_id,'child');
assert.equal(archived.value.items[0].owner_name,'child');
assert.equal(archived.value.pagination.total_rows,1);
const owners=await newer('http://local/api/admin/archived-accounts/owners');
assert.deepEqual(owners.value.items,[{id:'child',username:'child'}]);
assert.equal((await newer('http://local/api/admin/archived-accounts/6f6f0b2c-6d0f-4d0e-9b5e-3d9f7a1c0001')).value.owner_user_id,'child');
assert.equal((await newer('http://local/api/admin/archived-accounts/6f6f0b2c-6d0f-4d0e-9b5e-3d9f7a1c0002')).status,404);
// Non-UUID and unknown-UUID detail paths keep the captured supplier replies.
assert.equal((await newer('http://local/api/admin/archived-accounts/child-account')).status,403);
assert.equal((await newer('http://local/api/admin/archived-accounts/00000000-0000-4000-8000-000000000000')).status,404);
console.log('vendor boundaries: PASS (own + direct-child scope, both account list modes, archive owner filtering/detail)');
