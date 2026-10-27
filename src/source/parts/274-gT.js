function gT(e, t) {
    if (t === "native") return e;
    const r = (e.candidates ?? []).filter(a => fx(a, t)),
        s = new Set(r.map(a => a.id)),
        i = (e.assignments ?? []).filter(a => s.has(a.proxy.id) && fx(a.proxy, t));
    return {
        ...e,
        proxy_pool_size: r.length,
        candidates: r,
        assignments: i
    }
}

