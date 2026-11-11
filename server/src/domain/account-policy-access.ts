import type { BackendRecord } from '../services/backend-contracts.js';

export type AccountPolicyAccess = 'hidden' | 'view' | 'edit';
const levels: AccountPolicyAccess[] = ['hidden', 'view', 'edit'];
export const accountPolicyRank = (value: unknown) => levels.indexOf(value as AccountPolicyAccess);
export function defaultAccountPolicy(settings: BackendRecord[] = []): AccountPolicyAccess {
  const configured = settings.find(row => row.key === 'vendor_account_policy_access')?.value;
  return levels[accountPolicyRank(configured)] ?? 'hidden';
}

interface EffectivePolicy {
  access: AccountPolicyAccess;
  delegate: boolean;
}
interface EffectivePolicyFields {
  effective_account_policy_access?: AccountPolicyAccess;
  can_view_account_policy?: boolean;
  can_edit_account_policy?: boolean;
  can_delegate_account_policy?: boolean;
}
interface PolicyStore { collection?(name: string): Promise<BackendRecord[]> }

const policyInputFields = new Set([
  'account_type', 'weight', 'priority', 'max_rpm', 'max_tpm', 'max_concurrent', 'max_concurrency',
  'max_sessions', 'session_ttl_seconds', 'request_timeout_seconds', 'cooldown_seconds', 'max_retries',
  'max_daily_req', 'max_daily_tok', 'max_daily_cost', 'policy', 'account_policy', 'options', 'account_options',
]);

export function accountPolicyWriteError(user: BackendRecord, forbiddenFields: string[] = []) {
  return {
    error: user.can_view_account_policy === true ? 'account_policy_read_only' : 'account_policy_hidden',
    message: user.can_view_account_policy === true ? '账号策略仅允许查看，不能修改' : '管理员已关闭供应商查看和修改账号策略',
    ...(forbiddenFields.length ? { forbidden_fields: forbiddenFields } : {}),
  };
}

/** Template selection and onboarding remain available. Only caller-supplied
 * overrides need edit access, before any credential exchange or persistence. */
export function accountPolicyInputError(user: BackendRecord | null | undefined, input: BackendRecord) {
  if (user?.role !== 'vendor' || user.can_edit_account_policy === true || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  const fields = Object.keys(input).filter(key => policyInputFields.has(key) && input[key] !== undefined);
  return fields.length ? accountPolicyWriteError(user, fields) : null;
}

/** Explicit grants are capped by every current ancestor. Persisted derived
 * booleans/DTOs are never authority: old sessions and imported rows may be stale.
 * Missing, disabled or cyclic ancestors fail closed without rewriting data. */
export function effectiveAccountPolicy(subject: BackendRecord, identities: BackendRecord[] = [], defaultAccess: AccountPolicyAccess = 'hidden'): EffectivePolicy {
  const records = new Map(identities.filter(row => row.id).map(row => [row.id, row]));
  if (subject.id) records.set(subject.id, subject);
  const visit = (row: BackendRecord, path: Set<unknown>): EffectivePolicy => {
    const hidden: EffectivePolicy = { access: 'hidden', delegate: false };
    if (row.deleted_at || row.status && row.status !== 'active') return hidden;
    if (row.role === 'admin') return { access: 'edit', delegate: true };
    if (row.role !== 'vendor' || path.has(row.id)) return hidden;
    const nextPath = new Set(path).add(row.id);
    const parents: EffectivePolicy[] = [];
    for (const [key, role] of [['parent_vendor_id', 'admin'], ['agent_id', 'agent']] as const) {
      if (!row[key]) continue;
      const parent = records.get(row[key]);
      if (!parent || parent.role !== 'vendor' || parent.vendor_role !== role) return hidden;
      parents.push(visit(parent, nextPath));
    }
    const explicit = row.account_policy_access;
    let rank = explicit == null
      ? accountPolicyRank(parents.length ? parents[0]!.access : defaultAccess)
      : Math.max(0, accountPolicyRank(explicit));
    for (const parent of parents) rank = Math.min(rank, accountPolicyRank(parent.access));
    const access = levels[rank] ?? 'hidden';
    // The configured switch is authoritative when present; never let a stale
    // can_delegate flag revive a revoked grant.
    const granted = Object.hasOwn(row, 'account_policy_delegate')
      ? row.account_policy_delegate === true : row.can_delegate_account_policy === true;
    return { access, delegate: granted && access !== 'hidden'
      && ['agent', 'admin'].includes(String(row.vendor_role)) && parents.every(parent => parent.delegate) };
  };
  return visit(subject, new Set());
}

export function withEffectiveAccountPolicy<T extends BackendRecord>(subject: T, identities: BackendRecord[] = [], defaultAccess: AccountPolicyAccess = 'hidden'): T & EffectivePolicyFields {
  if (subject.role !== 'vendor') return subject;
  const { access, delegate } = effectiveAccountPolicy(subject, identities, defaultAccess);
  return { ...subject, effective_account_policy_access: access,
    can_view_account_policy: access !== 'hidden', can_edit_account_policy: access === 'edit',
    can_delegate_account_policy: delegate };
}

/** Resolve from live rows, so stale JWT/principal/compatibility flags cannot
 * regrant a permission after an ancestor changes it. */
export async function resolveAccountPolicyUser<T extends BackendRecord>(store: PolicyStore, subject: T): Promise<T> {
  if (subject.role !== 'vendor') return subject;
  const [vendors, users, settings] = typeof store.collection === 'function'
    ? await Promise.all([store.collection('vendors'), store.collection('users'), store.collection('settings')]) : [[], [], []];
  const stored = users.find(row => row.id === subject.id) ?? vendors.find(row => row.id === subject.id);
  return withEffectiveAccountPolicy({ ...subject, ...stored }, [...vendors, ...users], defaultAccountPolicy(settings));
}
