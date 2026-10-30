function k4(e, t, r) {
    const s = vf(t),
        i = vf(r);
    if (s && i) {
        const a = new Date(s).getTime(),
            o = new Date(i).getTime(),
            u = a <= o ? s : i,
            d = a <= o ? i : s;
        return {
            since: u,
            until: CA(d)
        }
    }
    return s ? {
        created_at: s
    } : i ? {
        since: e.since.toISOString(),
        until: CA(i)
    } : {
        since: e.since.toISOString(),
        until: e.until.toISOString()
    }
}

function HK(e) {
    const t = {
        token: e.token,
        granularity: e.range.granularity,
        ...k4(e.range, e.timeSearch, e.timeSearchEnd ?? "")
    };
    return e.model && (t.model = e.model), t
}

function UK(e) {
    const t = {
        token: e.token,
        limit: 50,
        ...k4(e.range, e.timeSearch, e.timeSearchEnd ?? "")
    };
    return e.model && (t.model = e.model), e.cursor && (t.cursor_at = e.cursor.createdAt, t.cursor_id = e.cursor.id), t
}
const zK = e => [{
        value: "count",
        label: e("keyUsage.metricRequests")
    }, {
        value: "tokens",
        label: e("keyUsage.metricTokens")
    }],
    GK = [{
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }, {
        value: "30d",
        label: "30 天"
    }],
    Zh = ["var(--accent)", "var(--info)", "var(--ok)", "var(--warn)", "var(--ink-2)", "var(--err)"];

function wA(e) {
    return Zh[e % Zh.length]
}

function qK(e, t) {
    const r = new Date(e);
    if (Number.isNaN(r.getTime())) return e.slice(5, 16);
    const s = i => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}

function jA(e) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}

function KK(e) {
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return e;
    const r = s => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())} ${r(t.getHours())}:${r(t.getMinutes())}:${r(t.getSeconds())}`
}

function N4(e) {
    return e == null ? "—" : e < 1e3 ? `${e}ms` : `${(e/1e3).toFixed(2)}s`
}

function Wr(e) {
    if (e == null) return 0;
    const t = typeof e == "string" ? Number(e) : e;
    return Number.isFinite(t) ? t : 0
}

function sl(e) {
    return !Number.isFinite(e) || e === 0 ? "$0" : e < 1e-4 ? `$${e.toFixed(6)}` : e < .01 ? `$${e.toFixed(5)}` : e < 1 ? `$${e.toFixed(4)}` : `$${e.toFixed(3)}`
}

