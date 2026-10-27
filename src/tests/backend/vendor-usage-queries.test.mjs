import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { JsonStore } from '../../backend/store.mjs';
import { handleVendorUsageQueries } from '../../backend/vendor-usage-queries.mjs';

const root = await mkdtemp(path.join(tmpdir(), 'vendor-query-'));
const file = path.join(root, 'state.json');
const store = new JsonStore(file);
const timestamp = '2026-10-21T16:30:00.000Z';
const manager = { id: 'manager', role: 'vendor', vendor_role: 'admin' };
const admin = { id: 'admin', role: 'admin' };
async function invoke({ method, tail = [], query = '', body = {}, user = manager, repository = store }) {
  const url = new URL(`http://local/admin/vendor-usage/queries${tail.length ? `/${tail.join('/')}` : ''}${query}`);
  return handleVendorUsageQueries({ req: { method }, res: {}, url, store: repository, u: user,
    json: (_r, status, value) => ({ status, value }),
    error: (_r, status, code, message) => ({ status, value: { code, message } }), readJson: async () => body }, tail);
}
async function poll(id, options = {}) {
  for (let index = 0; index < 150; index++) {
    const response = await invoke({ method: 'GET', tail: [id], ...options });
    if (!['queued', 'running'].includes(response.value.task?.status)) return response;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  throw Error(`Query did not finish: ${id}`);
}
const input = { since: '2026-10-21T00:00:00.000Z', until: '2026-10-22T23:59:59.000Z', granularity: 'day' };
try {
  await store.init();
  await store.transact(state => {
    state.vendors = [{ id: 'child', parent_vendor_id: 'manager' }, { id: 'other', parent_vendor_id: 'other-manager' }];
    state.oauthAccounts = Array.from({ length: 101 }, (_, index) => ({ id: `acct-${String(index).padStart(3, '0')}`, name: `Account ${index}`, owner_user_id: 'child' }));
    state.oauthAccounts.push({ id: 'other-acct', owner_user_id: 'other' });
    state.logs = state.oauthAccounts.map((account, index) => ({ id: `log-${index}`, trace_id: `trace-${index}`, account_id: account.id, user_id: 'unrelated-client-owner', created_at: timestamp, request_model: index % 2 ? 'claude-sonnet' : 'claude-opus', total_tokens: index === 101 ? 999 : 12, cost_usd: index === 101 ? 99 : 0.25 }));
    state.usage = [{ ...state.logs[0], id: 'duplicate-usage' }];
  });
  const submitted = await invoke({ method: 'POST', body: input });
  assert.equal(submitted.status, 202);
  assert.deepEqual(Object.keys(submitted.value), ['task']);
  const task = submitted.value.task;
  assert.equal(task.status, 'queued');
  assert.match(task.id, /^[a-f\d-]{36}$/);
  assert.equal(task.started_at, null);
  assert.equal(task.completed_at, null);
  assert.equal(task.error, null);
  assert.deepEqual(task.input, input);
  assert.equal(Date.parse(task.expires_at) - Date.parse(task.created_at), 86400000);
  assert.equal('owner_user_id' in task, false);
  const conflict = await invoke({ method: 'POST', body: input });
  assert.equal(conflict.status, 409);
  assert.deepEqual(conflict.value, { error: '已有查询任务，请等待完成或先取消', task_id: task.id });
  const completed = await poll(task.id);
  assert.equal(completed.value.task.status, 'succeeded');
  assert.deepEqual(completed.value.result.totals, { requests: 101, tokens: '1212', cost: '25.25', model_usage: { opus: 12.75, fable: 0 } });
  assert.equal(completed.value.result.bucket_count, 1);
  assert.equal(completed.value.result.days[0].day, '2026-10-22');
  assert.equal(completed.value.result.account_count, 101);
  assert.equal(completed.value.result.accounts.length, 100);
  const second = await invoke({ method: 'GET', tail: [task.id], query: '?page=1&account_page=2' });
  assert.equal(second.value.result.accounts.length, 1);
  assert.equal(second.value.result.accounts[0].account_id, 'acct-100');
  assert.equal((await invoke({ method: 'GET', tail: [task.id], query: '?page=0' })).value.error, '页码无效');
  assert.equal((await invoke({ method: 'DELETE', tail: [task.id] })).value.cancelled, false);
  // Target parity (2026-10-25): an unknown or foreign task id is 404 for every
  // role; only the bare collection listing answers 403 for vendors.
  assert.equal((await invoke({ method: 'GET', tail: ['missing'] })).status, 404);
  assert.equal((await invoke({ method: 'GET', tail: [task.id], user: { id: 'other', role: 'vendor' } })).status, 404);
  assert.equal((await invoke({ method: 'GET', tail: [] })).status, 403);
  assert.equal((await invoke({ method: 'POST', body: { ...input, owner_user_id: 'other' } })).status, 403);
  assert.equal((await invoke({ method: 'POST', body: { since: 'invalid', until: 'invalid', granularity: 'invalid' } })).value.error, '统计粒度须为按天、按小时或按分钟');
  assert.equal((await invoke({ method: 'POST', body: { since: 'invalid', until: input.until } })).value.error, '请填写有效的开始时间和结束时间');
  const reversed = await invoke({ method: 'POST', body: { ...input, since: input.until, until: input.since } });
  assert.deepEqual(reversed.value.task.input, input);
  assert.equal((await invoke({ method: 'DELETE', tail: [reversed.value.task.id] })).value.cancelled, true);
  await new Promise(resolve => setTimeout(resolve, 70));
  assert.equal((await invoke({ method: 'GET', tail: [reversed.value.task.id] })).value.task.status, 'cancelled');

  await store.transact(state => {
    state.logs = [
      { id: 'precise1', trace_id: 'p1', account_id: 'acct-000', created_at: timestamp, cost_usd: '0.100000000000000001', total_tokens: '9007199254740993' },
      { id: 'precise2', trace_id: 'p2', account_id: 'acct-000', created_at: timestamp, cost_usd: '0.2', total_tokens: '7' },
    ];
    state.usage = [];
  });
  for (const [granularity, label] of [['hour', '2026-10-22T00:00:00+08:00'], ['minute', '2026-10-22T00:30:00+08:00']]) {
    const created = await invoke({ method: 'POST', body: { ...input, granularity } });
    const result = (await poll(created.value.task.id)).value.result;
    assert.equal(result.totals.cost, '0.300000000000000001');
    assert.equal(result.totals.tokens, '9007199254741000');
    assert.equal(result.days[0].day, label);
  }
  const restoredId = 'restored-task';
  await store.insert('vendorUsageQueries', { ...task, id: restoredId, owner_user_id: manager.id, actor_role: 'vendor', actor_vendor_role: 'admin', status: 'running' });
  const reopened = new JsonStore(file);
  await reopened.init();
  assert.equal((await poll(restoredId, { repository: reopened })).value.task.status, 'succeeded');
  await store.insert('vendorUsageQueries', { ...task, id: 'expired-task', owner_user_id: admin.id, actor_role: 'admin', status: 'queued', created_at: '2000-01-01T00:00:00.000Z' });
  assert.equal((await invoke({ method: 'GET', tail: ['expired-task'], user: admin })).status, 404);
  assert.equal(await store.get('vendorUsageQueries', 'expired-task'), null);
  console.log('vendor usage queries: PASS (queued/result DTO, conflict, cancel, recovery, expiry, owner isolation, exact decimals, Shanghai buckets and 101-account pagination)');
} finally {
  await rm(root, { recursive: true, force: true });
}
