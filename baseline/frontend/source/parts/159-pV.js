function pV(e, t) {
    if (!t) return e;
    const r = t.direction === "asc" ? 1 : -1;
    return e.map((s, i) => ({
        row: s,
        index: i
    })).sort((s, i) => {
        const a = o3(s.row, t.key),
            o = o3(i.row, t.key);
        return a === null && o !== null ? 1 : a !== null && o === null ? -1 : a === null && o === null ? s.index - i.index : a < o ? -1 * r : a > o ? 1 * r : s.index - i.index
    }).map(s => s.row)
}

function xV(e) {
    return uj.includes(e) ? e : Xp
}

function gV(e) {
    return Number.isFinite(e) ? Math.max(1, Math.trunc(e)) : 1
}

