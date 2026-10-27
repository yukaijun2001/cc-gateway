function Nte(e) {
    const t = Object.fromEntries(sx.map(i => [i, {
            count: 0,
            defaults: []
        }])),
        r = new Set;
    for (const i of e.matchAll(/\{\{([A-Z_]+)(?:\|([^}]*))?\}\}/g)) {
        const a = i[1],
            o = i[2];
        if (sx.includes(a)) {
            const u = t[a];
            u.count++, typeof o == "string" && o.length > 0 && !u.defaults.includes(o) && u.defaults.push(o)
        } else r.add(a)
    }
    const s = sx.filter(i => t[i].count > 0 && t[i].defaults.length === 0);
    return {
        found: t,
        unknown: Array.from(r),
        missingDefaults: s
    }
}

