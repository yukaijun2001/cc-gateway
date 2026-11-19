import { createHash } from 'node:crypto';
import type { BackendRepository } from '../services/backend-contracts.js';
import type { ExtendedContext, ExtendedRecord } from './extended-api-contracts.js';
import { canAccessConsole } from '../services/console-authorization.js';

const connections = new WeakMap<BackendRepository, Set<() => void>>();
const canViewReports = (user: ExtendedRecord) => canAccessConsole({role:user.role,vendor_role:user.vendor_role,
  permissions:Array.isArray(user.permissions)?user.permissions.filter((value):value is string=>typeof value==='string'):undefined});
const principal = (user: ExtendedRecord) => createHash('sha256').update(JSON.stringify([user.id, user.role, user.vendor_role,
  user.parent_vendor_id, user.agent_id, user.can_view_pool_accounts, user.can_view_account_policy, user.can_edit_account_policy,
  user.account_policy_access, user.permissions, user.status, user.deleted_at])).digest('hex');

/** Events carry no account data. Consumers re-read their currently authorized view. */
export function accountReportEvents(ctx: ExtendedContext): boolean {
  const { req, res, store, u, error } = ctx;
  if (!canViewReports(u)) { error(res, 403, 'forbidden', 'Account pool access is required'); return true; }
  if (!store.subscribeAccountReportSnapshots || !store.accountReportSnapshotStatus) {
    error(res, 503, 'account_reports_unavailable', 'Account report events are unavailable'); return true;
  }
  const identity = principal(u);
  let closed = false, checking = false, lastVersion: string | null = null;
  let unsubscribe = () => {};
  const active = connections.get(store) ?? new Set<() => void>();
  connections.set(store, active);
  const close = () => {
    if (closed) return;
    closed = true; clearInterval(timer); unsubscribe(); active.delete(close);
    if (!active.size) connections.delete(store);
    req.removeListener('aborted', close); res.removeListener('close', close); res.removeListener('error', close);
    if (!res.writableEnded) res.end();
  };
  const send = () => {
    if (closed || res.destroyed || res.writableEnded) return close();
    const status = store.accountReportSnapshotStatus!();
    const version = status.version ?? 'warming';
    if (version === lastVersion) return;
    lastVersion = version;
    if (!res.write(`event: account-report-update\ndata: ${JSON.stringify({ version, capturedAt: status.capturedAt })}\n\n`)) close();
  };
  const heartbeat = async () => {
    if (closed || checking) return;
    checking = true;
    try {
      if (ctx.revalidateAccountReportUser) {
        const current = await ctx.revalidateAccountReportUser();
        if (!current || !canViewReports(current) || principal(current) !== identity) return close();
      }
      if (!closed && !res.write(': heartbeat\n\n')) return close();
      send();
    } catch { close(); }
    finally { checking = false; }
  };
  const interval = ctx.accountReportEvents?.heartbeatMs;
  const timer = setInterval(() => { void heartbeat(); }, Number.isFinite(interval) && interval! > 0 ? interval : 15000);
  timer.unref();
  active.add(close);
  req.once('aborted', close); res.once('close', close); res.once('error', close);
  res.setTimeout(0);
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store',
    'x-accel-buffering': 'no', connection: 'keep-alive' });
  res.flushHeaders();
  unsubscribe = store.subscribeAccountReportSnapshots(send);
  send();
  return true;
}

export function closeAccountReportEvents(store: BackendRepository): void {
  for (const close of [...connections.get(store) ?? []]) close();
}
