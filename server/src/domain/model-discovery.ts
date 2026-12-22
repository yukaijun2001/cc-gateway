import { createHash, randomUUID } from 'node:crypto';
import type { GatewayRecord, GatewayRow, GatewayStore, UpstreamResult, GatewayUsage } from './claude-gateway-contracts.js';
import { isSupportedClaudeAccount } from './schema.js';
import { openSecret } from './integrations.js';
import { isRetiredClaudeModel, publicClaudeModels } from './public-models.js';
import { priceModelUsage } from './default-model-pricing.js';
import { expressionCost, fixedPriceCost, selectModelPricing, type PricingRow } from '../services/request-billing.js';

export type ModelAvailability = 'available' | 'unsupported' | 'unconfirmed';
export interface DiscoveredModel {
  id: string; display_name: string; created_at: string | null; lifecycle?: string;
}
export interface ModelCapability {
  state: ModelAvailability; last_result: ModelAvailability; source: 'probe' | 'inference';
  checked_at: string; verified_at: string | null; expires_at: string | null; retry_at: string;
  reason: string; http_status: number | null; request_id: string | null; resolved_model?: string;
  classifier_version?: number;
}
interface DiscoveryLease { id: string; expires_at: number }
interface DiscoverySnapshot {
  revision: string; models: DiscoveredModel[]; capabilities: Record<string, ModelCapability>;
  catalog_checked_at?: string; catalog_updated_at?: string; catalog_retry_at?: string;
  catalog_error?: string | null; catalog_http_status?: number | null;
  refresh_requested_at?: string | null; last_manual_at?: string; completed_at?: string;
  probe_retry_at?: string;
  lease?: DiscoveryLease | null;
}
interface ProbeHistory extends GatewayRecord {
  model: string; checked_at: string; state: ModelAvailability; http_status: number | null;
}
interface DiscoveryRequest { model?: string; afterId?: string; signal: AbortSignal }
export interface ModelDiscoveryOptions {
  store: GatewayStore; env?: NodeJS.ProcessEnv;
  request(account: GatewayRow, input: DiscoveryRequest): Promise<UpstreamResult>;
  allowed?: (() => Promise<boolean>) | null;
  log?: (entry: GatewayRecord) => void;
}
const MODEL_ID = /^claude-[A-Za-z0-9._:-]{1,150}$/;
const MAX_MODELS = 256;
const MAX_PAGES = 16;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const CLASSIFIER_VERSION = 2;
const ADAPTIVE_ONLY = /^claude-(?:opus-(?:4-[78]|5(?:-[56])?)|sonnet-5(?:-[56])?|haiku-5-5|(?:fable|mythos)-5(?:-[12])?)(?:-\d{8})?$/;
const stamp = () => new Date().toISOString();
const time = (value: unknown) => Date.parse(String(value || '')) || 0;
const object = (value: unknown): GatewayRecord => value && typeof value === 'object' && !Array.isArray(value) ? value as GatewayRecord : {};
const count = (value: unknown) => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
const integer = (value: unknown, fallback: number, min: number, max: number) => Number.isSafeInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : fallback;

/** Reauthorization/account identity and outbound policy changes invalidate old evidence.
 * Routine access-token refresh does not change the account's entitlements. */
