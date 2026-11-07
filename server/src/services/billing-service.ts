import type { BillingRecord, BillingActor, BillingState, BillingRepository, BillingFailure, BillingOptions, DecimalOptions, IntegerOptions, ExpiryOptions, PreviewOverrides, PreviewKind, PublicPreview, SubscriptionInput, SettlementInput, PaymentConfiguration } from "./billing-contracts.js";
import { createHash, timingSafeEqual } from "node:crypto";
import {
  defaultOrder,
  defaultPlan,
  defaultSubscription,
  makeId,
} from "../domain/schema.js";

/*
 * Billing reconstruction boundary.
 *
 * The target's private billing implementation was not available. This module
 * implements the DTOs and state transitions consumed by the recovered
 * frontend, while deliberately keeping price calculation and settlement on
 * the server side. In particular, browser callbacks cannot declare an order
 * paid without a valid configured EPay signature.
 */

const PLAN_TYPES = new Set(["pool", "quota"]);
const POOL_SUBTYPES = new Set(["monthly", "daily", "per_use"]);
const PAYMENT_TYPES = new Set(["alipay", "wxpay"]);
const ACTIVE_STATUS = "active";
const DAY_MS = 86_400_000;
const MAX_DECIMAL = 1_000_000_000_000;

export class BillingServiceError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details: unknown = undefined) {
    super(message);
    this.name = "BillingServiceError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function defaultFail(status: number, code: string, message: string, details?: unknown): never {
  throw new BillingServiceError(status, code, message, details);
}

function copy<T>(value: T): T {
  return value == null ? value : structuredClone(value);
}

function round(value: unknown, scale = 6) {
  const factor = 10 ** scale;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

function timestamped(record: BillingRecord, timestamp: string, { create = false } = {}): BillingRecord {
  const next = { ...record };
  if (create && !next.created_at) next.created_at = timestamp;
  next.updated_at = timestamp;
  return next;
}

function identity(value: unknown) {
  return String(value ?? "").trim();
}

function parseDecimal(value: unknown, options: DecimalOptions & { nullable: true }): number | null;
function parseDecimal(value: unknown, options?: DecimalOptions & { nullable?: false }): number;
function parseDecimal(value: unknown, {
  code = "invalid_amount",
  label = "Amount",
  min = 0,
  max = MAX_DECIMAL,
  scale = 6,
  nullable = false,
  nonzero = false,
  fail = defaultFail,
}: DecimalOptions = {}): number | null {
  if ((value === null || value === undefined || value === "") && nullable) return null;
  if (typeof value !== "number" && typeof value !== "string") fail(400, code, `${label} must be a decimal number`);
  const raw = typeof value === "number" ? String(value) : (value as string).trim();
  const expression = new RegExp(`^-?(?:0|[1-9]\\d*)(?:\\.\\d{1,${scale}})?$`);
  if (!expression.test(raw)) fail(400, code, `${label} must be a decimal with at most ${scale} fractional digits`);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max || (nonzero && parsed === 0)) {
    fail(400, code, `${label} must be ${nonzero ? "non-zero and " : ""}between ${min} and ${max}`);
  }
  return round(parsed, scale);
}

function parseInteger(value: unknown, options: IntegerOptions & { nullable: true }): number | null;
function parseInteger(value: unknown, options?: IntegerOptions & { nullable?: false }): number;
function parseInteger(value: unknown, {
  code = "invalid_integer",
  label = "Value",
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  nullable = false,
  fail = defaultFail,
}: IntegerOptions = {}): number | null {
  if ((value === null || value === undefined || value === "") && nullable) return null;
  const raw = typeof value === "number" ? String(value) : String(value ?? "").trim();
  if (!/^-?(?:0|[1-9]\d*)$/.test(raw)) fail(400, code, `${label} must be an integer`);
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) fail(400, code, `${label} must be between ${min} and ${max}`);
  return parsed;
}

function parseExpiry(value: unknown, { nullable = true, future = false, now = Date.now(), fail = defaultFail }: ExpiryOptions = {}) {
  if ((value === null || value === undefined || value === "") && nullable) return null;
  if (typeof value !== "string") fail(400, "invalid_expiry", "Expiry must be an ISO date-time string");
  const date = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(value as string);
  if (!date) fail(400, "invalid_expiry", "Expiry must be an ISO date-time string");
  const year = Number(date![1]);
  const month = Number(date![2]);
  const day = Number(date![3]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) fail(400, "invalid_expiry", "Expiry contains an invalid calendar date");
  const parsed = Date.parse(value as string);
  if (!Number.isFinite(parsed)) fail(400, "invalid_expiry", "Expiry must be a valid ISO date-time string");
  if (future && parsed <= now) fail(400, "invalid_expiry", "Expiry must be in the future");
  return new Date(parsed).toISOString();
}

function compareSignature(actual: unknown, expected: string) {
  if (typeof actual !== "string" || !/^[0-9a-f]{32}$/i.test(actual)) return false;
  const left = Buffer.from(actual.toLowerCase(), "utf8");
  const right = Buffer.from(expected.toLowerCase(), "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** EPay-compatible canonical MD5 signature. Secret values are never returned. */
export function signEpayParameters(parameters: BillingRecord | null | undefined, key: unknown) {
  const canonical = Object.entries(parameters || {})
    .filter(([name, value]) => name !== "sign" && name !== "sign_type" && value !== null && value !== undefined && String(value) !== "")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, value]) => `${name}=${String(value)}`)
    .join("&");
  return createHash("md5").update(`${canonical}${String(key ?? "")}`, "utf8").digest("hex");
}

function planView(plan: BillingRecord) {
  return copy(plan);
}

