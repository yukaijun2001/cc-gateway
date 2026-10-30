import type { ImportProxy, ProxyPreview } from '../accounts/create-account-types.ts';
export interface BackendProxy {id?: string | null; scheme?: string | null; inference_backend_compatible?: boolean; compatible?: boolean}
export const supportedProxySchemes = ["http", "https", "socks4", "socks4a", "socks5", "socks5h"];

export function isProxyBackendCompatible(e: BackendProxy, t: string) {
    var s, i;
    if (t === "native") return !0;
    const r = (s = e.scheme) == null ? void 0 : s.trim().toLowerCase();
    return !!((i = e.id) != null && i.trim()) && supportedProxySchemes.includes(r ?? "") && e.inference_backend_compatible !== !1 && e.compatible !== !1
}

export function filterProxiesForBackend<T extends BackendProxy>(e: T[], t: string) {
    return e.filter(r => isProxyBackendCompatible(r, t))
}

export function filterProxyPreviewForBackend(e: ProxyPreview, t: string) {
    if (t === "native") return e;
    const r = (e.candidates ?? []).filter(a => isProxyBackendCompatible(a, t)),
        s = new Set(r.map(a => a.id)),
        i = (e.assignments ?? []).filter(a => s.has(a.proxy.id) && isProxyBackendCompatible(a.proxy, t));
    return {
        ...e,
        proxy_pool_size: r.length,
        candidates: r,
        assignments: i
    }
}

export function isProxyCoolingDown(e: {cooldown_until?: string | null}) {
    return !!e.cooldown_until && new Date(e.cooldown_until).getTime() > Date.now()
}

export function proxySearchText(e: ImportProxy) {
    return [e.name, e.host, e.display_url, e.username ?? "", ...e.bound_accounts!.map(t => t.name)].join(" ").toLowerCase()
}

export function proxyAssignmentLabel(e: ImportProxy, t: number) {
    const r = e.bound_account_count + t;
    return e.bound_account_limit > 0 ? `已绑定 ${e.bound_account_count}/${e.bound_account_limit}，本批 +${t}，预计 ${r}/${e.bound_account_limit}` : `已绑定 ${e.bound_account_count}，本批 +${t}，预计 ${r}`
}

export function importProxyBindingLabel(e: Pick<ImportProxy, "bound_account_count" | "bound_account_limit">) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t}/${r}` : `${t} 账号`
}

export function shortProxyLabel(e: string) {
    return e.length <= 20 ? e : `${e.slice(0,15)}...${e.slice(-4)}`
}

export function importProxyHealthLabel(e?: string | null) {
    return e === "healthy" ? "可用" : e === "unhealthy" ? "异常" : "未测"
}

export function importProxyHealthClass(e?: string | null) {
    return e === "healthy" ? "border-[var(--ok)] text-[var(--ok)]" : e === "unhealthy" ? "border-[var(--err)] text-[var(--err)]" : "border-[var(--rule)] text-[var(--ink-3)]"
}
