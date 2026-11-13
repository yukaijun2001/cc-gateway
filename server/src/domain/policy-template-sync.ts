import { isDeepStrictEqual } from 'node:util';
import { ACCOUNT_POLICY_FIELDS, normalizeAccountOptions, normalizeAccountPolicy, templateInput } from './account-policy-templates.js';

type Row = Record<string, unknown>;
export interface PolicyTemplateState { policyTemplates: Row[]; oauthAccounts: Row[]; onboardingQueue?: Row[] }
const object = (value: unknown): value is Row => value !== null && typeof value === 'object' && !Array.isArray(value);
const live = (row: Row) => !row.deleted_at && row.status !== 'deleted';

/** Only strategy values are synchronized. Assignment, credentials, runtime
 * leases, enabled/status and historical usage stay account-owned. */
export function policyTemplateAccountValues(template: Row): Row {
  const policy = normalizeAccountPolicy(template.policy);
  return { ...Object.fromEntries(ACCOUNT_POLICY_FIELDS.map(key => [key, policy[key]])),
    max_concurrency: policy.max_concurrent, policy,
    options: normalizeAccountOptions(template.account_options), policy_template_id: template.id };
}

function legacyTemplate(account: Row, state: PolicyTemplateState): Row | null {
  const templates = state.policyTemplates.filter(live);
  const queue = (state.onboardingQueue ?? []).filter(row => row.id === account.onboarding_queue_id || row.account_id === account.id || object(row.result) && row.result.account_id === account.id);
  const recorded = [...new Set(queue.flatMap(row => object(row.config) && typeof row.config.policy_template_id === 'string' ? [row.config.policy_template_id] : []))];
  if (recorded.length === 1) return templates.find(row => row.id === recorded[0]) ?? null;
  if (recorded.length || !object(account.policy) || !object(account.options)) return null;
  // Empty/partial legacy objects are placeholders, not evidence that an
  // account deliberately selected the current default template.
  if (!ACCOUNT_POLICY_FIELDS.every(key => Object.hasOwn(account.policy as Row, key))
    || !['validate', 'clean', 'override', 'billing', 'pool', 'canonicalCcMessages'].every(key => Object.hasOwn(account.options as Row, key))) return null;
  const policy = normalizeAccountPolicy(account.policy);
  // Conflicting flattened/custom values are not a reliable template match.
  if (ACCOUNT_POLICY_FIELDS.some(key => Object.hasOwn(account, key) && !isDeepStrictEqual(account[key], policy[key]))) return null;
  if (Object.hasOwn(account, 'max_concurrency') && !isDeepStrictEqual(account.max_concurrency, policy.max_concurrent)) return null;
  const options = normalizeAccountOptions(account.options);
  const matches = templates.filter(template => isDeepStrictEqual(policy, normalizeAccountPolicy(template.policy)) && isDeepStrictEqual(options, normalizeAccountOptions(template.account_options)));
  return matches.length === 1 ? matches[0]! : null;
}

/** Recover only unambiguous historical bindings. A missing/ambiguous match is
 * deliberately left unassigned; selecting the current default is not proof. */
export function recoverPolicyTemplateBindings(state: PolicyTemplateState): number {
  let recovered = 0;
  for (const account of state.oauthAccounts) {
    if (!live(account) || account.policy_template_id || account.policy_template_detached === true) continue;
    const template = legacyTemplate(account, state);
    if (!template) continue;
    account.policy_template_id = template.id;
    recovered++;
  }
  return recovered;
}

export function updatePolicyTemplateInState(state: PolicyTemplateState, id: string, input: Row, timestamp = new Date().toISOString()) {
  const current = state.policyTemplates.find(row => row.id === id && !row.deleted_at);
  if (!current) return null;
  const next = { ...templateInput(input, current), id: current.id, created_at: current.created_at, updated_at: timestamp };
  // Infer old bindings before changing the template used for comparison.
  recoverPolicyTemplateBindings(state);
  Object.assign(current, next);
  let synced = 0;
  for (const account of state.oauthAccounts) {
    if (!live(account) || account.policy_template_id !== id) continue;
    Object.assign(account, policyTemplateAccountValues(current), { policy_template_synced_at: timestamp, updated_at: timestamp });
    synced++;
  }
  return { template: structuredClone(current), synced_accounts: synced };
}

export function removePolicyTemplateInState(state: PolicyTemplateState, id: string, timestamp = new Date().toISOString()) {
  if (!state.policyTemplates.some(row => row.id === id)) return null;
  let unbound = 0;
  for (const account of state.oauthAccounts) if (account.policy_template_id === id) {
    account.policy_template_id = null;
    account.policy_template_detached = true;
    account.updated_at = timestamp;
    unbound++;
  }
  state.policyTemplates = state.policyTemplates.filter(row => row.id !== id);
  return { ok: true, id, unbound_accounts: unbound };
}
