import { isPlatformAdministrator, isVendor } from '../../permissions/console-access.ts';
import { accountPageSize } from './account-list-query.ts';
export { accountPageSize };
import type { AccountActor, AccountRow, AccountSort, AccountFilter, AccountVendor, AccountPolicy, AccountSubscription, AccountUtilization } from './account-types.ts';

export function accountCapabilities(e: AccountActor) {
    const t = isPlatformAdministrator(e);
    return {
        canEditOwner: t,
        canSwitchBackend: t,
        groupSelectionRequired: isVendor(e),
        canToggleGlobalProxySwitch: t
    }
}

export function accountBackend(e: unknown) {
    return e === "docker" ? "docker" : "native"
}

export function accountBackendLabel(e: unknown) {
    return accountBackend(e) === "docker" ? "Docker" : "Native"
}

export function canReauthorizeAccount(e: AccountActor, t: AccountRow) {
    return (isPlatformAdministrator(e) || isVendor(e)) && t.auth_kind === "oauth" && t.can_manage !== !1
}

export function storedAccountView() {
    return typeof window > "u" ? "grid" : window.localStorage.getItem(accountViewStorageKey) === "list" ? "list" : "grid"
}

export function storedAccountColumns() {
    if (typeof window > "u") return defaultAccountColumns;
    const e = window.localStorage.getItem(accountColumnsStorageKey);
    if (!e) return defaultAccountColumns;
    try {
        return readAccountColumns(JSON.parse(e))
    } catch {
        return defaultAccountColumns
    }
}

export function shouldRefreshAccounts(e: {pending: boolean;lastStartedAt: number;now: number}) {
    return e.pending ? !1 : e.lastStartedAt <= 0 ? !0 : e.now - e.lastStartedAt >= accountRefreshInterval
}

export function accountSortFromValue(e: string) {
    var t;
    return {
        ...((t = accountSortOptions.find(r => r.value === e)) == null ? void 0 : t.sort) ?? {
            key: "today_cost",
            direction: "desc"
        }
    }
}

export function accountLimitBadge(e: number, t: number, r?: boolean) {
    if (t > 0) {
        const s = e / t;
        return {
            text: `${e}/${t}`,
            tone: s >= 1 ? "err" : s >= .8 ? "warn" : "ok"
        }
    }
    return r ? null : {
        text: String(e),
        tone: "mute"
    }
}

export function accountCompactMoney(e: unknown) {
    const t = accountFiniteNumber(e);
    return t === null ? "—" : `$${t.toFixed(t>=10?2:4).replace(/\.?0+$/,"")}`
}

export function accountDuration(e?: number | null) {
    const t = Math.max(0, Math.floor(e ?? 0));
    if (t <= 0) return "0秒";
    const r = Math.floor(t / 60),
        s = t % 60;
    if (r <= 0) return `${s}秒`;
    if (r < 60) return s > 0 ? `${r}分${s}秒` : `${r}分`;
    const i = Math.floor(r / 60),
        a = r % 60;
    return a > 0 ? `${i}时${a}分` : `${i}时`
}

export function accountTimestamp(e?: string | number | null) {
    if (!e) return "-";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "-";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0"),
        a = String(t.getHours()).padStart(2, "0"),
        o = String(t.getMinutes()).padStart(2, "0");
    return `${r}-${s}-${i} ${a}:${o}`
}

export function accountGroupError(e: AccountActor, t: readonly string[]) {
    return accountCapabilities(e).groupSelectionRequired ? t.length > 0 ? null : "账号至少需要绑定一个分组" : null
}

export function mixedAccountAuth(e: readonly AccountRow[]) {
    return new Set(e.map(r => r.auth_kind === "api_key" ? "api_key" : "oauth")).size > 1
}

export function accountSortValue(e?: AccountSort | null) {
    const t = e ?? {
        key: "today_cost",
        direction: "desc"
    };
    return `${t.key}:${t.direction}`
}