export function modelCapabilityRevision(account: GatewayRow): string {
  return createHash('sha256').update(JSON.stringify([
    account.account_uuid, account.organization_uuid, account.token_revision || 0,
    account.credential_kind, account.cc_template_id || account.disguise_template_id,
    account.inference_backend || 'native', account.outbound_proxy_mode, account.outbound_proxy_id,
    account.options,
  ])).digest('hex').slice(0, 24);
}
function snapshot(account: GatewayRow): DiscoverySnapshot {
  const value = object(account.model_discovery) as unknown as DiscoverySnapshot;
  if (value.revision !== modelCapabilityRevision(account)) return { revision: modelCapabilityRevision(account), models: [], capabilities: {}, lease: value.lease };
  return { ...value, models: Array.isArray(value.models) ? value.models : [], capabilities: value.capabilities || {} };
}
function probeCandidates(data: DiscoverySnapshot, env: NodeJS.ProcessEnv): string[] {
  const explicit = String(env.PUBLIC_MODELS || '').split(/[,\s]+/).filter(id => MODEL_ID.test(id));
  return [...new Set([
    ...data.models.map(row => row.id),
    ...publicClaudeModels(env).filter(row => !data.catalog_updated_at || data.capabilities[row.id]).map(row => row.id),
    ...explicit,
  ])].filter(id => !isRetiredClaudeModel(id, env));
}
export function modelDiscoveryReserved(account: GatewayRow, now = Date.now()) {
  return Number(Number(object(object(account.model_discovery).lease).expires_at) > now);
}
function staleNegative(result: ModelCapability | undefined) {
  // Version 1 did not retain the response message, so an old negative cannot
  // be safely distinguished from a feature rejection. Reverify, never mark it
  // available or erase account identity, positive evidence, or live leases.
  return result?.state === 'unsupported' && Number(result.classifier_version || 0) < CLASSIFIER_VERSION;
}
export function modelCapabilityState(account: GatewayRow, model: string, now = Date.now()): ModelAvailability {
  const result = snapshot(account).capabilities[model];
  return result && !staleNegative(result) && time(result.expires_at) > now ? result.state : 'unconfirmed';
}
export function modelAccountEligible(account: GatewayRow): boolean {
  return isSupportedClaudeAccount(account) && !account.deleted_at && !account.archived_at
    && account.enabled !== false && String(account.status || 'active') === 'active'
    && Boolean(openSecret(account.access_token_enc || account.oauth_access_token_enc || account.token_enc)
      || openSecret(account.refresh_token_enc || account.oauth_refresh_token_enc));
}
export function accountMatchesModelClient(account: GatewayRow, client: GatewayRecord): boolean {
  return !client.group_id || account.group_id === client.group_id || (Array.isArray(account.group_ids) && account.group_ids.includes(client.group_id));
}
export function modelPricingReady(rows: PricingRow[], model: string, now = Date.now()): boolean {
  const pricing = selectModelPricing(rows, model, now);
  if (!pricing) return priceModelUsage(model).matched;
  if (String(pricing.billing_expression || '').trim()) {
    try { return Number.isFinite(expressionCost(pricing, { input_tokens: 1, output_tokens: 1 }).cost); } catch { return false; }
  }
  return [pricing.input_mtok, pricing.output_mtok, pricing.cache_read_mtok, pricing.cache_write_mtok].every(value => Number.isFinite(Number(value)) && Number(value) >= 0)
    && (Number(pricing.input_mtok) > 0 || Number(pricing.output_mtok) > 0);
}
function retryTime(headers: Headers | undefined, now: number, fallback: number): string {
  const raw = headers?.get('retry-after');
  const wait = raw && Number.isFinite(Number(raw)) ? Number(raw) * 1000 : time(raw) - now;
  return new Date(now + Math.min(60 * 60 * 1000, Math.max(60_000, wait > 0 ? wait : fallback))).toISOString();
}

/** A generic 403/404, a WAF body, 429, or malformed input is not evidence of a
 * subscription's model permissions. Only explicit model denials are negative. */
export function classifyModelResult(status: number, value: unknown): { state: ModelAvailability; reason: string } {
  const body = object(value), error = object(body.error);
  const usage = object(body.usage);
  if (status >= 200 && status < 300 && body.type === 'message' && Array.isArray(body.content) && !body.error
    && [usage.input_tokens, usage.output_tokens].every(value => Number.isSafeInteger(value) && Number(value) >= 0)) return { state: 'available', reason: 'inference_succeeded' };
  const type = String(error.type || '');
  const message = String(error.message || '').toLowerCase();
  // An available model may reject a particular feature or parameter. Those
  // request-shape errors must not poison account-wide model routing.
  const featureError = type === 'invalid_request_error' && /\b(?:thinking|tool_choice|output_config|service_tier|stop_sequences|top_[pk]|context_management|inference_geo|max_tokens|temperature|tools?|cache|caching|streaming|context|images?|documents?|speed|effort|budget|beta|features?|parameters?|prefill|output|batch|tokens?)\b/.test(message);
  const routeError = /\b(?:endpoint|route|path)\b/.test(message);
  // Feature sentences such as "does not support thinking" are not entitlement
  // denials, even when they also contain the word "model".
  const modelDenial = !featureError && !routeError && /\bmodel\b/.test(message) && /(?:model\b.*\bnot (?:found|available|supported|permitted)|\bnot (?:found|available|supported|permitted)\b.*\bmodel\b|model\b.*\bdoes not exist|\bdoes not exist\b.*\bmodel\b|(?:do|does) not have access(?: to(?: this)? model)?|no access to(?: this)? model|access to(?: this)? model (?:is )?denied|unsupported model)/.test(message);
  if ([400, 403, 404].includes(status) && ['not_found_error', 'permission_error', 'invalid_request_error'].includes(type) && modelDenial) return { state: 'unsupported', reason: 'model_access_denied' };
  return { state: 'unconfirmed', reason: !status ? 'transport_failed' : status === 429 ? 'rate_limited' : status === 401 ? 'authentication_failed' : status >= 500 ? 'upstream_unavailable' : status >= 400 ? 'request_rejected' : 'invalid_probe_response' };
}

