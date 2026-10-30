function NA(e, t) {
    const r = new Set,
        s = new Set;
    for (const x of e) r.add(x.bucket), s.add(x.model);
    const i = [...r].sort(),
        a = new Map;
    for (const x of e) {
        const g = t === "count" ? x.count : x.tokens;
        a.set(x.model, (a.get(x.model) ?? 0) + g)
    }
    const u = [...s].sort((x, g) => (a.get(g) ?? 0) - (a.get(x) ?? 0)).slice(0, 6),
        d = (x, g) => `${x}\0${g}`,
        h = new Map;
    for (const x of e) h.set(d(x.bucket, x.model), (h.get(d(x.bucket, x.model)) ?? 0) + (t === "count" ? x.count : x.tokens));
    const m = u.map((x, g) => ({
        label: x,
        color: cW(g),
        points: i.map(B => h.get(d(B, x)) ?? 0)
    }));
    return {
        xAxis: i,
        series: m
    }
}

