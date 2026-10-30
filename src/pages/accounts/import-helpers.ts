import type {AccountTokenImportPayload,AccountSessionImportPayload} from './account-mutation-types.ts';
import type { JsonObject } from '../../api/resource-transport.ts';
import type { AccountPolicy } from './account-types.ts';
import type { CreatePolicyTemplate, CreateDisguiseTemplate, ImportPayloadConfig, SessionImportConfig, ImportEntry, ImportResultItem, ImportResult } from './create-account-types.ts';
export function accountPolicyStepLabels(e: boolean) {
    return e ? {
        stepLabel: "策略",
        heading: "策略"
    } : {
        stepLabel: "分组",
        heading: "分组与伪装"
    }
}
export function vendorImportPolicy(e: {groupIds: string[]; policyTemplateId?: string; policyVisible: boolean; policy: AccountPolicy; maxSessions: number}) {
    const t = {
        group_ids: e.groupIds,
        policy_template_id: e.policyTemplateId || void 0
    };
    return e.policyVisible ? {
        max_rpm: e.policy.max_rpm,
        max_tpm: e.policy.max_tpm,
        max_concurrent: e.policy.max_concurrent,
        max_sessions: e.maxSessions,
        ...t
    } : t
}
export function visibleTemplatePolicy(e: boolean, t: CreatePolicyTemplate) {
    return e && t.policy ? t.policy : null
}
export function accountAuthBackend(e: string) {
    return e === "api_key" ? {
        authKind: "api_key",
        inferenceBackend: "native"
    } : {
        authKind: "oauth",
        inferenceBackend: e === "oauth_docker" ? "docker" : "native"
    }
}
export const siTokenPattern = /sk-ant-si-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;
export function parseSiTokens(e: string) {
    const t: ImportEntry[] = [],
        r: number[] = [];
    return e.split(/\r?\n/).forEach((s, i) => {
        const a = s.trim();
        if (!a) return;
        const o = siTokenPattern.exec(a),
            u = o ? a.slice(0, o.index).replace(/[\s,，|｜;；:\t]+$/g, "").trim() : "";
        if (!o || o.index + o[0].length !== a.length || o[0].length > 32768 || u.length > 64) {
            r.push(i + 1);
            return
        }
        t.push({
            name: u || `si-${String(t.length+1).padStart(3,"0")}`,
            accessToken: o[0]
        })
    }), {
        entries: t,
        invalidLines: r
    }
}
export function siTokenImportPayload(e: ImportPayloadConfig): AccountTokenImportPayload {
    var t, r, s;
    return {
        ...e.policy ?? {},
        items: e.entries.map(i => ({
            name: i.name,
            access_token: i.accessToken
        })),
        outbound_proxy_mode: e.outboundProxyMode,
        ...e.outboundProxyMode === "manual" && ((t = e.outboundProxyId) != null && t.trim()) ? {
            outbound_proxy_id: e.outboundProxyId.trim()
        } : {},
        inference_backend: "native",
        ...e.overwriteExisting ? {
            overwrite_existing: !0
        } : {},
        ...e.overwriteExisting && e.replaceOutboundProxy ? {
            replace_outbound_proxy: !0
        } : {},
        ...(r = e.ccTemplateId) != null && r.trim() ? {
            cc_template_id: e.ccTemplateId!.trim()
        } : {},
        ...(s = e.groupIds) != null && s.length ? {
            group_ids: e.groupIds
        } : {},
        ...e.options && typeof e.options == "object" ? {
            options: e.options
        } : {}
    }
}
export const accessTokenPattern = /sk-ant-oat01-[A-Za-z0-9_-]{20,}/;
export function parseAccessTokens(e: string) {
    const t: ImportEntry[] = [],
        r: number[] = [];
    return e.split(/\r?\n/).forEach((i, a) => {
        const o = i.trim();
        if (!o) return;
        const u = accessTokenPattern.exec(o);
        if (!u || u.index + u[0].length !== o.length) {
            r.push(a + 1);
            return
        }
        const d = o.slice(0, u.index).replace(/[\s,，|｜;；:\t]+$/g, "").trim();
        if (d.length > 64) {
            r.push(a + 1);
            return
        }
        t.push({
            name: d || `oat-${String(t.length+1).padStart(3,"0")}`,
            accessToken: u[0]
        })
    }), {
        entries: t,
        invalidLines: r
    }
}
export function defaultTokenExpiry(e: Date | string | number = new Date) {
    const t = new Date(e as string | number);
    t.setFullYear(t.getFullYear() + 1);
    const r = (s: number) => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())}T${r(t.getHours())}:${r(t.getMinutes())}`
}
export function accessTokenImportPayload(e: ImportPayloadConfig) {
    var i, a, o;
    const t: AccountTokenImportPayload = {
            items: e.entries.map(u => ({
                name: u.name,
                access_token: u.accessToken
            })),
            expires_at: e.expiresAt,
            outbound_proxy_mode: e.outboundProxyMode,
            inference_backend: "native",
            ...e.policy ?? {}
        },
        r = (i = e.outboundProxyId) == null ? void 0 : i.trim();
    e.outboundProxyMode === "manual" && r && (t.outbound_proxy_id = r);
    const s = (a = e.ccTemplateId) == null ? void 0 : a.trim();
    return s && (t.cc_template_id = s), (o = e.groupIds) != null && o.length && (t.group_ids = e.groupIds), e.options && typeof e.options == "object" && (t.options = e.options), t
}
export function parseSessionKeys(e: string) {
    const t = new Set<string>,
        r: string[] = [];
    for (const s of e.split(/[\s,，;；]+/)) {
        const i = s.trim();
        !i || t.has(i) || (t.add(i), r.push(i))
    }
    return r
}
export function sessionKeyImportPayload(e: SessionImportConfig) {
    var x, g, B, _, b;
    const t = (x = e.outboundProxyId) == null ? void 0 : x.trim(),
        r = e.outboundProxyMode ?? (t ? "manual" : "direct"),
        s = (e.assignedProxyIds ?? []).map(y => y!.trim()).filter(Boolean),
        i = ((g = e.excludeProxyIds) == null ? void 0 : g.map(y => (y == null ? void 0 : y.trim()) || null)) ?? [],
        a = ((B = e.preferredProxyIds) == null ? void 0 : B.map(y => (y == null ? void 0 : y.trim()) || null)) ?? [],
        o: AccountSessionImportPayload['proxy_source'] = {
            mode: "auto"
        };
    i.length === e.sessionKeys.length && (o.exclude_ids = i), a.length === e.sessionKeys.length && (o.preferred_ids = a);
    const u = e.policy ?? {},
        d: AccountSessionImportPayload = {
            session_keys: e.sessionKeys,
            proxy_source: r === "auto" && s.length === e.sessionKeys.length ? {
                mode: "assigned",
                assigned_ids: s
            } : r === "auto" ? o : t ? {
                mode: "existing",
                existing_ids: [t]
            } : {
                mode: "direct"
            },
            ...u
        },
        h = (_ = e.ccTemplateId) == null ? void 0 : _.trim();
    h && (d.cc_template_id = h), e.groupIds && e.groupIds.length > 0 && (d.group_ids = e.groupIds);
    const m = (b = e.namePrefix) == null ? void 0 : b.trim();
    return m && (d.name_prefix = m), e.options && typeof e.options == "object" && (d.options = e.options), e.inferenceBackend && (d.inference_backend = e.inferenceBackend), e.overwriteExisting && (d.overwrite_existing = !0), e.overwriteExisting && e.replaceOutboundProxy && (d.replace_outbound_proxy = !0), e.convertToSi && (d.convert_to_si = !0), d
}
export function accountImportStatus(e: ImportResultItem) {
    if (e.status) return e.status;
    if (e.ok) return "imported";
    if (e.duplicate) return "duplicate";
    const t = (e.error ?? "").toLowerCase();
    return t.includes("session_stale_relogin") || t.includes("session is not fresh enough to grant elevated access") ? "reauth_required" : t.includes("sessionkey invalid") || t.includes("account_session_invalid") || t.includes("account has no organizations") ? "sk_invalid" : t.includes("license_quota_exceeded") || t.includes("license_invalid") ? "quota_blocked" : /proxy|econn|etimedout|socket|connect|tunnel|cloudflare|curl-impersonate/.test(t) ? "proxy_failed" : "failed"
}
export function isRetryableImportStatus(e: string) {
    return e === "failed" || e === "proxy_failed" || e === "quota_blocked" || e === "sk_invalid" || e === "reauth_required" || e === "paused"
}
export function accountImportSummary(e: ImportResult) {
    var s, i;
    const t = e.ok > 0,
        r = ((i = (s = e.results) == null ? void 0 : s.find(a => !a.ok && a.error)) == null ? void 0 : i.error) ?? null;
    return {
        succeeded: t,
        title: t ? "SK 导入成功" : "SK 导入失败",
        firstError: r
    }
}
export function normalizeOAuthCallback(e: string) {
    const t = e.trim();
    if (!t || t.includes("#")) return t;
    try {
        const r = new URL(t),
            s = r.searchParams.get("code"),
            i = r.searchParams.get("state");
        return s && i ? `${s}#${i}` : t
    } catch {
        return t
    }
}
export function oauthCallbackState(e: string) {
    const t = normalizeOAuthCallback(e),
        r = t.indexOf("#");
    if (r <= 0 || r >= t.length - 1) return null;
    const s = t.slice(0, r).trim(),
        i = t.slice(r + 1).trim();
    return s && i ? i : null
}
export function matchesOAuthState(e: string, t: string) {
    const r = t.trim();
    return r.length > 0 && oauthCallbackState(e) === r
}
export function accountAuthModes(e: string, t: string) {
    return e === "openai" ? [{
        value: "new",
        label: "新登录"
    }] : [{
        value: "new",
        label: "新登录"
    }, ...t === "native" ? [{
        value: "setup_token",
        label: "自动 OAT"
    }, {
        value: "access_token",
        label: "手动 OAT"
    }, {
        value: "si_token",
        label: "SI 会话 Token"
    }] : [], {
        value: "import",
        label: "导入 RT / AT"
    }, {
        value: "session_key",
        label: "导入 SK"
    }, ...t === "native" ? [{
        value: "session_key_si",
        label: "SK → SI"
    }] : []]
}
export function accountImportStatusLabel(e: string) {
    return e === "pending" ? "待上号" : e === "running" ? "处理中" : e === "imported" ? "已导入" : e === "duplicate" ? "重复" : e === "proxy_failed" ? "代理失败" : e === "quota_blocked" ? "额度阻塞" : e === "sk_invalid" ? "SK 异常" : e === "reauth_required" ? "需要重新登录" : e === "paused" ? "暂停" : "失败"
}
export function accountImportStatusTone(e: string) {
    return e === "pending" ? "warn" : e === "running" ? "mute" : e === "imported" ? "ok" : "err"
}
export function defaultPolicyTemplate(e: CreatePolicyTemplate[]) {
    for (const t of e)
        if (t.is_default) return t;
    return null
}
export function selectedCcTemplate(e: string) {
    return e.trim() || void 0
}
export function isValidCcTemplate(e: string, t: CreateDisguiseTemplate[]) {
    const r = selectedCcTemplate(e);
    return r ? t.some(s => s.id === r) : t.some(s => s.is_default)
}
export function defaultCcTemplateLabel(e: CreateDisguiseTemplate[]) {
    const t = e.find(r => r.is_default);
    return t ? `使用默认模板（当前：${t.name}）` : "尚未设置默认模板"
}
export const staleOAuthCallbackMessage = "该回调来自旧授权链接，请使用页面最新生成的授权链接重新授权",
    accountCreateSteps = {
        1: "基础",
        2: "凭证",
        3: "模板",
        4: "策略",
        5: "结果"
    },
    accountImportStatuses = ["imported", "duplicate", "failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required"];
export function accountOverwriteDescription(e: {authKind: string; provider?: string; oauthMode?: string}) {
    return e.authKind === "api_key" ? {
        identity: "同厂商、同 API Base URL，且账号名相同（或 API Key 相同）",
        action: "替换原 API Key，保留手动停用状态"
    } : e.oauthMode === "session_key" || e.oauthMode === "session_key_si" ? {
        identity: "Anthropic 组织 UUID 与账号 UUID 同时相同",
        action: "逐条替换重复账号的 OAuth 凭据，保留手动停用状态"
    } : e.provider === "openai" ? {
        identity: "OpenAI Account ID 相同",
        action: "替换原 OAuth 登录凭据，保留手动停用状态"
    } : {
        identity: "Anthropic 组织 UUID 与账号 UUID 同时相同",
        action: e.oauthMode === "import" ? "替换原 Refresh Token / Access Token，保留手动停用状态" : "替换原 OAuth 登录凭据，保留手动停用状态"
    }
}
