import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const directory = resolve(process.argv[2]);
const auth = await import(pathToFileURL(join(directory, 'console-auth.js')));
const { ConsoleSessions } = await import(pathToFileURL(join(directory, 'console-sessions.js')));
const env = { NODE_ENV: 'test', JWT_SECRET: randomUUID() + randomUUID() };
const user = { id: randomUUID(), username: 'build-check', role: 'user', status: 'active', permissions: [] };
const token = auth.signConsoleToken(user, { env });
assert.equal(auth.verifyConsoleToken(token, { env }).userId, user.id);
assert.throws(() => auth.verifyConsoleToken(token + 'tampered', { env }));
const hash = await auth.createPasswordHash('build-only-password');
assert.equal(await auth.checkPassword('build-only-password', hash), true);
assert.equal(await auth.checkPassword('wrong', hash), false);
let state = { users: [user], sessions: [] };
let transaction = Promise.resolve();
const repository = {
  async get(name, id) { return structuredClone(state[name].find(row => row.id === id)); },
  async find(name, filter) { return structuredClone(state[name].filter(filter)); },
  async insert(name, value) { state[name].push(structuredClone(value)); },
  async update(name, id, fn) { const index = state[name].findIndex(row => row.id === id); state[name][index] = fn(state[name][index]); },
  transact(fn) { const result = transaction.then(() => fn(state)); transaction = result.catch(() => {}); return result; },
};
const sessions = new ConsoleSessions(repository, { env, clock: Date.now, ttlMs: 60000 });
const first = await sessions.create(user.id);
const concurrent = await Promise.allSettled([sessions.refresh(first), sessions.refresh(first)]);
assert.equal(concurrent.filter(item => item.status === 'fulfilled').length, 1);
assert.equal(await sessions.resolve(first), null);
const next = concurrent.find(item => item.status === 'fulfilled').value;
assert.ok(await sessions.resolve(next));
await sessions.revoke(next);
assert.equal(await sessions.resolve(next), null);
const beforePromotion = await sessions.create(user.id);
const authenticatedBeforePromotion = structuredClone(user);
state.users[0].role = 'admin';
assert.equal(await sessions.resolve(beforePromotion), null);
await assert.rejects(sessions.create(user.id, 60000, authenticatedBeforePromotion));
const beforePasswordChange = await sessions.create(user.id);
state.users[0].password_hash = hash;
assert.equal(await sessions.resolve(beforePasswordChange), null);
const unbound = await sessions.create(user.id);
delete state.sessions.at(-1).auth_binding;
assert.equal(await sessions.resolve(unbound), null);
state.users[0].status = 'banned';
await assert.rejects(sessions.create(user.id));

// Negative release gate: changing either module must prevent loading/auth.
const tamper = join(directory, 'tamper-check');
await mkdir(tamper);
try {
  for (const target of ['console-auth.js', 'console-sessions.js']) {
    for (const name of ['console-auth.js', 'console-sessions.js']) await writeFile(join(tamper, name), await readFile(join(directory, name)));
    await writeFile(join(tamper, target), (await readFile(join(tamper, target), 'utf8')) + '\n// integrity probe\n');
    const url = pathToFileURL(join(tamper, 'console-auth.js')).href;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `const m=await import(${JSON.stringify(url)});m.signConsoleToken({id:'x',username:'x',role:'user'},{env:{NODE_ENV:'test',JWT_SECRET:'x'.repeat(48)}})`], { encoding: 'utf8', timeout: 10000 });
    assert.notEqual(result.status, 0, 'tampered authentication module must fail closed');
    assert.match(result.stderr, /integrity (binding mismatch|check failed)/);
  }
} finally { await rm(tamper, { recursive: true, force: true }); }
console.log('PASS hardened JWT/password/session lifecycle and two-module tamper rejection');
