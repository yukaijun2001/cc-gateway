function rP(e) {
    const t = Ll(e),
        r = Ll(t == null ? void 0 : t.config) ?? t;
    if (!r) return N6;
    const s = Ll(r.sasl),
        i = Ll(r.scopes),
        a = Ll(r.capture),
        o = Ll(a == null ? void 0 : a.fields),
        u = s == null ? void 0 : s.mechanism,
        d = a == null ? void 0 : a.profile;
    return {
        enabled: r.enabled === !0,
        brokers: Array.isArray(r.brokers) ? r.brokers.filter(h => typeof h == "string") : [],
        topic: typeof r.topic == "string" ? r.topic : "",
        tls_enabled: r.tls_enabled !== !1,
        sasl: {
            enabled: (s == null ? void 0 : s.enabled) === !0,
            mechanism: u === "plain" || u === "scram-sha-512" ? u : "scram-sha-256",
            username: typeof(s == null ? void 0 : s.username) == "string" ? s.username : "",
            username_configured: (s == null ? void 0 : s.username_configured) === !0,
            password_configured: (s == null ? void 0 : s.password_configured) === !0,
            credentials_readable: (s == null ? void 0 : s.credentials_readable) !== !1
        },
        scopes: {
            business: (i == null ? void 0 : i.business) !== !1,
            auxiliary: (i == null ? void 0 : i.auxiliary) === !0,
            moderation: (i == null ? void 0 : i.moderation) === !0
        },
        capture: {
            profile: d === "full" || d === "custom" ? d : "key_fields",
            fields: {
                headers: (o == null ? void 0 : o.headers) !== !1,
                request_parameters: (o == null ? void 0 : o.request_parameters) !== !1,
                system: (o == null ? void 0 : o.system) !== !1,
                tools: (o == null ? void 0 : o.tools) !== !1,
                messages: (o == null ? void 0 : o.messages) === !0,
                response_headers: (o == null ? void 0 : o.response_headers) !== !1,
                response_body: (o == null ? void 0 : o.response_body) !== !1
            },
            mandatory_fields: Array.isArray(a == null ? void 0 : a.mandatory_fields) ? a.mandatory_fields.filter(h => typeof h == "string") : []
        },
        generation: typeof r.generation == "number" ? r.generation : 0,
        updated_at: typeof r.updated_at == "string" ? r.updated_at : null,
        encryption_ready: r.encryption_ready === !0
    }
}

function Nre(e) {
    const t = Ll(e);
    return t ? Ll(t.detail) ?? Ll(t.status) ?? t : null
}

function nP(e) {
    return [...new Set(e.split(/[\n,]/).map(t => t.trim()).filter(Boolean))]
}

function Q0(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleString()
}

function lp(e) {
    return e == null || !Number.isFinite(e) || e < 0 ? "—" : e < 1024 ? `${e} B` : e < 1024 ** 2 ? `${(e/1024).toFixed(1)} KiB` : e < 1024 ** 3 ? `${(e/1024**2).toFixed(1)} MiB` : `${(e/1024**3).toFixed(1)} GiB`
}

function sP(e) {
    return typeof e == "number" && Number.isFinite(e) ? e.toLocaleString() : "—"
}

function Ere(e) {
    return e == null || !Number.isFinite(e) || e < 0 ? "—" : e < 1e3 ? `${Math.round(e)} ms` : `${(e/1e3).toFixed(e<1e4?1:0)} s`
}

function Dre(e) {
    if (e == null || !Number.isFinite(e)) return "—";
    const t = e > 1 ? e : e * 100;
    return `${Math.max(0,Math.min(100,t)).toFixed(t<10?1:0)}%`
}

function Ore(e) {
    if (Array.isArray(e)) return String(e.length);
    if (typeof e == "number" && Number.isFinite(e)) return String(e);
    const t = Ll(e);
    return t ? String(Object.keys(t).length) : "—"
}

function Are(e) {
    return e === "normal" ? "ok" : e === "busy" || e === "protect" ? "warn" : e === "overload" ? "err" : "mute"
}

function iP(e) {
    var t;
    return ((t = E6.find(r => r.state === e)) == null ? void 0 : t.label) ?? (e || "未就绪")
}

