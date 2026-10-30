function Fq({
    page: e,
    ...t
}) {
    let r = V7(),
        {
            router: s
        } = xk(),
        i = p.useMemo(() => FI(s.routes, e, s.basename), [s.routes, e, s.basename]);
    return i ? r ? p.createElement(Hq, {
        page: e,
        matches: i,
        ...t
    }) : p.createElement(Uq, {
        page: e,
        matches: i,
        ...t
    }) : null
}

