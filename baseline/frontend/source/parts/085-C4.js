function C4(e, t, r, s = "") {
    const i = vf(r),
        a = vf(s);
    if (i && a) {
        const o = new Date(i).getTime(),
            u = new Date(a).getTime(),
            d = o <= u ? i : a,
            h = o <= u ? a : i;
        e.set("since", d), e.set("until", _A(h));
        return
    }
    if (i) {
        e.set("created_at", i);
        return
    }
    if (a) {
        e.set("since", t.since.toISOString()), e.set("until", _A(a));
        return
    }
    e.set("since", t.since.toISOString()), e.set("until", t.until.toISOString())
}

function EK(e, t, r, s, i = "", a = "") {
    const o = new URLSearchParams({
        granularity: e.granularity
    });
    return C4(o, e, s, i), b4(o, t, r, a), o.toString()
}

function DK(e) {
    const t = new URLSearchParams({
        limit: "50"
    });
    return C4(t, e.range, e.timeSearch, e.timeSearchEnd ?? ""), b4(t, e.clientId, e.model, e.ownerUserId ?? ""), e.cursor && (t.set("cursor_at", e.cursor.createdAt), t.set("cursor_id", e.cursor.id)), t.toString()
}

function OK(e, t) {
    const r = new Date(e);
    if (Number.isNaN(r.getTime())) return e.slice(5, 16);
    const s = i => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}

function yA(e) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}

function AK(e) {
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return e;
    const r = s => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())} ${r(t.getHours())}:${r(t.getMinutes())}:${r(t.getSeconds())}`
}

function w4(e) {
    return e == null ? "—" : e < 1e3 ? `${e}ms` : `${(e/1e3).toFixed(2)}s`
}

function Kr(e) {
    if (e == null) return 0;
    const t = typeof e == "string" ? Number(e) : e;
    return Number.isFinite(t) ? t : 0
}

function nl(e) {
    return !Number.isFinite(e) || e === 0 ? "$0" : e < 1e-4 ? `$${e.toFixed(6)}` : e < .01 ? `$${e.toFixed(5)}` : e < 1 ? `$${e.toFixed(4)}` : `$${e.toFixed(3)}`
}

