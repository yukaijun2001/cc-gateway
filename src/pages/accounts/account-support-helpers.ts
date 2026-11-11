import {ApiError as Ia} from '../../api/client.ts';
import type {ResourceTransport,JsonObject} from '../../api/resource-transport.ts';
import {defaultAccountPolicy as Qr,accountStatusTone,accountHealthLabel} from './account-helpers.ts';
import {accountOptionsForKind} from './request-options.ts';
import {isProxyBackendCompatible as fx,supportedProxySchemes} from '../proxies/import-helpers.ts';
import {accountResetLabel as fd} from './account-display-helpers.ts';
import type {AccountPolicy,AccountWindow} from './account-types.ts';
import type {DetailProxy} from './account-details-types.ts';
import type {ArchiveSelection,BoundProxyAccount,SubscriptionCheckResult,AccountSupportDependencies,AccountPolicyInput} from './account-support-types.ts';
export {accountStatusTone as IZ,accountHealthLabel as FZ,accountOptionsForKind as zZ,supportedProxySchemes as HV};
export function iV(e: {status?: string}) {
    return e.status === "error"
}
export function bV(e: {outboundProxyId: string;policyVisible: boolean;policy: AccountPolicy}): JsonObject {
    const t = {
        outbound_proxy_id: e.outboundProxyId || null
    };
    return e.policyVisible ? {
        max_rpm: e.policy.max_rpm,
        max_tpm: e.policy.max_tpm,
        max_concurrent: e.policy.max_concurrent,
        max_sessions: e.policy.max_sessions,
        ...t
    } : t
}
export function RV(e: unknown, t?: string | null, r = "暂无用量数据") {
    const s = typeof e == "number" && Number.isFinite(e),
        i = s ? Math.min(100, Math.max(0, e as number)) : 0;
    return {
        available: s,
        percentage: i,
        valueLabel: s ? `${i.toFixed(1)}%` : "—",
        caption: s ? t || "重置时间未知" : r
    }
}
export function UV(e: BoundProxyAccount, t = "native") {
    var a, o;
    const r = (a = e.outbound_proxy_id) == null ? void 0 : a.trim();
    if (!r) return null;
    const s = (o = e.outbound_proxy_name) == null ? void 0 : o.trim(),
        i: DetailProxy & {scheme?: string} = {
            id: r,
            name: s || `已绑定代理 ${r.slice(0,8)}`
        };
    return e.outbound_proxy_scheme && (i.scheme = e.outbound_proxy_scheme), fx(i, t) ? i : null
}
export function zV<T extends {id:string;name:string}>(e: T[], t?: T | null) {
    if (!t) return e;
    let r = !1;
    const s = e.map(i => i.id !== t.id ? i : (r = !0, i.name.trim() ? i : t));
    return r ? s : [t, ...s]
}
export async function VF(e: ResourceTransport['requestJson'], t: ArchiveSelection, r = !1) {
    if (t.ids.length === 0 || t.mode === "single" && t.ids.length !== 1) throw new Error("请选择要归档的账号");
    if (t.mode === "single") await e(`/admin/oauth-accounts/${encodeURIComponent(t.ids[0]!)}`, {
        method: "DELETE",
        body: JSON.stringify({
            release_proxy: r
        })
    });
    else {
        const s = await e("/admin/oauth-accounts/bulk-delete", {
            method: "POST",
            body: JSON.stringify({
                ids: t.ids,
                release_proxy: r
            })
        });
        if (s && typeof s == "object") {
            const i = s as {failed?: unknown;deleted?: unknown},
                a = Array.isArray(i.failed) ? i.failed.length : Number(i.failed) || 0;
            if (a > 0 || typeof i.deleted == "number" && i.deleted !== t.ids.length) {
                const o = typeof i.deleted == "number" ? i.deleted : "未知";
                throw new Error(`归档结果未全部确认：已确认 ${o}/${t.ids.length} 个，${a} 项失败。请刷新账号列表核对后重试。`)
            }
        }
    }
}
export const YF = new Set(["claude_pro_subscription_not_allowed", "claude_subscription_unverified", "claude_subscription_policy_unavailable"]);
export function XF(e: unknown) {
    return e instanceof Ia && YF.has(e.code) ? e.message : null
}
export function OZ(e?: SubscriptionCheckResult[] | null) {
    const t = (e == null ? void 0 : e.filter(s => !s.ok && YF.has(s.error_code ?? ""))) ?? [];
    if (!t.length) return null;
    const r = [...new Set(t.map(s => s.error).filter(Boolean))];
    return `${t.length} 个账号未通过订阅校验，未加入或更新。
${r.join(`
`)}`
}
export function uT(e: string) {
    return e === "active" ? "正常" : e === "disabled" ? "已停用" : e === "error" ? "异常" : e
}
export function $Z(e: string) {
    return e === "healthy" ? "ok" : ["failed", "token_error", "revoked", "identity_verification_required"].includes(e) ? "err" : e === "degraded" ? "warn" : "mute"
}
export function HZ(e: AccountPolicyInput): AccountPolicy {
    return {
        account_type: e.account_type ?? Qr.account_type,
        weight: e.weight ?? Qr.weight,
        max_rpm: e.max_rpm ?? Qr.max_rpm,
        max_tpm: e.max_tpm ?? Qr.max_tpm,
        max_concurrent: e.max_concurrent ?? Qr.max_concurrent,
        max_sessions: e.max_sessions ?? 10,
        session_ttl_seconds: e.session_ttl_seconds ?? Qr.session_ttl_seconds,
        request_timeout_seconds: e.request_timeout_seconds ?? 0,
        cooldown_seconds: e.cooldown_seconds ?? Qr.cooldown_seconds,
        max_retries: e.max_retries ?? Qr.max_retries,
        max_daily_req: e.max_daily_req ?? Qr.max_daily_req,
        max_daily_tok: e.max_daily_tok ?? Qr.max_daily_tok,
        max_daily_cost: e.max_daily_cost ?? Qr.max_daily_cost
    }
}
export function UZ(e: Record<string, unknown>, t: Record<string, unknown>) {
    return Object.keys(e).every(r => e[r] === t[r])
}
export function dT(e?: AccountWindow | null) {
    return e ? e.resets_at ? fd(e.resets_at) : "重置时间未知" : ""
}
export function hT(e?: {changed?: unknown} | null) {
    return e ? e.changed ? "已替换" : "未变化" : "未返回摘要"
}
export const Eee = 3e4;
export function createAccountSupport({At}: AccountSupportDependencies) {
function Zm(e: unknown) {
    const t = XF(e);
    t && At.alert(t, {
        title: "订阅校验未通过"
    })
}
function F0(e?: SubscriptionCheckResult[] | null) {
    const t = OZ(e);
    t && At.alert(t, {
        title: "订阅校验未通过"
    })
}
return {Zm,F0};
}
