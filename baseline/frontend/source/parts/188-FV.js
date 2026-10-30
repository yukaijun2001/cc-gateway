function FV(e) {
    return [{
        k: "all",
        label: `全部 ${e.total}`
    }, {
        k: "default",
        label: `默认 ${e.default}`
    }, {
        k: "imported",
        label: `导入 ${e.imported}`
    }, {
        k: "manual",
        label: `手动 ${e.manual}`
    }, {
        k: "cloned",
        label: `克隆 ${e.cloned}`
    }]
}

function $V(e, t, r) {
    const s = r.trim().toLowerCase();
    return e.filter(i => {
        if (t === "default") {
            if (!i.is_default) return !1
        } else if (t !== "all" && i.source !== t) return !1;
        return !!(!s || i.name.toLowerCase().includes(s) || (i.description ?? "").toLowerCase().includes(s) || (i.source_ua ?? "").toLowerCase().includes(s) || (i.tool_names ?? []).some(a => a.toLowerCase().includes(s)))
    })
}

function gy(e, t) {
    const r = [...e.is_default ? ["默认"] : [], e.name, Rk(e.source).label, `${e.tools_count??0} 工具`];
    return t && e.id === t && r.push("当前"), r.join(" · ")
}
const HV = ["http", "https", "socks4", "socks4a", "socks5", "socks5h"];

function UV(e, t = "native") {
    var a, o;
    const r = (a = e.outbound_proxy_id) == null ? void 0 : a.trim();
    if (!r) return null;
    const s = (o = e.outbound_proxy_name) == null ? void 0 : o.trim(),
        i = {
            id: r,
            name: s || `已绑定代理 ${r.slice(0,8)}`
        };
    return e.outbound_proxy_scheme && (i.scheme = e.outbound_proxy_scheme), fx(i, t) ? i : null
}

function fx(e, t) {
    var s, i;
    if (t === "native") return !0;
    const r = (s = e.scheme) == null ? void 0 : s.trim().toLowerCase();
    return !!((i = e.id) != null && i.trim()) && HV.includes(r ?? "") && e.inference_backend_compatible !== !1 && e.compatible !== !1
}

function fj(e, t) {
    return e.filter(r => fx(r, t))
}

function zV(e, t) {
    if (!t) return e;
    let r = !1;
    const s = e.map(i => i.id !== t.id ? i : (r = !0, i.name.trim() ? i : t));
    return r ? s : [t, ...s]
}
const Du = e => `/admin/docker-console/${e}`;

function GV(e) {
    const t = new URLSearchParams;
    for (const [s, i] of Object.entries(e)) i != null && i !== "" && t.set(s, String(i));
    const r = t.toString();
    return r ? `&${r}` : ""
}

function qV(e) {
    return Q(`${Du(e)}/sessions`)
}

function KV(e, t) {
    return Q(`${Du(e)}/sessions/${t}/restart`, {
        method: "POST"
    })
}

function WV(e, t) {
    return Q(`${Du(e)}/sessions/${t}/remove`, {
        method: "POST"
    })
}

function JV(e) {
    return Q(`${Du(e)}/container/restart`, {
        method: "POST"
    })
}

function VV(e) {
    return Q(`${Du(e)}/ws-ticket`, {
        method: "POST"
    })
}

function _0(e, t, r, s = {}) {
    return Q(`${Du(e)}/logs/${r}?session=${encodeURIComponent(t)}${GV(s)}`)
}

function YV(e, t, r, s) {
    return Q(`${Du(e)}/logs/${r}/${s}?session=${encodeURIComponent(t)}`)
}
const XV = 200,
    ru = new Map;

