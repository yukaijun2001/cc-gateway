import { createHash, randomUUID } from 'node:crypto';
import type { GatewayLease, GatewayRecord, GatewayRow, GatewaySession, GatewaySessionEvent } from './claude-gateway-contracts.js';
import { DEFAULT_ACCOUNT_POLICY } from './account-policy-templates.js';

// Request leases control in-flight concurrency. Sessions survive their leases
// until the configured idle TTL or an idle-slot eviction; never conflate them.
export const SESSION_HISTORY_LIMIT = 200;
const TRACKING_LIMIT = 1000;
const positiveInt = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : fallback;
};
const policy = (account: GatewayRow): GatewayRecord => account.policy && typeof account.policy === 'object' ? account.policy as GatewayRecord : {};
function capacity(account: GatewayRow) {
  const configured = account.max_sessions ?? policy(account).max_sessions;
  // Zero explicitly selects shared scheduling. Unconfigured legacy accounts
  // keep shared capacity, with a bounded internal tracking set.
  return configured !== null && configured !== undefined && configured !== '' && Number(configured) === 0
    ? 0 : Math.min(TRACKING_LIMIT, positiveInt(configured, TRACKING_LIMIT));
}
function ttlMs(account: GatewayRow) {
  return Math.min(30 * 86400, positiveInt(account.session_ttl_seconds ?? policy(account).session_ttl_seconds, DEFAULT_ACCOUNT_POLICY.session_ttl_seconds)) * 1000;
}
export function liveGatewayLeases(account: GatewayRow, now = Date.now()): GatewayLease[] {
  return (Array.isArray(account.gateway_leases) ? account.gateway_leases : [])
    .filter(lease => Boolean(lease?.id) && Number(lease.expires_at) > now);
}
export function liveGatewaySessions(account: GatewayRow, now = Date.now()): GatewaySession[] {
  const active = new Set(liveGatewayLeases(account, now).map(lease => lease.session_slot_id));
  return (Array.isArray(account.gateway_sessions) ? account.gateway_sessions : [])
    .filter(session => session?.id && Number.isSafeInteger(session.slot_index) && session.slot_index > 0
      && (Number(session.expires_at) > now || active.has(session.id)));
}
function sessionKey(client: GatewayRecord, sessionId: string) {
  return createHash('sha256').update(JSON.stringify([String(client.id), sessionId])).digest('hex');
}
function upstreamSessionId(account: GatewayRow, key: string) {
  // Stable per account + authenticated API-key identity + caller session. Two
  // clients supplying the same session ID must never share an upstream ID,
  // including after expiration/restart. No API-key material is used here.
  const hex = createHash('sha256').update(JSON.stringify([account.id, key])).digest('hex').slice(0, 32).split('');
  hex[12] = '8'; hex[16] = ((parseInt(hex[16]!, 16) & 3) | 8).toString(16);
  const value = hex.join('');
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}
function clientName(client: GatewayRecord) {
  const name = typeof client.name === 'string' ? client.name.trim().slice(0, 160) : '';
  return name || `auto:${createHash('sha256').update(String(client.id)).digest('hex').slice(0, 16)}`;
}
function appendEvent(account: GatewayRow, session: GatewaySession, action: GatewaySessionEvent['action'], now: number, extra: Partial<GatewaySessionEvent> = {}) {
  const event: GatewaySessionEvent = { slot_index: session.slot_index, derived_session_id: session.derived_session_id,
    created_at: new Date(now).toISOString(), action, client_name: session.client_name ?? null, ...extra };
  account.session_history = [event, ...(Array.isArray(account.session_history) ? account.session_history : [])].slice(0, SESSION_HISTORY_LIMIT);
}

/** Run only inside the store's read-modify-write boundary. Legacy leases have
 * no trustworthy client identity: adopt their real metadata, never invent it. */
export function prepareGatewaySessions(account: GatewayRow, now = Date.now()) {
  account.gateway_leases = liveGatewayLeases(account, now);
  const live = liveGatewaySessions(account, now);
  const liveIds = new Set(live.map(session => session.id));
  for (const session of Array.isArray(account.gateway_sessions) ? account.gateway_sessions : []) {
    if (session?.id && !liveIds.has(session.id)) appendEvent(account, session, 'expired', now);
  }
  account.gateway_sessions = live;
  if (capacity(account) === 0) {
    const busy = new Set(account.gateway_leases.map(lease => lease.session_slot_id));
    for (const session of [...live]) if (!busy.has(session.id)) {
      appendEvent(account, session, 'evicted', now);
      live.splice(live.indexOf(session), 1);
    }
    account.active_concurrency = account.gateway_leases.length; return;
  }
  const indices = new Set(live.map(session => session.slot_index));
  for (const lease of account.gateway_leases) {
    if (lease.session_slot_id && liveIds.has(lease.session_slot_id)) continue;
    let index = 1; while (indices.has(index)) index++;
    const session: GatewaySession = { id: randomUUID(), slot_index: index,
      derived_session_id: lease.derived_session_id || randomUUID(), reuse_count: lease.reuse_count || 0,
      bound_clients: Array.isArray(lease.bound_clients) ? lease.bound_clients.filter(value => typeof value === 'string') : [],
      created_at: lease.created_at ?? null, last_used_at: lease.last_used_at ?? null, expires_at: Number(lease.expires_at) };
    live.push(session); liveIds.add(session.id); indices.add(index);
    lease.session_slot_id = session.id;
  }
  // Lowering a policy cap must not kill active requests or leave an
  // indefinitely oversized idle pool. Retain each surviving stable index.
  const busy = new Set(account.gateway_leases.map(lease => lease.session_slot_id));
  const idle = live.filter(session => !busy.has(session.id)).sort(oldestFirst);
  while (live.length > capacity(account) && idle.length) {
    const expiredByPolicy = idle.shift()!;
    appendEvent(account, expiredByPolicy, 'evicted', now);
    live.splice(live.indexOf(expiredByPolicy), 1);
  }
  account.active_concurrency = account.gateway_leases.length;
}

