function QJ(e, t) {
    const r = Yp(e),
        s = Yp(t),
        i = d => JSON.stringify([d.find, d.replace, d.regex === !0, d.flags, d.enabled !== !1]),
        a = new Set(r.map(i)),
        o = [e.trim()].filter(Boolean);
    for (const d of s) {
        if (a.has(i(d))) continue;
        a.add(i(d));
        const {
            compiled: h,
            line: m,
            ...x
        } = d;
        o.push(JSON.stringify(x))
    }
    const u = o.join(`
`);
    return Yp(u), u
}

