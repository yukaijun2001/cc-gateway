function vV(e, t, r = Xp) {
    const s = xV(r),
        i = e.length,
        a = Math.max(1, Math.ceil(i / s)),
        o = Math.min(gV(t), a),
        u = (o - 1) * s,
        d = Math.min(i, u + s);
    return {
        rows: e.slice(u, d),
        page: o,
        pageSize: s,
        totalRows: i,
        totalPages: a,
        from: i === 0 ? 0 : u + 1,
        to: d
    }
}
const pl = JB;

