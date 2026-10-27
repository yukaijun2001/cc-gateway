function Dk(e, t = new Date) {
    const r = t;
    return e === "all" ? {
        since: new Date(0),
        until: r,
        granularity: "day"
    } : e === "24h" ? {
        since: new Date(r.getTime() - 864e5),
        until: r,
        granularity: "hour"
    } : e === "7d" ? {
        since: new Date(r.getTime() - 7 * 864e5),
        until: r,
        granularity: "day"
    } : {
        since: new Date(r.getTime() - 30 * 864e5),
        until: r,
        granularity: "day"
    }
}

function y4(e, t = new Date) {
    if (e === "all") return {
        start: "",
        end: ""
    };
    const r = Dk(e, t);
    return {
        start: zB(r.since),
        end: zB(r.until)
    }
}
const NK = /^(\d{4})([-/])(\d{2})\2(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

function vf(e) {
    const t = e.trim().match(NK);
    if (!t) return "";
    const [, r, , s, i, a, o, u] = t, d = Number(r), h = Number(s), m = Number(i), x = Number(a), g = Number(o), B = Number(u ?? "0"), _ = Date.UTC(d, h - 1, m, x, g, B) - cf, b = new Date(_ + cf);
    return b.getUTCFullYear() !== d || b.getUTCMonth() !== h - 1 || b.getUTCDate() !== m || b.getUTCHours() !== x || b.getUTCMinutes() !== g || b.getUTCSeconds() !== B ? "" : new Date(_).toISOString()
}

function b4(e, t, r, s = "") {
    t && e.set("client_id", t), r && e.set("model", r), s && e.set("owner_user_id", s)
}

function _A(e) {
    return new Date(new Date(e).getTime() + 1e3).toISOString()
}

