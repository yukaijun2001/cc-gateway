function Hq({
    page: e,
    matches: t,
    ...r
}) {
    let s = za(),
        {
            future: i
        } = vk(),
        {
            basename: a
        } = xk(),
        o = p.useMemo(() => {
            if (e === s.pathname + s.search + s.hash) return [];
            let u = ZI(e, a, i.unstable_trailingSlashAwareDataRequests, "rsc"),
                d = !1,
                h = [];
            for (let m of t) typeof m.route.shouldRevalidate == "function" ? d = !0 : h.push(m.route.id);
            return d && h.length > 0 && u.searchParams.set("_routes", h.join(",")), [u.pathname + u.search]
        }, [a, i.unstable_trailingSlashAwareDataRequests, e, s, t]);
    return p.createElement(p.Fragment, null, o.map(u => p.createElement("link", {
        key: u,
        rel: "prefetch",
        as: "fetch",
        href: u,
        ...r
    })))
}