async function readJson(result: UpstreamResult): Promise<GatewayRecord> {
  if (!result.response?.body) return {};
  const reader = result.response.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    for (;;) {
      const next = await reader.read(); if (next.done) break;
      size += next.value.length;
      if (size > MAX_RESPONSE_BYTES) { await reader.cancel(); throw new Error('model_response_too_large'); }
      chunks.push(next.value);
    }
    return object(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  } finally { reader.releaseLock(); }
}

/** Observations live in the account's JSONB extras, so account deletion also
 * deletes its discovery/probe data. No customer log, quota or billing row is used. */
export class ClaudeModelDiscovery {
  readonly enabled: boolean;
  readonly periodMs: number;
  readonly catalogTtlMs: number;
  readonly availableTtlMs: number;
  readonly unsupportedTtlMs: number;
  readonly retryMs: number;
  readonly timeoutMs: number;
  readonly probesPerPass: number;
  readonly concurrency: number;
  private readonly store: GatewayStore;
  private readonly env: NodeJS.ProcessEnv;
  private readonly request: ModelDiscoveryOptions['request'];
  private readonly allowed: ModelDiscoveryOptions['allowed'];
  private readonly log: NonNullable<ModelDiscoveryOptions['log']>;
  private timer: NodeJS.Timeout | null = null;
  private stopped = false;
  private tickPromise: Promise<void> | null = null;
  private running = new Map<string, Promise<unknown>>();
  private controllers = new Set<AbortController>();

  constructor({ store, request, allowed, env = process.env, log = () => {} }: ModelDiscoveryOptions) {
    this.store = store; this.request = request; this.allowed = allowed; this.env = env; this.log = log;
    this.enabled = String(env.CLAUDE_MODEL_DISCOVERY_ENABLED ?? 'true').toLowerCase() !== 'false';
    this.periodMs = integer(env.CLAUDE_MODEL_SCAN_MS, 60_000, 1000, 3_600_000);
    this.catalogTtlMs = integer(env.CLAUDE_MODEL_CATALOG_TTL_MS, 15 * 60_000, 60_000, 86_400_000);
    this.availableTtlMs = integer(env.CLAUDE_MODEL_AVAILABLE_TTL_MS, 24 * 3_600_000, 60_000, 7 * 86_400_000);
    this.unsupportedTtlMs = integer(env.CLAUDE_MODEL_UNSUPPORTED_TTL_MS, 6 * 3_600_000, 60_000, 86_400_000);
    this.retryMs = integer(env.CLAUDE_MODEL_RETRY_MS, 5 * 60_000, 60_000, 3_600_000);
    this.timeoutMs = integer(env.CLAUDE_MODEL_PROBE_TIMEOUT_MS, 30_000, 1000, 120_000);
    this.probesPerPass = integer(env.CLAUDE_MODEL_PROBES_PER_PASS, 4, 1, 16);
    this.concurrency = integer(env.CLAUDE_MODEL_SCAN_CONCURRENCY, 2, 1, 8);
  }

  async pricingReady(model: string) {
    return modelPricingReady(await this.store.collection('modelPricing') as PricingRow[], model);
  }

