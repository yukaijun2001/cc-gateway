function gx(e) {
    const t = e.trim();
    if (!t || t.includes("#")) return t;
    try {
        const r = new URL(t),
            s = r.searchParams.get("code"),
            i = r.searchParams.get("state");
        return s && i ? `${s}#${i}` : t
    } catch {
        return t
    }
}

function RZ(e) {
    const t = gx(e),
        r = t.indexOf("#");
    if (r <= 0 || r >= t.length - 1) return null;
    const s = t.slice(0, r).trim(),
        i = t.slice(r + 1).trim();
    return s && i ? i : null
}

function Fv(e, t) {
    const r = t.trim();
    return r.length > 0 && RZ(e) === r
}

