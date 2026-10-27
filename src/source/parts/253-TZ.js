function TZ(e) {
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
            cc_template_id: e.ccTemplateId.trim()
        } : {},
        ...(s = e.groupIds) != null && s.length ? {
            group_ids: e.groupIds
        } : {},
        ...e.options && typeof e.options == "object" ? {
            options: e.options
        } : {}
    }
}
const PZ = /sk-ant-oat01-[A-Za-z0-9_-]{20,}/;