  async visibleModels(client: GatewayRecord): Promise<DiscoveredModel[]> {
    const [accounts, prices] = await Promise.all([this.store.collection('oauthAccounts'), this.store.collection('modelPricing')]);
    const found = new Map<string, DiscoveredModel>();
    for (const account of accounts.filter(row => modelAccountEligible(row) && accountMatchesModelClient(row, client))) {
      const data = snapshot(account);
      const names = new Map([...publicClaudeModels(this.env), ...data.models].map(row => [row.id, row]));
      for (const id of Object.keys(data.capabilities)) if (MODEL_ID.test(id) && !isRetiredClaudeModel(id, this.env) && modelCapabilityState(account, id) === 'available' && modelPricingReady(prices as PricingRow[], id)) {
        const row = names.get(id);
        found.set(id, { id, display_name: row?.display_name || id, created_at: row && 'created_at' in row && typeof row.created_at === 'string' ? row.created_at : data.capabilities[id]!.verified_at });
      }
    }
    return [...found.values()].sort((a, b) => time(b.created_at) - time(a.created_at) || a.id.localeCompare(b.id));
  }

  async accountStatus(account: GatewayRow) {
    const data = snapshot(account);
    const prices = await this.store.collection('modelPricing') as PricingRow[];
    const candidates = new Map<string, DiscoveredModel>();
    for (const model of [...publicClaudeModels(this.env).filter(row => data.capabilities[row.id]), ...data.models]) candidates.set(model.id, { ...model, created_at: 'created_at' in model && typeof model.created_at === 'string' ? model.created_at : null });
    for (const id of Object.keys(data.capabilities)) if (!candidates.has(id)) candidates.set(id, { id, display_name: id, created_at: null });
    for (const id of [...candidates.keys()]) if (isRetiredClaudeModel(id, this.env)) candidates.delete(id);
    return {
      enabled: this.enabled, running: Boolean(modelDiscoveryReserved(account)),
      catalog_updated_at: data.catalog_updated_at || null, catalog_checked_at: data.catalog_checked_at || null,
      catalog_error: data.catalog_error || null, catalog_http_status: data.catalog_http_status || null,
      probe_retry_at: data.probe_retry_at || null,
      refresh_requested: Boolean(data.refresh_requested_at), completed_at: data.completed_at || null,
      catalog_interval_ms: this.catalogTtlMs, verification_ttl_ms: this.availableTtlMs,
      models: [...candidates.values()].map(model => ({ ...model, ...data.capabilities[model.id], state: modelCapabilityState(account, model.id), billing_ready: modelPricingReady(prices, model.id), official_listed: data.models.some(row => row.id === model.id) })),
      probe_usage: object(account.model_probe_usage),
    };
  }