export function accountTargetVendors(e: AccountVendor[], t: string) {
    return [...t === unselectedAccountOwner ? [{
        value: unselectedAccountOwner,
        label: "请选择目标供应商"
    }] : [], ...e.filter(r => r.status === "active").map(r => accountVendorOption(r))]
}

export function accountStatusTone(e: unknown) {
    return e === "active" ? "ok" : e === "disabled" ? "mute" : "err"
}

export function accountNumberOr(e: unknown, t: number) {
    return accountFiniteNumber(e) ?? t
}

export function accountLastUsed(e?: string | number | null) {
    if (!e) return "从未使用";
    const t = Date.now() - new Date(e).getTime(),
        r = Math.floor(t / 6e4);
    if (r < 1) return "刚刚";
    if (r < 60) return `${r}分钟前`;
    const s = Math.floor(r / 60);
    return s < 24 ? `${s}小时前` : `${Math.floor(s/24)}天前`
}

export function accountPolicyPatch(e: Partial<AccountPolicy>, t: unknown, r: boolean, s: readonly string[], i: {vendorLimited?: boolean} = {}) {
    const a: Partial<AccountPolicy> & {options?: unknown;group_ids?: string[]} = i.vendorLimited ? {
        max_rpm: e.max_rpm,
        max_tpm: e.max_tpm,
        max_concurrent: e.max_concurrent,
        max_sessions: e.max_sessions
    } : {
        ...e,
        options: t
    };
    return r && (a.group_ids = [...s]), a
}

export function accountMultiplier(e: unknown) {
    const t = accountFiniteNumber(e);
    return t === null ? "—" : `×${t.toFixed(3).replace(/\.?0+$/,"")}`
}

export function accountPlanLabel(e?: AccountSubscription | null) {
    if (!e || e.plan === "unknown") return "套餐待识别";
    const t = ({
        pro: "Pro",
        max: "Max",
        team: "Team",
        enterprise: "Enterprise",
        free: "Free"
    } as Record<string, string>)[e.plan] ?? "套餐待识别";
    return ["team", "enterprise"].includes(e.plan) ? `${t} · ${e.seat_tier==="premium"?"Premium":e.seat_tier==="standard"?"Standard":"席位待识别"}` : t
}

export function normalizeAccountColumns(e: unknown) {
    const t = Array.isArray(e) ? e.filter(s => typeof s == "string") : defaultAccountColumns,
        r: string[] = [];
    for (const s of [...requiredAccountColumns, ...t]) isAccountColumn(s) && !r.includes(s) && r.push(s);
    return r
}

export function mixedAccountBackends(e: readonly AccountRow[]) {
    return new Set(e.map(t => accountBackend(t.inference_backend))).size > 1
}

export function accountTruncatedText(e?: string | null, t = 56) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}

export function commonAccountOwner(e: readonly AccountRow[]) {
    if (e.length === 0) return unselectedAccountOwner;
    const t = new Set(e.map(r => r.owner_user_id ?? ""));
    return t.size === 1 ? t.values().next().value ?? "" : unselectedAccountOwner
}

export function accountOwnerOptions(e: AccountVendor[], t: boolean) {
    return [...t ? [{
        value: platformAccountOwner,
        label: "平台自有"
    }] : [], ...e.map(r => accountVendorOption(r))]
}

export function sortAccounts<T extends AccountRow>(e: T[], t?: AccountSort | null) {
    if (!t) return e;
    const r = t.direction === "asc" ? 1 : -1;
    return e.map((s, i) => ({
        row: s,
        index: i
    })).sort((s, i) => {
        const a = accountSortKey(s.row, t.key),
            o = accountSortKey(i.row, t.key);
        return a === null && o !== null ? 1 : a !== null && o === null ? -1 : a === null && o === null ? s.index - i.index : a! < o! ? -1 * r : a! > o! ? 1 * r : s.index - i.index
    }).map(s => s.row)
}

export function accountMoney(e: unknown) {
    const t = accountFiniteNumber(e);
    return t === null ? "—" : `$${t.toFixed(2)}`
}

export function accountHealthLabel(e?: string | null) {
    return e === "token_error" ? "Token 异常" : e === "revoked" ? "授权已撤销" : e === "identity_verification_required" ? "需身份验证" : e || "unknown"
}