function catalogPlanView(plan: BillingRecord) {
  return {
    id: plan.id,
    name: plan.name,
    type: plan.type,
    subtype: plan.subtype ?? null,
    price: String(plan.price ?? 0),
    currency: plan.currency ?? "CNY",
    quota_amount: plan.quota_amount == null ? null : String(plan.quota_amount),
    duration_days: plan.duration_days ?? null,
    max_concurrent: plan.max_concurrent ?? 1,
    description: plan.description ?? null,
    features: Array.isArray(plan.features) && plan.features.length ? copy(plan.features) : null,
    recommended: plan.recommended === true,
    limit_5h_usd: plan.limit_5h_usd ?? null,
    limit_1d_usd: plan.limit_1d_usd ?? null,
    limit_7d_usd: plan.limit_7d_usd ?? null,
    limit_30d_usd: plan.limit_30d_usd ?? null,
  };
}

function orderView(order: BillingRecord | null | undefined) {
  if (!order) return null;
  const safe = copy(order);
  safe.payment_status = safe.payment_status ?? safe.status ?? "pending";
  safe.status = safe.status ?? safe.payment_status;
  return safe;
}

function subscriptionView(subscription: BillingRecord | null | undefined, plans: BillingRecord[], users: BillingRecord[]): BillingRecord | null {
  if (!subscription) return null;
  const plan = plans.find((item) => item.id === subscription.plan_id);
  const user = users.find((item) => item.id === subscription.user_id);
  return {
    ...copy(subscription),
    plan_name: subscription.plan_name ?? plan?.name ?? null,
    plan_type: subscription.plan_type ?? plan?.type ?? "quota",
    subtype: subscription.subtype ?? plan?.subtype ?? null,
    username: user?.username ?? null,
    email: user?.email ?? null,
    price: subscription.price ?? subscription.amount ?? 0,
    starts_at: subscription.starts_at ?? subscription.started_at ?? subscription.created_at ?? null,
  };
}

function activeForType(state: BillingState, userId: unknown, type: unknown) {
  return state.subscriptions
    .filter((item) => !item.deleted_at && item.user_id === userId && item.status === ACTIVE_STATUS && (item.plan_type ?? "quota") === type)
    .sort((left, right) => String(right.created_at ?? "").localeCompare(String(left.created_at ?? "")))[0] ?? null;
}

function capsForPlan(plan: BillingRecord | null | undefined, usage: BillingRecord[], nowMs: number) {
  const windows: [string, string, number][] = [
    ["5h", "limit_5h_usd", 5 * 60 * 60 * 1000],
    ["1d", "limit_1d_usd", DAY_MS],
    ["7d", "limit_7d_usd", 7 * DAY_MS],
    ["30d", "limit_30d_usd", 30 * DAY_MS],
  ];
  return Object.fromEntries(windows.map(([key, field, duration]) => {
    const limit = plan?.[field];
    if (limit === null || limit === undefined || Number(limit) <= 0) return [key, null];
    const since = nowMs - duration;
    const used = usage.reduce((sum, row) => {
      const timestamp = Date.parse((row.created_at ?? "") as string);
      return Number.isFinite(timestamp) && timestamp >= since ? sum + Number(row.spend_usd ?? 0) : sum;
    }, 0);
    return [key, { limit: Number(limit), used: round(used), windowStart: new Date(since).toISOString() }];
  }));
}

export class BillingService {
  readonly env: NodeJS.ProcessEnv;
  readonly clock: () => number;
  readonly fail: BillingFailure;
  constructor(readonly store: BillingRepository, { env = process.env, clock = () => Date.now(), fail = defaultFail }: BillingOptions = {}) {
    this.store = store;
    this.env = env;
    this.clock = clock;
    this.fail = fail;
  }

