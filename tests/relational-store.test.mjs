import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PostgresStore, createConfiguredStore } from '../server/compat/backend/adapters.mjs';
import { defaultUser, defaultGroup, defaultClient, defaultUsage, makeId, emptyState } from '../server/compat/backend/schema.mjs';
import { installBundledClientDefaults } from '../server/compat/backend/bundled-client-defaults.mjs';
import { ENTITIES, UUID_RE } from '../server/dist/db/entities.js';
import { createDatabasePool } from '../server/dist/db/pool.js';

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url);
// TEST_DATABASE_URL must point at an expendable database: only a randomly named
// schema is used and dropped. No production tables or existing schemas touched.
test('relational PostgreSQL roundtrip, UUIDs, credentials, rollback, concurrency, restart', { skip: !enabled }, async () => {
  const schema = `test_${randomUUID().replaceAll('-', '')}`;
  const control = createDatabasePool(url);
  await control.query(`CREATE SCHEMA "${schema}"`);
  const pool = () => createDatabasePool(url, { options: `-c search_path=${schema},public` });
  const store = new PostgresStore(null, { pool: pool() });
  const peer = new PostgresStore(null, { pool: pool() });
  try {
    await Promise.all([store.init(),peer.init()]);
    const generated = (await store.pool.query("SELECT data_type FROM information_schema.columns WHERE table_schema=$1 AND table_name='users' AND column_name='id'",[schema])).rows[0];
    assert.equal(generated.data_type, 'uuid');
    assert.equal((await store.pool.query("SELECT to_regclass('backend_state') AS name")).rows[0].name,null);
    assert.equal((await store.pool.query('SELECT count(*)::int AS n FROM schema_migrations')).rows[0].n,2);
    const user = defaultUser({ username: 'relational-test', email: 'relational@test.invalid', password_hash: '$2b$test', discount_rate: '0.50' });
    const group = defaultGroup({cost_multiplier:'0.500'});
    const apiKey = defaultClient({owner_user_id:user.id,group_id:group.id,spend_usd:0});
    const accountId = makeId();
    await store.transact(state => {
      state.users.push(user); state.groups.push(group); state.clients.push(apiKey);
      installBundledClientDefaults(state);
      state.oauthAccounts.push({id:accountId,owner_user_id:user.id,group_ids:[group.id],group_id:group.id,cc_template_id:state.disguiseTemplates[0].id,tls_profile_id:state.tlsProfiles[0].id,access_token_enc:'v1.encrypted-test-value',refresh_token_enc:'v1.encrypted-refresh',usage_windows:{seven_day:{utilization:5}},status:'active'});
      state.monitoring_alert_rules = [{id:makeId(),name:'test',enabled:true,threshold:1}];
      state.monitoring_alert_channels = [{id:makeId(),name:'email',type:'email',enabled:true}];
    });
    assert.equal((await store.get('users',user.id)).discount_rate,'0.50');
    assert.equal((await store.get('groups',group.id)).cost_multiplier,'0.500');
    for (const value of ['+000.5000', '.5', '5.', '-0.00', '1.2345678901234567890123456789', '0012.3400e-2', '5E+03', ' 0.50 ']) {
      await store.update('users', user.id, row => ({ ...row, discount_rate: value }));
      assert.equal((await peer.get('users', user.id)).discount_rate, value);
    }
    await store.update('users', user.id, row => ({ ...row, discount_rate: 0.5 }));
    assert.equal((await peer.get('users', user.id)).discount_rate, 0.5);
    assert.deepEqual((await store.get('oauthAccounts',accountId)).group_ids,[group.id]);
    assert.equal((await peer.get('oauthAccounts',accountId)).access_token_enc,'v1.encrypted-test-value');
    assert.equal((await store.pool.query('SELECT access_token_enc FROM oauth_credentials WHERE account_id=$1',[accountId])).rows[0].access_token_enc,'v1.encrypted-test-value');
    assert.equal((await store.pool.query('SELECT extras FROM oauth_accounts WHERE id=$1',[accountId])).rows[0].extras.access_token_enc,undefined);
    const snapshot = await store.read();
    await assert.rejects(store.transact(state=>{state.clients[0].spend_usd=99;throw new Error('rollback');}),/rollback/);
    assert.equal((await peer.get('clients',apiKey.id)).spend_usd,0);
    await assert.rejects(store.insert('clients',defaultClient({id:'not-a-uuid'})),e=>e.code==='invalid_record');
    assert.equal((await store.collection('clients')).length,1);
    await Promise.all(Array.from({length:12},(_,i)=>(i%2?store:peer).transact(state=>{state.clients[0].spend_usd+=0.25;state.usage.push(defaultUsage({client_id:apiKey.id,user_id:user.id,oauth_account_id:accountId,spend_usd:0.25,cache_read_input_tokens:25}));})));
    assert.equal((await store.get('clients',apiKey.id)).spend_usd,3);
    assert.equal((await store.collection('usage')).length,12);
    assert.equal((await store.pool.query('SELECT sum(spend_usd)::text AS spend FROM usage_records')).rows[0].spend,'3.00');
    // Historical accounting is immutable even when a disabled account is purged.
    await store.remove('oauthAccounts',accountId);
    assert.equal((await store.pool.query('SELECT count(*)::int AS n FROM oauth_credentials')).rows[0].n,0);
    assert.equal((await store.collection('usage')).length,12);
    assert.equal((await peer.collection('monitoring_alert_rules')).length,1);
    await peer.close();
    const restarted = new PostgresStore(null,{pool:pool()});
    try {await restarted.init(); assert.equal((await restarted.get('clients',apiKey.id)).spend_usd,3); assert.equal((await restarted.collection('tlsProfiles')).length,snapshot.tlsProfiles.length);} finally {await restarted.close();}
  } finally {await store.close(); await peer.close(); await control.query(`DROP SCHEMA "${schema}" CASCADE`); await control.end();}
});

