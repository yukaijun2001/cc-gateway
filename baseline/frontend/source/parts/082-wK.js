function wK(e, t, r) {
    const s = kk,
        i = s.includes(r) ? r : r > s[s.length - 1] ? s[s.length - 1] : ox,
        a = e.length,
        o = Math.max(1, Math.ceil(a / i) || 1),
        u = Math.min(Math.max(1, t), o),
        d = (u - 1) * i;
    return {
        page: u,
        pageSize: i,
        total: a,
        totalPages: o,
        items: e.slice(d, d + i)
    }
}

function jK(e, t) {
    return e.includes(t) ? e.filter(r => r !== t) : [...e, t]
}
const SK = [{
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }, {
        value: "30d",
        label: "30 天"
    }, {
        value: "all",
        label: "全部"
    }],
    kK = [{
        value: "count",
        label: "请求数"
    }, {
        value: "tokens",
        label: "Token"
    }],
    Qh = ["var(--accent)", "var(--info)", "var(--ok)", "var(--warn)", "var(--ink-2)", "var(--err)"];

function BA(e) {
    return Qh[e % Qh.length]
}
const cf = 480 * 60 * 1e3;

function $m(e) {
    return String(e).padStart(2, "0")
}

function zB(e) {
    const t = new Date(e.getTime() + cf);
    return [t.getUTCFullYear(), $m(t.getUTCMonth() + 1), $m(t.getUTCDate())].join("-") + `T${$m(t.getUTCHours())}:${$m(t.getUTCMinutes())}:${$m(t.getUTCSeconds())}`
}