  async observe(account: GatewayRow, model: string, status: number, body: unknown, { source = 'inference', headers, usage = {} }: { source?: 'inference' | 'probe'; headers?: Headers; usage?: GatewayUsage } = {}) {
    if (!this.enabled || !MODEL_ID.test(model)) return;
    const verdict = classifyModelResult(status, body), now = Date.now(), checked = new Date(now).toISOString();
    const recent = snapshot(account).capabilities[model];
    if (source === 'inference' && verdict.state === 'available' && recent?.last_result === 'available' && time(recent.expires_at) > now && now - time(recent.checked_at) < Math.min(300_000, this.availableTtlMs / 4)) return;
    // Persist only token counters, never arbitrary fields from upstream JSON.
    usage = { input_tokens: count(usage.input_tokens), output_tokens: count(usage.output_tokens), cache_creation_input_tokens: count(usage.cache_creation_input_tokens), cache_read_input_tokens: count(usage.cache_read_input_tokens), cache_creation_1h_input_tokens: count(object(usage.cache_creation).ephemeral_1h_input_tokens ?? usage.cache_creation_1h_input_tokens) };
    const revision = modelCapabilityRevision(account);
    // Read pricing once, outside the account transaction. Probe costs are
    // diagnostics only and never acquire the customer's group multiplier.
    let officialCost: number | null = null;
    if (source === 'probe' && verdict.state === 'available') {
      const prices = await this.store.collection('modelPricing') as PricingRow[];
      const pricing = selectModelPricing(prices, model, now);
      try {
        if (pricing) officialCost = String(pricing.billing_expression || '').trim() ? expressionCost(pricing, usage).cost : fixedPriceCost(pricing, usage);
        else { const builtin = priceModelUsage(model, usage); if (builtin.matched) officialCost = builtin.official_usd; }
      } catch { /* An unpriced probe is recorded as such, never as a free call. */ }
    }
    await this.store.update('oauthAccounts', account.id, current => {
      if (current.deleted_at || modelCapabilityRevision(current) !== revision) return current;
      const data = snapshot(current), previous = data.capabilities[model];
      if (previous && time(previous.checked_at) > now) return current;
      const retained = verdict.state === 'unconfirmed' && previous && !staleNegative(previous) && time(previous.expires_at) > now ? previous : null;
      const ttl = verdict.state === 'available' ? this.availableTtlMs : this.unsupportedTtlMs;
      const entry: ModelCapability = {
        state: retained?.state || verdict.state, last_result: verdict.state, source, checked_at: checked,
        verified_at: verdict.state === 'unconfirmed' ? retained?.verified_at || null : checked,
        expires_at: verdict.state === 'unconfirmed' ? retained?.expires_at || null : new Date(now + ttl).toISOString(),
        retry_at: verdict.state === 'unconfirmed' ? retryTime(headers, now, this.retryMs) : new Date(now + ttl * .9).toISOString(),
        reason: verdict.reason, http_status: status || null,
        classifier_version: CLASSIFIER_VERSION,
        request_id: String(headers?.get('request-id') || headers?.get('x-request-id') || '').replace(/[^A-Za-z0-9._:-]/g, '').slice(0, 160) || null,
        ...(MODEL_ID.test(String(object(body).model || '')) ? { resolved_model: String(object(body).model) } : {}),
      };
      // Bounded protocol observations; never let arbitrary request model IDs
      // grow the account row without limit.
      data.capabilities[model] = entry;
      if (verdict.state === 'unconfirmed' && ([0, 401, 429].includes(status) || status >= 500)) data.probe_retry_at = entry.retry_at;
      else if (verdict.state === 'available') delete data.probe_retry_at;
      const keys = Object.keys(data.capabilities).sort((a, b) => time(data.capabilities[b]!.checked_at) - time(data.capabilities[a]!.checked_at));
      for (const id of keys.slice(MAX_MODELS)) delete data.capabilities[id];
      let probeUsage = object(current.model_probe_usage);
      if (source === 'probe') {
        const totals = { ...object(probeUsage.tokens) };
        for (const name of ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens']) totals[name] = count(totals[name]) + count(usage[name]);
        const history = Array.isArray(probeUsage.history) ? probeUsage.history as ProbeHistory[] : [];
        probeUsage = { requests: count(probeUsage.requests) + 1, tokens: totals,
          known_cost_usd: Math.round((Number(probeUsage.known_cost_usd || 0) + (officialCost || 0)) * 1e6) / 1e6,
          unpriced_requests: count(probeUsage.unpriced_requests) + Number(verdict.state === 'available' && officialCost === null),
          last_probe_at: checked, history: [{ model, checked_at: checked, state: verdict.state, http_status: status || null, request_id: entry.request_id, reason: verdict.reason, usage, cost_official_usd: officialCost }, ...history].slice(0, 40) };
      }
      return { ...current, model_discovery: data, ...(source === 'probe' ? { model_probe_usage: probeUsage } : {}) };
    });
  }

  async requestRefresh(accountId: string) {
    const account = await this.store.update('oauthAccounts', accountId, current => {
      if (!modelAccountEligible(current)) throw Object.assign(new Error('Only enabled accounts can be probed'), { status: 409, code: 'model_account_inactive' });
      const data = snapshot(current);
      if (modelDiscoveryReserved(current) || data.refresh_requested_at) return current;
      if (Date.now() - time(data.last_manual_at) < 60_000) throw Object.assign(new Error('该账号最近已提交模型探测，请稍后重试。'), { status: 409, code: 'model_probe_recently_requested' });
      return { ...current, model_discovery: { ...data, refresh_requested_at: stamp(), last_manual_at: stamp() } };
    });
    if (this.enabled && !this.stopped) void this.tick().catch(() => {});
    return this.accountStatus(account);
  }

  refreshAccount(accountId: string): Promise<unknown> {
    const existing = this.running.get(accountId); if (existing) return existing;
    const promise = this.runAccount(accountId).finally(() => this.running.delete(accountId));
    this.running.set(accountId, promise); return promise;
  }

  private async runAccount(accountId: string) {
    if (this.stopped || !this.enabled || (this.allowed && !await this.allowed().catch(() => false))) return;
    const leaseId = randomUUID(), budgetMs = Math.min(180_000, this.timeoutMs * (this.probesPerPass + 2));
    let claimed = false;
    const account = await this.store.update('oauthAccounts', accountId, current => {
      if (!modelAccountEligible(current) || modelDiscoveryReserved(current)) return current;
      const leases = Array.isArray(current.gateway_leases) ? current.gateway_leases : [];
      if (leases.some(lease => Number(lease.expires_at) > Date.now())) return current;
      claimed = true;
      return { ...current, model_discovery: { ...snapshot(current), lease: { id: leaseId, expires_at: Date.now() + budgetMs + 10_000 } } };
    });
    if (!claimed) return;
    const controller = new AbortController(); this.controllers.add(controller);
    const timer = setTimeout(() => controller.abort(), budgetMs);
    const revision = modelCapabilityRevision(account);
    let data = snapshot(account);
    const forced = Boolean(data.refresh_requested_at);
    try {
      if (forced || Date.now() >= time(data.catalog_retry_at)) {
        let status = 0;
        let retryAt: string | undefined;
        try {
          const models = new Map<string, DiscoveredModel>(), cursors = new Set<string>(); let afterId: string | undefined;
          for (let page = 0; page < MAX_PAGES; page++) {
            const result = await this.request(account, { afterId, signal: controller.signal });
            status = result.response?.status || result.status || 0;
            retryAt = retryTime(result.response?.headers, Date.now(), this.retryMs);
            if (!result.response?.ok) {
              try { await result.response?.body?.cancel(); } finally { result.cleanup?.(); }
              throw new Error(status === 429 ? 'rate_limited' : status === 401 ? 'authentication_failed' : 'catalog_unavailable');
            }
            let body: GatewayRecord;
            try { body = await readJson(result); } finally { result.cleanup?.(); }
            if (!result.response?.ok || !Array.isArray(body.data) || typeof body.has_more !== 'boolean') throw new Error(status === 429 ? 'rate_limited' : status === 401 ? 'authentication_failed' : 'catalog_unavailable');
            for (const raw of body.data) {
              const row = object(raw), id = String(row.id || '');
              if (!MODEL_ID.test(id)) continue;
              if (row.lifecycle === 'retired') continue;
              models.set(id, { id, display_name: String(row.display_name || id).slice(0, 200), created_at: time(row.created_at) ? new Date(time(row.created_at)).toISOString() : null, ...(typeof row.lifecycle === 'string' ? { lifecycle: row.lifecycle } : {}) });
              if (models.size > MAX_MODELS) throw new Error('catalog_too_large');
            }
            if (!body.has_more) break;
            if (page === MAX_PAGES - 1 || typeof body.last_id !== 'string' || !body.last_id || body.last_id.length > 200 || cursors.has(body.last_id)) throw new Error('catalog_pagination_invalid');
            afterId = body.last_id; cursors.add(afterId);
          }
          data = { ...data, models: [...models.values()], catalog_updated_at: stamp(), catalog_checked_at: stamp(), catalog_retry_at: new Date(Date.now() + this.catalogTtlMs).toISOString(), catalog_error: null, catalog_http_status: status };
        } catch (error) {
          const known = ['rate_limited', 'authentication_failed', 'catalog_unavailable', 'catalog_too_large', 'catalog_pagination_invalid', 'model_response_too_large'];
          data = { ...data, catalog_checked_at: stamp(), catalog_retry_at: retryAt || new Date(Date.now() + this.retryMs).toISOString(), catalog_error: known.includes((error as Error).message) ? (error as Error).message : 'catalog_unavailable', catalog_http_status: status || null,
            ...([0, 401, 429].includes(status) || status >= 500 ? { probe_retry_at: retryAt || new Date(Date.now() + this.retryMs).toISOString() } : {}) };
        }
        await this.store.update('oauthAccounts', accountId, current => {
          if (modelCapabilityRevision(current) !== revision) return current;
          return { ...current, model_discovery: { ...snapshot(current), models: data.models, catalog_updated_at: data.catalog_updated_at, catalog_checked_at: data.catalog_checked_at, catalog_retry_at: data.catalog_retry_at, catalog_error: data.catalog_error, catalog_http_status: data.catalog_http_status, probe_retry_at: data.probe_retry_at } };
        });
      }
      // The official catalogue is account-scoped. Built-ins remain candidates
      // only when the catalogue is unavailable, or for already-known aliases.
      const candidates = probeCandidates(data, this.env);
      const current = await this.store.get('oauthAccounts', accountId);
      if (!current || !modelAccountEligible(current) || modelCapabilityRevision(current) !== revision) return;
      const latest = snapshot(current);
      if (Date.now() < time(latest.probe_retry_at)) return;
      const due = [...candidates].filter(id => forced || staleNegative(latest.capabilities[id]) || Date.now() >= time(latest.capabilities[id]?.retry_at))
        .sort((a, b) => time(latest.capabilities[a]?.checked_at) - time(latest.capabilities[b]?.checked_at));
      for (const model of due.slice(0, this.probesPerPass)) {
        if (controller.signal.aborted || this.stopped) break;
        const live = await this.store.get('oauthAccounts', accountId);
        if (!live || !modelAccountEligible(live) || modelCapabilityRevision(live) !== revision) break;
        let result: UpstreamResult | undefined, body: GatewayRecord = {}, status = 0;
        try {
          result = await this.request(live, { model, signal: controller.signal });
          status = result.response?.status || result.status || 0;
          body = await readJson(result);
        } catch { /* Persist transport failures as unconfirmed, then back off. */ }
        finally { result?.cleanup?.(); }
        await this.observe(live, model, status, body, { source: 'probe', headers: result?.response?.headers, usage: object(body.usage) as GatewayUsage });
        if ([0, 401, 429].includes(status) || status >= 500) {
          break;
        }
      }
    } finally {
      clearTimeout(timer); controller.abort(); this.controllers.delete(controller);
      await this.store.update('oauthAccounts', accountId, current => {
        const latest = snapshot(current);
        if (latest.lease?.id !== leaseId) return current;
        return { ...current, model_discovery: { ...latest, lease: null, completed_at: stamp(), ...(latest.refresh_requested_at === data.refresh_requested_at ? { refresh_requested_at: null } : {}) } };
      }).catch(() => {});
    }
  }

  tick(): Promise<void> {
    if (this.tickPromise) return this.tickPromise;
    this.tickPromise = (async () => {
      if (this.stopped || !this.enabled) return;
      const accounts = (await this.store.collection('oauthAccounts')).filter(account => {
        if (!modelAccountEligible(account)) return false;
        const data = snapshot(account), now = Date.now();
        if (modelDiscoveryReserved(account)) return false;
        if (data.refresh_requested_at) return true;
        if (now >= time(data.catalog_retry_at)) return true;
        if (now < time(data.probe_retry_at)) return false;
        const candidates = probeCandidates(data, this.env);
        return candidates.some(model => staleNegative(data.capabilities[model]) || now >= time(data.capabilities[model]?.retry_at));
      }).sort((a, b) => Number(Boolean(snapshot(b).refresh_requested_at)) - Number(Boolean(snapshot(a).refresh_requested_at)));
      for (let i = 0; i < accounts.length && !this.stopped; i += this.concurrency) {
        await Promise.allSettled(accounts.slice(i, i + this.concurrency).map(account => this.refreshAccount(account.id)));
      }
    })().finally(() => { this.tickPromise = null; });
    return this.tickPromise;
  }

  start() {
    if (!this.enabled || this.timer || this.stopped) return;
    const schedule = (delay: number) => {
      if (this.stopped) return;
      this.timer = setTimeout(async () => {
        this.timer = null;
        try { await this.tick(); } catch { this.log({ event: 'model_discovery_failed' }); }
        schedule(this.periodMs);
      }, delay);
      this.timer.unref();
    };
    schedule(integer(this.env.CLAUDE_MODEL_FIRST_DELAY_MS, 10_000, 1, 3_600_000));
  }

  async stop() {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer); this.timer = null;
    for (const controller of this.controllers) controller.abort();
    await Promise.allSettled([...this.running.values(), ...(this.tickPromise ? [this.tickPromise] : [])]);
  }
}