test('all domain collections mapped; generated business identifiers are UUID v4', () => {
  for(const key of Object.keys(emptyState()).filter(k=>!['schema_version','created_at','updated_at'].includes(k))) assert.ok(ENTITIES[key],key);
  for(const prefix of ['usr_','grp_','oa_','price_']) assert.match(makeId(prefix),UUID_RE);
  assert.throws(()=>createConfiguredStore({env:{NODE_ENV:'production',STORAGE_BACKEND:'json'}}),/Production requires PostgreSQL/);
});

test('every relational codec preserves the original JSON field types and optional values', { skip: !enabled }, async () => {
  const schema = `codec_${randomUUID().replaceAll('-', '')}`;
  const control = createDatabasePool(url);
  await control.query(`CREATE SCHEMA "${schema}"`);
  const store = new PostgresStore(null, { pool: createDatabasePool(url, { options: `-c search_path=${schema},public` }) });
  try {
    await store.init();
    const unknown = randomUUID();
    const payloads = [
      { id: randomUUID() },
      { id: randomUUID(), created_at: null, updated_at: null, enabled: null, group_ids: null, token_revision: null, usage_windows: null, access_token_enc: null },
      { id: randomUUID(), created_at: '2026-10-29T10:00:00.000Z', enabled: false, token_revision: 0, group_ids: [], usage_windows: { nested: [false, 0, '', null] } },
      { id: randomUUID(), created_at: '2026-10-29T18:00:00+08:00', updated_at: '2026-10-29', enabled: 'false', token_revision: '00042', owner_user_id: unknown, group_ids: [unknown], usage_windows: { extra: { values: [1, 2] } } },
      { id: randomUUID(), created_at: 0, updated_at: '', enabled: 0, token_revision: '9223372036854775807', owner_user_id: unknown.toUpperCase(), group_ids: [unknown, unknown], name: { original: 'object' }, usage_windows: ['array', null] },
      { id: randomUUID(), enabled: true, token_revision: '9223372036854775808', owner_user_id: 'legacy-reference', group_ids: [null, unknown], access_token_enc: { legacy: true }, custom_extension: { n: 0, flag: false, text: '', values: [] } },
    ];
    await store.transact(state => { state.oauthAccounts.push(...payloads); });
    for (const payload of payloads) {
      assert.deepEqual(await store.get('oauthAccounts', payload.id), JSON.parse(JSON.stringify(payload)));
    }
    // Ordinary fields use SQL columns; only noncanonical exceptions use extras.
    const regular = (await store.pool.query('SELECT enabled, token_revision, extras FROM oauth_accounts WHERE id=$1', [payloads[2].id])).rows[0];
    assert.equal(regular.enabled, false);
    assert.equal(regular.token_revision, '0');
    assert.equal(regular.extras.enabled, undefined);
    const unusual = (await store.pool.query('SELECT created_at, enabled, extras FROM oauth_accounts WHERE id=$1', [payloads[3].id])).rows[0];
    assert.equal(unusual.created_at, null);
    assert.equal(unusual.enabled, null);
    assert.equal(unusual.extras.created_at, payloads[3].created_at);
    assert.equal(unusual.extras.enabled, 'false');
    await store.update('oauthAccounts', payloads[3].id, row => ({ ...row, created_at: '2026-10-29T10:00:00.000Z', enabled: true, group_ids: [] }));
    const normalized = await store.get('oauthAccounts', payloads[3].id);
    assert.equal(normalized.created_at, '2026-10-29T10:00:00.000Z');
    assert.equal(normalized.enabled, true);
    assert.deepEqual(normalized.group_ids, []);
    const fresh = (await store.pool.query('SELECT extras FROM oauth_accounts WHERE id=$1', [payloads[3].id])).rows[0].extras;
    assert.equal(fresh.created_at, undefined);
    assert.equal(fresh.enabled, undefined);
  } finally {
    await store.close();
    await control.query(`DROP SCHEMA "${schema}" CASCADE`);
    await control.end();
  }
});
