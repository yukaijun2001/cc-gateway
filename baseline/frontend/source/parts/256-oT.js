function oT(e) {
    var x, g, B, _, b;
    const t = (x = e.outboundProxyId) == null ? void 0 : x.trim(),
        r = e.outboundProxyMode ?? (t ? "manual" : "direct"),
        s = (e.assignedProxyIds ?? []).map(y => y.trim()).filter(Boolean),
        i = ((g = e.excludeProxyIds) == null ? void 0 : g.map(y => (y == null ? void 0 : y.trim()) || null)) ?? [],
        a = ((B = e.preferredProxyIds) == null ? void 0 : B.map(y => (y == null ? void 0 : y.trim()) || null)) ?? [],
        o = {
            mode: "auto"
        };
    i.length === e.sessionKeys.length && (o.exclude_ids = i), a.length === e.sessionKeys.length && (o.preferred_ids = a);
    const u = e.policy ?? {},
        d = {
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

function LZ(e) {
    if (e.status) return e.status;
    if (e.ok) return "imported";
    if (e.duplicate) return "duplicate";
    const t = (e.error ?? "").toLowerCase();
    return t.includes("session_stale_relogin") || t.includes("session is not fresh enough to grant elevated access") ? "reauth_required" : t.includes("sessionkey invalid") || t.includes("account_session_invalid") || t.includes("account has no organizations") ? "sk_invalid" : t.includes("license_quota_exceeded") || t.includes("license_invalid") ? "quota_blocked" : /proxy|econn|etimedout|socket|connect|tunnel|cloudflare|curl-impersonate/.test(t) ? "proxy_failed" : "failed"
}

function Iv(e) {
    return e === "failed" || e === "proxy_failed" || e === "quota_blocked" || e === "sk_invalid" || e === "reauth_required" || e === "paused"
}

function L0(e) {
    var s, i;
    const t = e.ok > 0,
        r = ((i = (s = e.results) == null ? void 0 : s.find(a => !a.ok && a.error)) == null ? void 0 : i.error) ?? null;
    return {
        succeeded: t,
        title: t ? "SK 导入成功" : "SK 导入失败",
        firstError: r
    }
}