  #authenticated(actor: BillingActor): asserts actor is NonNullable<BillingActor> {
    if (!actor?.id) this.fail(401, "unauthorized", "Authentication required");
  }

  #admin(actor: BillingActor): asserts actor is NonNullable<BillingActor> {
    this.#authenticated(actor);
    if (actor.role !== "admin") this.fail(403, "forbidden", "Platform administrator role required");
  }

  #now() {
    return new Date(this.clock()).toISOString();
  }

  async #settings() {
    const rows = await this.store.collection("settings");
    return new Map(rows.filter((row) => typeof row?.key === "string").map((row) => [row.key, row.value]));
  }

  #rateFromState(state: BillingState) {
    const row = state.settings.find((item) => item?.key === "cny_to_usd_rate");
    const raw = this.env.CNY_TO_USD_RATE ?? row?.value ?? "1";
    const cnyToUsd = parseDecimal(raw, { code: "invalid_billing_configuration", label: "CNY to USD rate", min: 0.000001, scale: 8, fail: this.fail });
    return round(1 / cnyToUsd, 6); // frontend displays this as CNY per USD
  }

  async paymentConfiguration() {
    const settings = await this.#settings();
    const endpoint = identity(this.env.EPAY_URL ?? this.env.EPAY_API_URL ?? this.env.PAYMENT_GATEWAY_URL ?? settings.get("epay_url"));
    const pid = identity(this.env.EPAY_PID ?? settings.get("epay_pid"));
    const key = identity(this.env.EPAY_KEY ?? settings.get("epay_key"));
    const baseUrl = identity(this.env.PUBLIC_BASE_URL ?? this.env.APP_BASE_URL ?? settings.get("public_base_url") ?? "http://127.0.0.1:3000");
    const missing = [];
    if (!endpoint) missing.push("endpoint");
    if (!pid) missing.push("pid");
    if (!key) missing.push("key");
    return { configured: missing.length === 0, endpoint, pid, key, baseUrl, missing };
  }

  #normalizePlan(input: BillingRecord, existing: BillingRecord | null = null) {
    const source = { ...(existing || {}), ...(input || {}) };
    const name = identity(source.name);
    if (!name || name.length > 128) this.fail(400, "invalid_plan_name", "Plan name is required and must not exceed 128 characters");
    const type = identity(source.type || "quota").toLowerCase();
    if (!PLAN_TYPES.has(type)) this.fail(400, "invalid_plan_type", "Plan type must be pool or quota");
    const subtype = type === "pool" ? identity(source.subtype || "monthly") : null;
    if (type === "pool" && !POOL_SUBTYPES.has(subtype as string)) this.fail(400, "invalid_plan_subtype", "Pool subtype must be monthly, daily, or per_use");
    const currency = identity(source.currency || "CNY").toUpperCase();
    if (!["CNY", "USD"].includes(currency)) this.fail(400, "invalid_currency", "Currency must be CNY or USD");
    const price = parseDecimal(source.price ?? 0, { code: "invalid_plan_price", label: "Plan price", min: 0, scale: 2, fail: this.fail });
    const quotaAmount = type === "quota"
      ? parseDecimal(source.quota_amount ?? 0, { code: "invalid_quota_amount", label: "Quota amount", min: 0, scale: 6, fail: this.fail })
      : null;
    const rawDuration = type === "pool" ? (Object.hasOwn(source, "duration_days") ? source.duration_days : 30) : null;
    const durationDays = type === "pool" && rawDuration !== null && rawDuration !== "" && Number(rawDuration) !== 0
      ? parseInteger(rawDuration, { code: "invalid_duration", label: "Duration days", min: 1, max: 3650, fail: this.fail })
      : null;
    const maxConcurrent = parseInteger(source.max_concurrent ?? 1, { code: "invalid_concurrency", label: "Maximum concurrency", min: 1, max: 100_000, fail: this.fail });
    const sortOrder = parseInteger(source.sort_order ?? 0, { code: "invalid_sort_order", label: "Sort order", min: -1_000_000, max: 1_000_000, fail: this.fail });
    const limit = (field: string) => {
      const value = type === "pool" ? source[field] : null;
      const parsed = parseDecimal(value, { code: "invalid_plan_limit", label: field, min: 0, scale: 6, nullable: true, fail: this.fail });
      return parsed === 0 ? null : parsed;
    };
    let features = source.features;
    if (features == null || features === "") features = [];
    else if (typeof features === "string") features = features.split(",").map((item) => item.trim()).filter(Boolean);
    else if (Array.isArray(features)) features = features.map((item) => identity(item)).filter(Boolean);
    else this.fail(400, "invalid_plan_features", "Plan features must be an array or comma-separated string");
    if ((features as string[]).some((item) => item.length > 128) || (features as string[]).length > 100) this.fail(400, "invalid_plan_features", "Plan features exceed the allowed size");
    return {
      name,
      type,
      subtype,
      price,
      currency,
      quota_amount: quotaAmount,
      duration_days: durationDays,
      max_concurrent: maxConcurrent,
      sort_order: sortOrder,
      description: source.description == null || source.description === "" ? null : identity(source.description),
      features: [...new Set(features as string[])],
      enabled: source.enabled !== false,
      recommended: source.recommended === true,
      limit_5h_usd: limit("limit_5h_usd"),
      limit_1d_usd: limit("limit_1d_usd"),
      limit_7d_usd: limit("limit_7d_usd"),
      limit_30d_usd: limit("limit_30d_usd"),
    };
  }

  async listPlans(actor: BillingActor, { catalog = false }: BillingRecord = {}) {
    let plans = (await this.store.collection("plans")).filter((plan) => !plan.deleted_at);
    if (catalog || actor?.role !== "admin") plans = plans.filter((plan) => plan.enabled === true);
    plans.sort((left, right) => Number(left.sort_order ?? 0) - Number(right.sort_order ?? 0)
      || Number(left.price ?? 0) - Number(right.price ?? 0)
      || String(left.name ?? "").localeCompare(String(right.name ?? "")));
    return plans.map(catalog || actor?.role !== "admin" ? catalogPlanView : planView);
  }

  async createPlan(actor: BillingActor, input: BillingRecord = {}) {
    this.#admin(actor);
    const normalized = this.#normalizePlan(input);
    const timestamp = this.#now();
    const plan = timestamped(defaultPlan({ id: makeId("pln_"), ...normalized }), timestamp, { create: true });
    return this.store.transact((state) => {
      if (normalized.recommended) {
        for (const existing of state.plans) {
          if (!existing.deleted_at && existing.type === plan.type && existing.recommended) {
            existing.recommended = false;
            existing.updated_at = timestamp;
          }
        }
      }
      state.plans.push(plan);
      return planView(plan);
    });
  }

  async updatePlan(actor: BillingActor, id: unknown, patch: BillingRecord = {}) {
    this.#admin(actor);
    const timestamp = this.#now();
    return this.store.transact((state) => {
      const index = state.plans.findIndex((item) => item.id === id && !item.deleted_at);
      if (index < 0) this.fail(404, "plan_not_found", "Plan not found");
      const current = state.plans[index]!;
      const normalized = this.#normalizePlan(patch, current);
      if (normalized.type !== current.type && state.subscriptions.some((item) => item.plan_id === id && item.status === ACTIVE_STATUS && !item.deleted_at)) {
        this.fail(409, "plan_in_use", "Plan type cannot change while active subscriptions reference it");
      }
      const next = timestamped({ ...current, ...normalized, id: current.id, created_at: current.created_at }, timestamp);
      if (next.recommended) {
        for (const plan of state.plans) {
          if (plan.id !== next.id && !plan.deleted_at && plan.type === next.type && plan.recommended) {
            plan.recommended = false;
            plan.updated_at = timestamp;
          }
        }
      }
      state.plans[index] = next;
      return planView(next);
    });
  }

  async deletePlan(actor: BillingActor, id: unknown) {
    this.#admin(actor);
    return this.store.transact((state) => {
      const index = state.plans.findIndex((item) => item.id === id && !item.deleted_at);
      if (index < 0) this.fail(404, "plan_not_found", "Plan not found");
      if (state.subscriptions.some((item) => item.plan_id === id && item.status === ACTIVE_STATUS && !item.deleted_at)) {
        this.fail(409, "plan_in_use", "Plan has active subscriptions and cannot be deleted");
      }
      state.plans.splice(index, 1);
      return { ok: true, id };
    });
  }

  async listSubscriptions(actor: BillingActor, options: BillingRecord = {}) {
    this.#authenticated(actor);
    const [plans, users] = await Promise.all([this.store.collection("plans"), this.store.collection("users")]);
    let rows = (await this.store.collection("subscriptions")).filter((item) => !item.deleted_at);
    if (actor.role === "admin") {
      if (options.user_id) rows = rows.filter((item) => item.user_id === options.user_id);
    } else {
      rows = rows.filter((item) => item.user_id === actor.id);
    }
    if (options.status) rows = rows.filter((item) => item.status === options.status);
    rows.sort((left, right) => String(right.created_at ?? "").localeCompare(String(left.created_at ?? "")));
    const subscriptions = rows.map((item) => subscriptionView(item, plans, users));
    return { subscriptions, total: subscriptions.length };
  }

  async #previewFor(userId: unknown, input: BillingRecord = {}, { requireEnabled = true, futureExpiry = false } = {}) {
    const planId = identity(input.plan_id);
    if (!planId) this.fail(400, "plan_required", "A plan_id is required");
    const state = await this.store.read();
    const user = state.users.find((item) => item.id === userId && !item.deleted_at);
    if (!user) this.fail(404, "user_not_found", "User not found");
    const plan = state.plans.find((item) => item.id === planId && !item.deleted_at);
    if (!plan) this.fail(404, "plan_not_found", "Plan not found");
    if (requireEnabled && !plan.enabled) this.fail(409, "plan_disabled", "This plan is disabled");
    const overrideBalance = Object.hasOwn(input, "balance")
      ? parseDecimal(input.balance, { code: "invalid_balance", label: "Balance", min: 0, scale: 6, fail: this.fail })
      : null;
    const overrideExpiry = Object.hasOwn(input, "expires_at")
      ? parseExpiry(input.expires_at, { nullable: true, future: futureExpiry, now: this.clock(), fail: this.fail })
      : undefined;
    return this.#previewFromState(state, userId, plan, { overrideBalance, overrideExpiry });
  }

  #previewFromState(state: BillingState, userId: unknown, plan: BillingRecord, { overrideBalance = null, overrideExpiry = undefined }: PreviewOverrides = {}) {
    const current = activeForType(state, userId, plan.type);
    let kind: PreviewKind;
    if (plan.type === "quota") kind = current ? "merge_quota" : "new_quota";
    else if (!current) kind = "new_pool";
    else if (current.plan_id === plan.id) kind = "renew_pool";
    else {
      const currentPlan = state.plans.find((item) => item.id === current.plan_id);
      kind = Number(plan.price ?? 0) < Number(currentPlan?.price ?? current.amount ?? 0) ? "downgrade_pool" : "upgrade_pool";
    }
    const rate = this.#rateFromState(state);
    const price = Number(plan.price ?? 0);
    const chargeCny = round(plan.currency === "USD" ? price * rate : price, 2);
    const addUsd = plan.type === "quota" ? (overrideBalance ?? Number(plan.quota_amount ?? 0)) : (overrideBalance ?? 0);
    let newExpiresAt: string | null = null;
    if (plan.type === "pool") {
      if (overrideExpiry !== undefined) newExpiresAt = overrideExpiry;
      else if (plan.duration_days) {
        const renewalBase = kind === "renew_pool" && Number.isFinite(Date.parse((current?.expires_at ?? "") as string))
          ? Math.max(this.clock(), Date.parse(current!.expires_at as string))
          : this.clock();
        newExpiresAt = new Date(renewalBase + Number(plan.duration_days) * DAY_MS).toISOString();
      }
    }
    const kindLabels = {
      new_pool: "新开订阅",
      renew_pool: "续期",
      upgrade_pool: "升级 / 切换",
      downgrade_pool: "降级",
      new_quota: "新开额度",
      merge_quota: "追加额度",
    };
    const summary = plan.type === "quota"
      ? (kind === "new_quota" ? `开通新额度：${plan.name}` : `${kindLabels[kind]}「${plan.name}」，到账额度 $${round(addUsd, 6).toFixed(2)}`)
      : `${kindLabels[kind]}「${plan.name}」${newExpiresAt ? `，有效期至 ${newExpiresAt.slice(0, 10)}` : "，长期有效"}`;
    const details = [
      { label: "套餐", value: plan.name },
      { label: "操作", value: kindLabels[kind] },
      { label: "应付金额", value: `¥${chargeCny.toFixed(2)}` },
    ];
    if (current) details.splice(1, 0, { label: "当前方案", value: current.plan_name ?? state.plans.find((item) => item.id === current.plan_id)?.name ?? current.plan_id });
    if (plan.type === "quota") details.push({ label: "到账额度", value: `$${round(addUsd, 6).toFixed(2)}` });
    else details.push({ label: "有效期至", value: newExpiresAt?.slice(0, 10) ?? "永久" });
    const previewPlan = {
      id: plan.id,
      name: plan.name,
      type: plan.type,
      subtype: plan.subtype ?? null,
      price: Number(plan.price ?? 0),
      currency: plan.currency,
      quota_amount: plan.quota_amount == null ? null : Number(plan.quota_amount),
      duration_days: plan.duration_days ?? null,
    };
    const previewDetails = kind === "new_quota" ? [
      { label: "充值金额", value: `¥${chargeCny.toFixed(2)}` },
      { label: "入账额度", value: `$${round(addUsd, 6).toFixed(2)}` },
    ] : details;
    return {
      public: {
        kind,
        plan: previewPlan,
        charge_cny: chargeCny,
        add_usd: round(addUsd, 6),
        new_expires_at: newExpiresAt,
        rate,
        summary,
        details: previewDetails,
      },
      current,
      plan,
      addUsd: round(addUsd, 6),
      newExpiresAt,
      chargeCny,
      kind,
    };
  }

  async previewSubscription(actor: BillingActor, input: BillingRecord = {}) {
    this.#authenticated(actor);
    return (await this.#previewFor(actor.id, input)).public;
  }

  #subscriptionRecord({ userId, plan, balance, expiresAt, amount, status = ACTIVE_STATUS, orderId = null, source, timestamp, extra = {} }: SubscriptionInput) {
    return timestamped(defaultSubscription({
      id: makeId("sub_"),
      user_id: userId,
      plan_id: plan.id,
      plan_name: plan.name,
      plan_type: plan.type,
      subtype: plan.subtype ?? null,
      status,
      balance: round(balance ?? 0, 6),
      amount: round(amount ?? 0, 2),
      price: round(amount ?? 0, 2),
      currency: "CNY",
      started_at: timestamp,
      starts_at: timestamp,
      expires_at: expiresAt,
      ended_at: status === ACTIVE_STATUS ? null : timestamp,
      order_id: orderId,
      source,
      ...extra,
    }), timestamp, { create: true });
  }

  #settleSubscription(state: BillingState, { userId, plan, kind, addUsd, newExpiresAt, amount, orderId = null, source, timestamp }: SettlementInput) {
    const current = activeForType(state, userId, plan.type);
    if (plan.type === "quota" && current) {
      current.balance = round(Number(current.balance ?? 0) + Number(addUsd ?? 0), 6);
      current.updated_at = timestamp;
      const history = this.#subscriptionRecord({
        userId,
        plan,
        balance: addUsd,
        expiresAt: null,
        amount,
        status: "merged",
        orderId,
        source,
        timestamp,
        extra: { merged_into_subscription_id: current.id, ended_at: timestamp },
      });
      state.subscriptions.push(history);
      return { subscription: current, event: history };
    }
    if (current) {
      current.status = "cancelled";
      current.ended_at = timestamp;
      current.updated_at = timestamp;
      current.replaced_by_plan_id = plan.id;
    }
    const subscription = this.#subscriptionRecord({
      userId,
      plan,
      balance: plan.type === "quota" ? addUsd : 0,
      expiresAt: newExpiresAt,
      amount,
      orderId,
      source,
      timestamp,
      extra: { transition_kind: kind, replaces_subscription_id: current?.id ?? null },
    });
    state.subscriptions.push(subscription);
    return { subscription, event: subscription };
  }

  #settleOrder(state: BillingState, order: BillingRecord, { tradeNo = null, timestamp }: {tradeNo?: unknown; timestamp: string}) {
    if (order.payment_status === "paid" && order.activation_completed_at) {
      return { order, subscription: state.subscriptions.find((item) => item.id === order.settled_subscription_id) ?? null };
    }
    const plan = {
      id: order.plan_id,
      name: order.plan_name,
      type: order.plan_type,
      subtype: order.subtype ?? null,
      price: order.plan_price,
      currency: order.plan_currency,
      quota_amount: order.add_usd,
      duration_days: order.duration_days,
    };
    const settled = this.#settleSubscription(state, {
      userId: order.user_id,
      plan,
      kind: order.preview_kind,
      addUsd: order.add_usd,
      newExpiresAt: order.new_expires_at,
      amount: order.amount,
      orderId: order.id,
      source: "payment",
      timestamp,
    });
    order.status = "paid";
    order.payment_status = "paid";
    order.paid_at = order.paid_at ?? timestamp;
    order.trade_no = order.trade_no ?? tradeNo;
    order.activation_completed_at = timestamp;
    order.settled_subscription_id = settled.subscription.id;
    order.subscription_event_id = settled.event.id;
    order.balance = Number(settled.subscription.balance ?? 0);
    order.expires_at = settled.subscription.expires_at ?? null;
    order.updated_at = timestamp;
    return { order, subscription: settled.subscription };
  }

  #newOrder(actor: NonNullable<BillingActor>, preview: PublicPreview, payType: string, timestamp: string) {
    return timestamped(defaultOrder({
      id: makeId("ord_"),
      out_trade_no: makeId("order_"),
      user_id: actor.id,
      plan_id: preview.plan.id,
      plan_name: preview.plan.name,
      plan_type: preview.plan.type,
      subtype: preview.plan.subtype ?? null,
      plan_price: Number(preview.plan.price ?? 0),
      plan_currency: preview.plan.currency ?? "CNY",
      duration_days: preview.plan.duration_days ?? null,
      amount: preview.charge_cny,
      currency: "CNY",
      pay_type: payType,
      status: "pending",
      payment_status: "pending",
      preview_kind: preview.kind,
      add_usd: preview.add_usd,
      new_expires_at: preview.new_expires_at,
      rate: preview.rate,
      summary: preview.summary,
      paid_at: null,
    }), timestamp, { create: true });
  }

  #paymentUrl(configuration: PaymentConfiguration, order: BillingRecord) {
    let url;
    try { url = new URL(configuration.endpoint); }
    catch { this.fail(503, "payment_not_configured", "Payment gateway endpoint is invalid"); }
    if (!["http:", "https:"].includes(url.protocol)) this.fail(503, "payment_not_configured", "Payment gateway endpoint must be HTTP or HTTPS");
    let base;
    try { base = new URL(configuration.baseUrl); }
    catch { this.fail(503, "payment_not_configured", "Public application URL is invalid"); }
    if (!["http:", "https:"].includes(base.protocol)) this.fail(503, "payment_not_configured", "Public application URL must be HTTP or HTTPS");
    const parameters: BillingRecord = {
      pid: configuration.pid,
      type: order.pay_type,
      out_trade_no: order.out_trade_no,
      notify_url: new URL("/api/payment/webhook", base).toString(),
      return_url: new URL("/checkout/result", base).toString(),
      name: String(order.plan_name || "套餐").slice(0, 128),
      money: Number(order.amount).toFixed(2),
    };
    parameters.sign = signEpayParameters(parameters, configuration.key);
    parameters.sign_type = "MD5";
    for (const [name, value] of Object.entries(parameters)) url.searchParams.set(name, value as string);
    return url.toString();
  }

  async subscribe(actor: BillingActor, input: BillingRecord = {}) {
    this.#authenticated(actor);
    const payType = identity(input.pay_type).toLowerCase();
    if (!PAYMENT_TYPES.has(payType)) this.fail(400, "invalid_payment_type", "Payment type must be alipay or wxpay");
    const preview = await this.previewSubscription(actor, { plan_id: input.plan_id });
    const timestamp = this.#now();
    const configuration = preview.charge_cny > 0 ? await this.paymentConfiguration() : null;
    if (preview.charge_cny > 0 && !configuration!.configured) {
      this.fail(503, "payment_not_configured", "Payment gateway is not configured", { missing: configuration!.missing });
    }
    if (input.out_trade_no) {
      const existing = (await this.store.find("orders", (item) => item.out_trade_no === input.out_trade_no))[0];
      if (!existing || existing.user_id !== actor.id) this.fail(404, "order_not_found", "Order not found");
      if (existing.plan_id !== input.plan_id) this.fail(409, "order_plan_mismatch", "Pending order belongs to another plan");
      if (existing.payment_status !== "pending") this.fail(409, "order_not_pending", "Order is no longer pending");
      return { order: orderView(existing), pay_url: this.#paymentUrl(configuration!, existing) };
    }
    const order = this.#newOrder(actor, preview, payType, timestamp);
    if (order.amount === 0) {
      const result = await this.store.transact((state) => {
        const plan = state.plans.find((item) => item.id === order.plan_id && !item.deleted_at);
        if (!plan || !plan.enabled) this.fail(409, "plan_disabled", "This plan is disabled");
        const calculated = this.#previewFromState(state, actor.id, plan);
        // Recheck the authoritative price inside the write transaction.
        if (calculated.public.charge_cny !== 0) this.fail(409, "plan_price_changed", "Plan price changed; preview the order again");
        order.preview_kind = calculated.kind;
        order.add_usd = calculated.addUsd;
        order.new_expires_at = calculated.newExpiresAt;
        state.orders.push(order);
        return this.#settleOrder(state, order, { tradeNo: `free_${order.out_trade_no}`, timestamp });
      });
      return { order: orderView(result.order), pay_url: null, free: true, subscription: copy(result.subscription) };
    }
    const payUrl = this.#paymentUrl(configuration!, order);
    await this.store.transact((state) => {
      const plan = state.plans.find((item) => item.id === order.plan_id && !item.deleted_at);
      if (!plan || !plan.enabled) this.fail(409, "plan_disabled", "This plan is disabled");
      if (Number(plan.price) !== Number(order.plan_price) || plan.currency !== order.plan_currency) {
        this.fail(409, "plan_price_changed", "Plan price changed; preview the order again");
      }
      state.orders.push(order);
    });
    return { order: orderView(order), pay_url: payUrl };
  }

  async activateOrder(actor: BillingActor, parameters: BillingRecord = {}) {
    this.#authenticated(actor);
    const outTradeNo = identity(parameters.out_trade_no);
    if (!outTradeNo) this.fail(400, "order_required", "out_trade_no is required");
    const current = (await this.store.find("orders", (item) => item.out_trade_no === outTradeNo))[0];
    if (!current || (actor.role !== "admin" && current.user_id !== actor.id)) this.fail(404, "order_not_found", "Order not found");
    if (current.payment_status === "paid" && current.activation_completed_at) return { ok: true, order: orderView(current) };
    if (Number(current.amount) === 0) {
      const result = await this.store.transact((state) => {
        const order = state.orders.find((item) => item.out_trade_no === outTradeNo);
        return this.#settleOrder(state, order!, { tradeNo: `free_${outTradeNo}`, timestamp: this.#now() });
      });
      return { ok: true, order: orderView(result.order) };
    }
    const configuration = await this.paymentConfiguration();
    if (!configuration!.configured) this.fail(503, "payment_not_configured", "Payment gateway is not configured", { missing: configuration!.missing });
    if (!parameters.trade_status) return { ok: false, order: orderView(current) };
    if (!new Set(["TRADE_SUCCESS", "TRADE_FINISHED"]).has(String(parameters.trade_status))) return { ok: false, order: orderView(current) };
    if (String(parameters.pid ?? "") !== configuration.pid) this.fail(400, "invalid_payment_callback", "Payment merchant does not match");
    if (parameters.type && String(parameters.type) !== current.pay_type) this.fail(400, "invalid_payment_callback", "Payment method does not match");
    const callbackAmount = parseDecimal(parameters.money, { code: "invalid_payment_amount", label: "Payment amount", min: 0, scale: 2, fail: this.fail });
    if (callbackAmount !== round(current.amount, 2)) this.fail(400, "invalid_payment_amount", "Payment amount does not match the order");
    const expected = signEpayParameters(parameters, configuration.key);
    if (String(parameters.sign_type ?? "MD5").toUpperCase() !== "MD5" || !compareSignature(parameters.sign, expected)) {
      this.fail(400, "invalid_payment_signature", "Payment callback signature is invalid");
    }
    const timestamp = this.#now();
    const result = await this.store.transact((state) => {
      const order = state.orders.find((item) => item.out_trade_no === outTradeNo);
      if (!order || (actor.role !== "admin" && order.user_id !== actor.id)) this.fail(404, "order_not_found", "Order not found");
      if (order.payment_status === "paid" && order.activation_completed_at) {
        return { order, subscription: state.subscriptions.find((item) => item.id === order.settled_subscription_id) ?? null };
      }
      if (order.payment_status !== "pending") this.fail(409, "order_not_pending", "Order is no longer pending");
      return this.#settleOrder(state, order, { tradeNo: identity(parameters.trade_no) || null, timestamp });
    });
    return { ok: true, order: orderView(result.order) };
  }

  async getOrder(actor: BillingActor, outTradeNo: unknown) {
    this.#authenticated(actor);
    const order = (await this.store.find("orders", (item) => item.out_trade_no === outTradeNo))[0];
    if (!order || (actor.role !== "admin" && order.user_id !== actor.id)) this.fail(404, "order_not_found", "Order not found");
    return orderView(order);
  }

  async listPendingOrders(actor: BillingActor) {
    this.#authenticated(actor);
    const rows = await this.store.find("orders", (item) => item.user_id === actor.id && item.payment_status === "pending");
    rows.sort((left, right) => String(right.created_at ?? "").localeCompare(String(left.created_at ?? "")));
    return { pending: rows.map(orderView) };
  }

  async previewGrantSubscription(actor: BillingActor, userId: unknown, input: BillingRecord = {}) {
    this.#admin(actor);
    const preview = (await this.#previewFor(userId, input, { requireEnabled: true, futureExpiry: true })).public;
    if (preview.kind !== "new_quota") return preview;
    const plan = preview.plan;
    return {
      ...preview,
      plan: {
        id: plan.id,
        name: plan.name,
        type: plan.type,
        subtype: plan.subtype ?? null,
        price: Number(plan.price ?? 0),
        currency: plan.currency,
        quota_amount: Number(plan.quota_amount ?? 0),
        duration_days: plan.duration_days ?? null,
      },
      charge_cny: 0,
      summary: `开通新额度：${plan.name}`,
      details: [
        { label: "充值金额", value: "¥0.00" },
        { label: "入账额度", value: `$${Number(preview.add_usd).toFixed(2)}` },
      ],
    };
  }

  async grantSubscription(actor: BillingActor, userId: unknown, input: BillingRecord = {}) {
    this.#admin(actor);
    // Validate before entering the transaction; then recompute against the
    // locked state so concurrent grants cannot both treat themselves as new.
    await this.#previewFor(userId, input, { requireEnabled: true, futureExpiry: true });
    const timestamp = this.#now();
    return this.store.transact(async (state) => {
      const user = state.users.find((item) => item.id === userId && !item.deleted_at);
      if (!user) this.fail(404, "user_not_found", "User not found");
      const plan = state.plans.find((item) => item.id === input.plan_id && !item.deleted_at);
      if (!plan) this.fail(404, "plan_not_found", "Plan not found");
      if (!plan.enabled) this.fail(409, "plan_disabled", "This plan is disabled");
      const overrideBalance = Object.hasOwn(input, "balance")
        ? parseDecimal(input.balance, { code: "invalid_balance", label: "Balance", min: 0, scale: 6, fail: this.fail })
        : null;
      const overrideExpiry = Object.hasOwn(input, "expires_at")
        ? parseExpiry(input.expires_at, { nullable: true, future: true, now: this.clock(), fail: this.fail })
        : undefined;
      const preview = this.#previewFromState(state, userId, plan, { overrideBalance, overrideExpiry });
      const settled = this.#settleSubscription(state, {
        userId,
        plan,
        kind: preview.kind,
        addUsd: preview.addUsd,
        newExpiresAt: preview.newExpiresAt,
        amount: 0,
        source: "admin_grant",
        timestamp,
      });
      return subscriptionView(settled.subscription, state.plans, state.users);
    });
  }

  async updateSubscription(actor: BillingActor, id: unknown, patch: BillingRecord = {}) {
    this.#admin(actor);
    const timestamp = this.#now();
    return this.store.transact((state) => {
      const index = state.subscriptions.findIndex((item) => item.id === id && !item.deleted_at);
      if (index < 0) this.fail(404, "subscription_not_found", "Subscription not found");
      const current = state.subscriptions[index]!;
      const allowed: BillingRecord = {};
      if (Object.hasOwn(patch, "balance")) allowed.balance = parseDecimal(patch.balance, { code: "invalid_balance", label: "Balance", min: 0, scale: 6, fail: this.fail });
      if (Object.hasOwn(patch, "expires_at")) allowed.expires_at = parseExpiry(patch.expires_at, { nullable: true, fail: this.fail });
      if (Object.hasOwn(patch, "status")) {
        if (!["active", "cancelled"].includes(patch.status as string)) this.fail(400, "invalid_subscription_status", "Subscription status must be active or cancelled");
        allowed.status = patch.status;
      }
      if (allowed.status === "active") {
        for (const row of state.subscriptions) {
          if (row.id !== id && row.user_id === current.user_id && row.status === ACTIVE_STATUS && (row.plan_type ?? "quota") === (current.plan_type ?? "quota")) {
            row.status = "cancelled";
            row.ended_at = timestamp;
            row.updated_at = timestamp;
          }
        }
      }
      if (allowed.status === "cancelled") allowed.ended_at = timestamp;
      const next = timestamped({ ...current, ...allowed }, timestamp);
      state.subscriptions[index] = next;
      return subscriptionView(next, state.plans, state.users);
    });
  }

  async revokeSubscription(actor: BillingActor, id: unknown) {
    this.#admin(actor);
    const subscription = await this.updateSubscription(actor, id, { status: "cancelled" });
    return { ok: true, subscription };
  }

  async adjustQuotaBalance(actor: BillingActor, userId: unknown, input: BillingRecord = {}) {
    this.#admin(actor);
    const amount = parseDecimal(input.amount, { code: "invalid_amount", label: "Amount", min: -MAX_DECIMAL, max: MAX_DECIMAL, scale: 6, nonzero: true, fail: this.fail });
    const timestamp = this.#now();
    return this.store.transact((state) => {
      if (!state.users.some((item) => item.id === userId && !item.deleted_at)) this.fail(404, "user_not_found", "User not found");
      const subscription = activeForType(state, userId, "quota");
      if (!subscription) this.fail(409, "active_quota_subscription_required", "An active quota subscription is required");
      const balance = round(Number(subscription.balance ?? 0) + amount, 6);
      if (balance < 0) this.fail(409, "insufficient_balance", "Adjustment would make the balance negative");
      subscription.balance = balance;
      subscription.last_adjustment_amount = amount;
      subscription.last_adjustment_note = input.note == null ? null : identity(input.note);
      subscription.last_adjustment_by = actor.id;
      subscription.last_adjustment_at = timestamp;
      subscription.updated_at = timestamp;
      return { ok: true, balance, subscription: subscriptionView(subscription, state.plans, state.users) };
    });
  }

  async billing(actor: BillingActor) {
    this.#authenticated(actor);
    const usageSince = new Date(Date.parse(new Date(this.clock()).toISOString().slice(0, 10) + "T00:00:00.000Z") - 29 * DAY_MS).toISOString();
    const [planRows, userRows, subscriptionRows, orderRows, settingRows, usageRows] = await Promise.all([
      this.store.collection("plans"), this.store.collection("users"), this.store.collection("subscriptions"), this.store.collection("orders"), this.store.collection("settings"),
      this.store.historyWindow ? this.store.historyWindow("usage", { userId: String(actor.id), since: usageSince }) : this.store.collection("usage"),
    ]);
    const state = { plans: planRows, users: userRows, subscriptions: subscriptionRows, orders: orderRows, settings: settingRows, usage: usageRows } as BillingState;
    const plans = state.plans;
    const users = state.users;
    const subscriptions = state.subscriptions
      .filter((item) => item.user_id === actor.id && !item.deleted_at)
      .sort((left, right) => String(right.created_at ?? "").localeCompare(String(left.created_at ?? "")));
    const activeRows = subscriptions.filter((item) => item.status === ACTIVE_STATUS);
    const activeSubscriptions = activeRows.map((item) => subscriptionView(item, plans, users));
    const usage = state.usage.filter((item) => item.user_id === actor.id);
    const orders = state.orders
      .filter((item) => item.user_id === actor.id)
      .sort((left, right) => String(right.created_at ?? "").localeCompare(String(left.created_at ?? "")));
    const pool = activeRows.find((item) => (item.plan_type ?? "quota") === "pool") ?? null;
    const quota = activeRows.find((item) => (item.plan_type ?? "quota") === "quota") ?? null;
    const poolPlan = pool ? plans.find((item) => item.id === pool.plan_id) : null;
    const quotaPlan = quota ? plans.find((item) => item.id === quota.plan_id) : null;
    const expiresAt = pool ? Date.parse((pool.expires_at ?? "") as string) : NaN;
    const wallet = {
      pool: pool ? {
        subscription_id: pool.id,
        plan_id: pool.plan_id,
        plan_name: pool.plan_name ?? poolPlan?.name ?? null,
        expires_at: pool.expires_at ?? null,
        usable: !Number.isFinite(expiresAt) || expiresAt > this.clock(),
        caps: capsForPlan(poolPlan, usage, this.clock()),
      } : null,
      quota: quota ? {
        subscription_id: quota.id,
        plan_id: quota.plan_id,
        plan_name: quota.plan_name ?? quotaPlan?.name ?? null,
        balance: Number(quota.balance ?? 0),
        expires_at: quota.expires_at ?? null,
      } : null,
      consumption_order: "pool_first",
    };
    const todayStart = Date.parse(new Date(this.clock()).toISOString().slice(0, 10) + "T00:00:00.000Z");
    const since = todayStart - 29 * DAY_MS;
    const daily = new Map<string, {day: string; spend_usd: number; topup_cny: number}>();
    const day = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);
    for (let offset = 0; offset < 30; offset += 1) {
      const key = day(since + offset * DAY_MS);
      daily.set(key, { day: key, spend_usd: 0, topup_cny: 0 });
    }
    for (const row of usage) {
      const timestamp = Date.parse((row.created_at ?? "") as string);
      if (!Number.isFinite(timestamp) || timestamp < since || timestamp > this.clock()) continue;
      const key = day(timestamp);
      const bucket = daily.get(key) ?? { day: key, spend_usd: 0, topup_cny: 0 };
      bucket.spend_usd = round(bucket.spend_usd + Number(row.spend_usd ?? 0), 6);
      daily.set(key, bucket);
    }
    for (const order of orders) {
      const timestamp = Date.parse((order.paid_at ?? "") as string);
      if (order.payment_status !== "paid" || !Number.isFinite(timestamp) || timestamp < since || timestamp > this.clock()) continue;
      const key = day(timestamp);
      const bucket = daily.get(key) ?? { day: key, spend_usd: 0, topup_cny: 0 };
      bucket.topup_cny = round(bucket.topup_cny + Number(order.amount ?? 0), 2);
      daily.set(key, bucket);
    }
    const totalSpend = round(usage.reduce((sum, row) => sum + Number(row.spend_usd ?? 0), 0), 6);
    const totalTopup = round(orders.filter((order) => order.payment_status === "paid").reduce((sum, order) => sum + Number(order.amount ?? 0), 0), 2);
    return {
      activeSubscription: activeSubscriptions[0] ?? null,
      activeSubscriptions,
      wallet,
      dailyUsage: [...daily.values()].sort((left, right) => left.day.localeCompare(right.day)),
      subscriptionHistory: subscriptions.map((item) => subscriptionView(item, plans, users)),
      balance: {
        current_balance: Number(quota?.balance ?? 0),
        total_topup: totalTopup,
        total_spend: totalSpend,
        currency: "CNY",
      },
      payments: orders.map(orderView),
    };
  }
}

export default BillingService;
