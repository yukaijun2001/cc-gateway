function MZ(e) {
    var i, a, o;
    const t = {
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

function e6(e) {
    const t = new Set,
        r = [];
    for (const s of e.split(/[\s,，;；]+/)) {
        const i = s.trim();
        !i || t.has(i) || (t.add(i), r.push(i))
    }
    return r
}