export function accountStatusLabel(e: string) {
    return e === "active" ? "启用" : e === "disabled" ? "已停用" : e === "error" ? "异常" : e
}

export function filterAccounts<T extends AccountRow>(e: T[], t: AccountFilter, r = Date.now()) {
    const s = t.query.trim().toLowerCase();
    return e.filter(i => {
        var u, d, h, m;
        if (Array.isArray(i.group_ids) && i.group_ids.length > 0 ? i.group_ids : i.group_id && i.group_id, s && !`${i.name} ${i.email??""}`.toLowerCase().includes(s)) return !1;
        const a = t.recoveryWindow ?? "all",
            o = t.fableRecoveryWindow ?? "all";
        return a !== "all" && i.status !== "active" || o !== "all" && i.status !== "active" || !accountRecoveryMatches(accountRecoveryAt(i, r), a, r) || !accountRecoveryMatches(accountFableRecoveryAt(i, r), o, r) ? !1 : t.statusFilter === "available" ? i.status === "active" && ((u = i.stats) == null ? void 0 : u.cooldown) !== !0 : t.statusFilter === "fable_available" ? i.status === "active" && ((d = i.stats) == null ? void 0 : d.cooldown) !== !0 && ((h = i.stats) == null ? void 0 : h.fable5_available) === !0 : t.statusFilter === "cooldown" ? ((m = i.stats) == null ? void 0 : m.cooldown) === !0 : t.statusFilter === "revoked" || t.statusFilter === "token_error" || t.statusFilter === "identity_verification_required" ? i.health_status === t.statusFilter : !(t.statusFilter !== "all" && i.status !== t.statusFilter)
    })
}

export function accountTypeLabel(e?: string | null) {
    const t = e == null ? void 0 : e.trim();
    return t ? t.toUpperCase() : null
}

export function paginateAccounts<T extends AccountRow>(e: T[], t: number, r = accountPageSize) {
    const s = accountValidPageSize(r),
        i = e.length,
        a = Math.max(1, Math.ceil(i / s)),
        o = Math.min(accountValidPage(t), a),
        u = (o - 1) * s,
        d = Math.min(i, u + s);
    return {
        rows: e.slice(u, d),
        page: o,
        pageSize: s,
        totalRows: i,
        totalPages: a,
        from: i === 0 ? 0 : u + 1,
        to: d
    }
}

export function accountHealthTone(e: string) {
    return e === "healthy" ? "ok" : ["degraded", "cooldown", "recovering"].includes(e) ? "warn" : ["failed", "recovery_failed", "unhealthy", "token_error", "revoked", "identity_verification_required"].includes(e) ? "err" : "mute"
}

export function normalizeAccountPolicy(e: Record<string, unknown>) {
    return {
        account_type: typeof e.account_type == "string" && accountPolicyTypes.has(e.account_type) ? e.account_type : defaultAccountPolicy.account_type,
        weight: accountPolicyNumber(e.weight, defaultAccountPolicy.weight),
        max_rpm: accountPolicyNumber(e.max_rpm, defaultAccountPolicy.max_rpm),
        max_tpm: accountPolicyNumber(e.max_tpm, defaultAccountPolicy.max_tpm),
        max_concurrent: accountPolicyNumber(e.max_concurrent, defaultAccountPolicy.max_concurrent),
        max_sessions: accountPolicyNumber(e.max_sessions, defaultAccountPolicy.max_sessions),
        session_ttl_seconds: accountPolicyNumber(e.session_ttl_seconds, defaultAccountPolicy.session_ttl_seconds),
        request_timeout_seconds: accountPolicyNumber(e.request_timeout_seconds, 0),
        cooldown_seconds: accountPolicyNumber(e.cooldown_seconds, defaultAccountPolicy.cooldown_seconds),
        max_retries: accountPolicyNumber(e.max_retries, defaultAccountPolicy.max_retries),
        max_daily_req: accountPolicyNumber(e.max_daily_req, defaultAccountPolicy.max_daily_req),
        max_daily_tok: accountPolicyNumber(e.max_daily_tok, defaultAccountPolicy.max_daily_tok),
        max_daily_cost: accountPolicyNumber(e.max_daily_cost, defaultAccountPolicy.max_daily_cost)
    }
}