function oldestFirst(a: GatewaySession, b: GatewaySession) {
  return (Date.parse(a.last_used_at || '') || 0) - (Date.parse(b.last_used_at || '') || 0) || a.slot_index - b.slot_index;
}

export function gatewaySessionCapacity(account: GatewayRow, client: GatewayRecord, sessionId: string, now = Date.now()) {
  if (!client.id || capacity(account) === 0) return { available: true, existing: false };
  const sessions = liveGatewaySessions(account, now);
  const existing = sessions.some(session => session.session_key === sessionKey(client, sessionId));
  const busy = new Set(liveGatewayLeases(account, now).map(lease => lease.session_slot_id));
  return { existing, available: existing || sessions.length < capacity(account) || sessions.some(session => !busy.has(session.id)) };
}

/** Attach an already-admitted request to a session. Capacity decisions and
 * writes are atomic with lease acquisition in production's Postgres store. */
export function acquireGatewaySession(account: GatewayRow, client: GatewayRecord, callerSessionId: string, leaseExpiresAt: number, now = Date.now()): GatewayLease {
  const timestamp = new Date(now).toISOString();
  const lease: GatewayLease = { id: randomUUID(), derived_session_id: callerSessionId || randomUUID(),
    created_at: timestamp, last_used_at: timestamp, reuse_count: 0, expires_at: leaseExpiresAt };
  if (!client.id) return lease;
  const key = sessionKey(client, callerSessionId);
  lease.derived_session_id = upstreamSessionId(account, key);
  lease.bound_clients = [clientName(client)];
  if (capacity(account) === 0) return lease;
  const sessions = account.gateway_sessions ||= [];
  const busy = new Set(liveGatewayLeases(account, now).map(value => value.session_slot_id));
  let session = sessions.find(value => value.session_key === key);
  if (session) {
    session.reuse_count += 1;
    session.client_name = clientName(client); session.bound_clients = [session.client_name];
    appendEvent(account, session, 'reused', now, { reuse_number: session.reuse_count });
  } else {
    let index = 1;
    const occupied = new Set(sessions.map(value => value.slot_index));
    while (occupied.has(index)) index++;
    if (sessions.length >= capacity(account)) {
      const oldestIdle = sessions.filter(value => !busy.has(value.id)).sort(oldestFirst)[0];
      if (!oldestIdle) throw new Error('session_slots_full');
      index = oldestIdle.slot_index;
      appendEvent(account, oldestIdle, 'evicted', now, { client_name: clientName(client), evicted_client: oldestIdle.client_name ?? undefined,
        reuse_number: oldestIdle.reuse_count, idle_duration_ms: Math.max(0, now - (Date.parse(oldestIdle.last_used_at || '') || now)) });
      sessions.splice(sessions.indexOf(oldestIdle), 1);
    }
    session = { id: randomUUID(), slot_index: index, session_key: key, client_id: String(client.id), client_name: clientName(client),
      derived_session_id: lease.derived_session_id, created_at: timestamp, last_used_at: timestamp, reuse_count: 0,
      bound_clients: [clientName(client)], expires_at: now + ttlMs(account) };
    sessions.push(session);
    appendEvent(account, session, 'bound', now);
  }
  session.last_used_at = timestamp; session.expires_at = now + ttlMs(account);
  lease.session_slot_id = session.id; lease.derived_session_id = session.derived_session_id; lease.reuse_count = session.reuse_count;
  return lease;
}

export function releaseGatewaySession(account: GatewayRow, leaseId: string, now = Date.now()) {
  // Another request may have reaped this lease after a replica failure.
  const released = (Array.isArray(account.gateway_leases) ? account.gateway_leases : []).find(lease => lease.id === leaseId);
  const leases = liveGatewayLeases(account, now).filter(lease => lease.id !== leaseId);
  account.gateway_leases = leases; account.active_concurrency = leases.length;
  const session = account.gateway_sessions?.find(value => value.id === released?.session_slot_id);
  if (released && session && !leases.some(lease => lease.session_slot_id === session.id)) {
    session.last_used_at = new Date(now).toISOString(); session.expires_at = now + ttlMs(account);
    appendEvent(account, session, 'idle', now);
  }
}
