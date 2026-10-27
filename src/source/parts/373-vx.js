function vx(e, t) {
    var i, a;
    const r = e.limits;
    if (r) {
        const o = t === "users" ? r.maxUsers : r.maxAccounts,
            u = t === "users" ? r.max_users : r.max_accounts,
            d = r[t] ?? o ?? u;
        if (typeof d == "number" && Number.isFinite(d)) return d
    }
    const s = t === "users" ? (i = e.lease) == null ? void 0 : i.max_users : (a = e.lease) == null ? void 0 : a.max_accounts;
    return typeof s == "number" && Number.isFinite(s) ? s : null
}

function hS(e, t) {
    var s;
    const r = (s = e.counts) == null ? void 0 : s[t];
    return typeof r == "number" && Number.isFinite(r) ? r : 0
}

function LP(e, t) {
    var i;
    const r = (i = e.overage) == null ? void 0 : i[t];
    if (typeof r == "boolean") return r;
    if (typeof r == "number") return r > 0;
    const s = vx(e, t);
    return s != null && hS(e, t) > s
}

function RP(e, t) {
    return `${e} / ${t??"—"}`
}

function fS(e) {
    return e === "online" ? "在线授权" : e === "offline" ? "离线授权" : "未知"
}

function mS(e) {
    return e === "online" ? "在线签名" : e === "offline" ? "离线签名" : e === "lease" ? "在线租约" : "—"
}

function R6(e) {
    return e.mode === "offline" ? e.licenseFile ? `显式离线授权文件：${e.licenseFile}` : "显式离线授权文件：—" : e.mode === "online" ? e.licenseServerUrl ? `在线授权服务器：${e.licenseServerUrl}` : "在线授权服务器：由运行时配置提供" : e.licenseServerUrl ? `在线授权服务器：${e.licenseServerUrl}` : e.licenseFile ? `本地离线授权文件：${e.licenseFile}` : "运行时配置：—"
}

function Hne(e) {
    var t, r, s, i, a, o;
    return e ? [`授权方式: ${fS(e.mode)}`, `签名类型: ${mS(e.licenseType)}`, `授权来源: ${R6(e)}`, `签名版本: ${e.licenseVersion??"—"}`, `实例: ${((t=e.lease)==null?void 0:t.instance_id)??"—"}`, `客户: ${((r=e.lease)==null?void 0:r.customer_id)??"—"}`, `应用: ${e.applicationId??"—"}`, `机器码: ${AB(e)||"—"}`, `机器指纹: ${e.machineFingerprint??"—"}`, `Key ID: ${e.keyId??"—"}`, `用户额度: ${((s=e.counts)==null?void 0:s.users)??0} / ${vx(e,"users")??"—"}`, `账号额度: ${((i=e.counts)==null?void 0:i.accounts)??0} / ${vx(e,"accounts")??"—"}`, `签发时间: ${fs(((a=e.lease)==null?void 0:a.issued_at)??null)}`, `到期时间: ${fs(((o=e.lease)==null?void 0:o.expires_at)??null)}`].join(`
`) : ""
}

function IP(e) {
    var r, s;
    const t = e == null ? void 0 : e.gatewayReload;
    return ((s = (r = t == null ? void 0 : t.detail) == null ? void 0 : r.license) == null ? void 0 : s.modelPricing) ?? null
}

function Une(e) {
    return e === "ok" ? "ok" : e === "warn" ? "warn" : e === "error" ? "err" : "mute"
}

function zne(e) {
    return e === "ok" ? "正常" : e === "warn" ? "需检查" : e === "error" ? "异常" : "未配置"
}

function Gne(e) {
    if (!e.metrics) return null;
    if (e.key === "tls_profiles") {
        const t = e.metrics.profile_count ?? 0,
            r = e.metrics.bound_template_count ?? 0,
            s = e.metrics.default_profile || "—";
        return `profiles ${t} · bound ${r} · default ${s}`
    }
    return null
}