export const accountPageSizes = [20, 50, 100],
    unselectedAccountOwner = "__unselected__",
    platformAccountOwner = "__platform__",
    accountRecoveryOptions = [{
        value: "all",
        label: "全部"
    }, {
        value: "15m",
        label: "15分钟内"
    }, {
        value: "1h",
        label: "1小时内"
    }, {
        value: "2h",
        label: "2小时内"
    }, {
        value: "3h",
        label: "3小时内"
    }, {
        value: "4h",
        label: "4小时内"
    }, {
        value: "5h",
        label: "5小时内"
    }],
    accountRecoveryDurations: Record<string, number> = {
        "15m": 15 * 6e4,
        "1h": 60 * 6e4,
        "2h": 120 * 6e4,
        "3h": 180 * 6e4,
        "4h": 240 * 6e4,
        "5h": 300 * 6e4
    },
    accountColumns = ["select", "name", "group", "status", "rpm", "concurrent", "today_cost", "opus_usage", "fable_usage", "req_24h", "success", "limited_24h", "slots", "disguise", "created_at", "last_used", "action"],
    defaultAccountColumns = ["select", "name", "group", "status", "rpm", "concurrent", "today_cost", "opus_usage", "fable_usage", "req_24h", "success", "limited_24h", "slots", "disguise", "created_at", "last_used", "action"],
    requiredAccountColumns = ["select", "name", "action"];

export const accountViewStorageKey = "admin-accounts-view-mode",
    accountColumnsStorageKey = "admin-accounts-visible-columns",
    accountColumnLabels: Record<string, string> = {
        select: "选择",
        name: "账号",
        group: "分组",
        status: "状态",
        rpm: "RPM",
        concurrent: "并发",
        today_cost: "今日额度",
        opus_usage: "Opus 已用额度",
        fable_usage: "Fable 已用额度",
        req_24h: "24h 请求",
        success: "24h 成功率",
        limited_24h: "24h 限流",
        slots: "会话",
        disguise: "伪装",
        created_at: "添加时间",
        last_used: "最近使用",
        action: "操作"
    };

export const accountSortOptions = [accountSortOption("today_cost", "desc", "今日额度 高到低"), accountSortOption("today_cost", "asc", "今日额度 低到高"), accountSortOption("five_hour_reset", "asc", "5h 恢复 近到远"), accountSortOption("five_hour_reset", "desc", "5h 恢复 远到近"), accountSortOption("seven_day_reset", "asc", "7d 恢复 近到远"), accountSortOption("seven_day_reset", "desc", "7d 恢复 远到近"), accountSortOption("fable5_reset", "asc", "Fable 5 恢复 近到远"), accountSortOption("fable5_reset", "desc", "Fable 5 恢复 远到近"), accountSortOption("created_at", "desc", "添加时间 新到旧"), accountSortOption("created_at", "asc", "添加时间 旧到新"), accountSortOption("last_used", "desc", "最近使用 新到旧"), accountSortOption("last_used", "asc", "最近使用 旧到新"), accountSortOption("rpm", "desc", "RPM 高到低"), accountSortOption("rpm", "asc", "RPM 低到高"), accountSortOption("concurrent", "desc", "并发 高到低"), accountSortOption("concurrent", "asc", "并发 低到高"), accountSortOption("req_24h", "desc", "24h 请求 高到低"), accountSortOption("req_24h", "asc", "24h 请求 低到高"), accountSortOption("success", "desc", "24h 成功率 高到低"), accountSortOption("success", "asc", "24h 成功率 低到高"), accountSortOption("limited_24h", "desc", "24h 限流 高到低"), accountSortOption("limited_24h", "asc", "24h 限流 低到高"), accountSortOption("slots", "desc", "会话 高到低"), accountSortOption("slots", "asc", "会话 低到高"), accountSortOption("name", "asc", "账号 A 到 Z"), accountSortOption("name", "desc", "账号 Z 到 A"), accountSortOption("status", "asc", "状态 正序"), accountSortOption("status", "desc", "状态 倒序")],
    viewerAccountSortKeys = ["name", "status", "slots", "created_at", "last_used"],
    viewerAccountSortOptions = accountSortOptions.filter(e => viewerAccountSortKeys.includes(e.sort.key)),
    viewerAccountColumns = ["viewer_account", "viewer_status", "viewer_operation", "viewer_path", "viewer_sessions", "viewer_time"];

export const defaultAccountPolicy: AccountPolicy = {
        account_type: "max",
        weight: 10,
        max_rpm: 60,
        max_tpm: 8e6,
        max_concurrent: 5,
        max_sessions: 100,
        session_ttl_seconds: 3600,
        request_timeout_seconds: 0,
        cooldown_seconds: 60,
        max_retries: 2,
        max_daily_req: 0,
        max_daily_tok: 0,
        max_daily_cost: 0
    },
    accountPlanTypes = ["pro", "max", "team", "enterprise"];

export function readAccountColumns(e: unknown) {
    return Array.isArray(e) ? normalizeAccountColumns([...e, "opus_usage", "fable_usage"]) : e && typeof e == "object" && "version" in e && e.version === 2 && "columns" in e && Array.isArray(e.columns) ? normalizeAccountColumns(e.columns) : defaultAccountColumns
}

export const accountRefreshInterval = 800;

export function accountFiniteNumber(e: unknown) {
    return typeof e == "number" && Number.isFinite(e) ? e : null
}

export function accountVendorOption(e: AccountVendor) {
    const t = e.vendor_role === "admin" || e.vendor_role === "standard" || e.vendor_role === "agent" ? e.vendor_role : void 0;
    return {
        value: e.id,
        label: e.status && e.status !== "active" ? `${e.username}（已停用）` : e.username,
        hint: e.email ?? void 0,
        identity: t ? accountVendorRole(t) : void 0,
        parent: t === "agent" ? "无上级" : t ? accountVendorParent(e.parent_vendor_name) : void 0
    }
}

export function isAccountColumn(e: string) {
    return accountColumns.includes(e)
}

export function accountSortKey(e: AccountRow, t: string) {
    var r, s, i, a, o, u, d, h, m, x, g, B;
    switch (t) {
        case "name":
            return e.name.toLowerCase();
        case "status":
            return e.status;
        case "rpm":
            return ((r = e.stats) == null ? void 0 : r.rpm) ?? 0;
        case "concurrent":
            return ((s = e.stats) == null ? void 0 : s.concurrent) ?? 0;
        case "today_cost":
            return ((i = e.stats) == null ? void 0 : i.daily_cost) ?? 0;
        case "req_24h":
            return e.req_24h ?? 0;
        case "success":
            return accountSuccessRate(e);
        case "limited_24h":
            return e.limited_24h ?? 0;
        case "slots":
            return ((o = (a = e.stats) == null ? void 0 : a.session_slots) == null ? void 0 : o.used) ?? ((u = e.stats) == null ? void 0 : u.active_sessions) ?? 0;
        case "five_hour_reset":
            return accountDateMs((m = (h = (d = e.stats) == null ? void 0 : d.claude_utilization) == null ? void 0 : h.five_hour) == null ? void 0 : m.resets_at);
        case "seven_day_reset":
            return accountDateMs((B = (g = (x = e.stats) == null ? void 0 : x.claude_utilization) == null ? void 0 : g.seven_day) == null ? void 0 : B.resets_at);
        case "fable5_reset":
            return accountFableRecoveryAt(e);
        case "created_at":
            return accountDateOrZero(e.created_at);
        case "last_used":
            return accountDateOrZero(e.last_used_at)
    }
}

export function accountRecoveryAt(e: AccountRow, t = Date.now()) {
    var i;
    const r = ((i = e.stats) == null ? void 0 : i.cooldown) === !0 ? latestAccountRecovery([accountDateMs(e.stats.cooldown_until), accountCooldownEnd(e.stats.cooldown_remaining_seconds, t)]) : null,
        s = e.recovery_state === "cooldown" ? accountDateMs(e.next_recovery_at) : null;
    return latestAccountRecovery([r, s])
}

export function accountFableRecoveryAt(e: AccountRow, t = Date.now()) {
    var a, o;
    const r = ((a = e.stats) == null ? void 0 : a.fable5_cooldown) === !0 ? latestAccountRecovery([accountDateMs(e.stats.fable5_cooldown_until), accountCooldownEnd(e.stats.fable5_cooldown_remaining_seconds, t)]) : null,
        s = accountFableUsage((o = e.stats) == null ? void 0 : o.claude_utilization),
        i = (s == null ? void 0 : s.is_active) === !0 && (s!.utilization ?? 0) >= 100 ? accountDateMs(s == null ? void 0 : s.resets_at) : null;
    return latestAccountRecovery([r, i])
}

export function accountRecoveryMatches(e: number | null, t: string, r: number) {
    return t === "all" ? !0 : e !== null && e > r && e <= r + accountRecoveryDurations[t]!
}

export function accountValidPageSize(e: number) {
    return accountPageSizes.includes(e) ? e : accountPageSize
}

export function accountValidPage(e: number) {
    return Number.isFinite(e) ? Math.max(1, Math.trunc(e)) : 1
}

export const accountPolicyTypes = new Set(["pro", "max", "team", "enterprise"]);

export function accountPolicyNumber(e: unknown, t: number) {
    if (typeof e == "number" && Number.isFinite(e)) return e;
    if (typeof e == "string" && e.trim() !== "") {
        const r = Number(e);
        if (Number.isFinite(r)) return r
    }
    return t
}

export function accountSortOption(e: string, t: string, r: string) {
    return {
        value: `${e}:${t}`,
        label: r,
        sort: {
            key: e,
            direction: t
        }
    }
}

export function accountVendorRole(e: string) {
    return e === "agent" ? "总代理" : e === "admin" ? "供应商管理员" : "普通供应商"
}

export function accountVendorParent(e?: string | null) {
    return e ? `上级：${e}` : "无上级"
}

export function accountSuccessRate(e: AccountRow) {
    const t = e.req_24h ?? 0;
    return t <= 0 ? -1 : (e.ok_24h ?? 0) / t
}

export function accountDateMs(e?: string | number | null) {
    if (!e) return null;
    const t = new Date(e).getTime();
    return Number.isFinite(t) ? t : null
}

export function accountDateOrZero(e?: string | number | null) {
    return accountDateMs(e) ?? 0
}

export function latestAccountRecovery(e: (number | null)[]) {
    const t = e.filter(r => r !== null && Number.isFinite(r));
    return t.length > 0 ? Math.max(...t as number[]) : null
}

export function accountCooldownEnd(e: unknown, t: number) {
    return typeof e == "number" && Number.isFinite(e) && e > 0 ? t + e * 1e3 : null
}

export function accountFableUsage(e?: AccountUtilization | null) {
    var i, a;
    const t = (i = e == null ? void 0 : e.limits) == null ? void 0 : i.find(o => {
        var d, h;
        const u = (h = (d = o == null ? void 0 : o.scope) == null ? void 0 : d.model) == null ? void 0 : h.display_name;
        return (o == null ? void 0 : o.kind) === "weekly_scoped" && typeof u == "string" && u.trim().toLowerCase() === "fable"
    });
    if (!t) return null;
    const r = Number(t.percent);
    return {
        utilization: Number.isFinite(r) ? Math.min(100, Math.max(0, r)) : null,
        resets_at: typeof t.resets_at == "string" || typeof t.resets_at == "number" ? t.resets_at : null,
        is_active: typeof t.is_active == "boolean" ? t.is_active : null,
        extra_usage_enabled: typeof((a = e == null ? void 0 : e.extra_usage) == null ? void 0 : a.is_enabled) == "boolean" ? e!.extra_usage!.is_enabled : null
    }
}
