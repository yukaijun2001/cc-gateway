function M_e(e) {
    var t = Ts(),
        r = p.useRef(null),
        s = u8(),
        {
            type: i
        } = e,
        a = ik(e, N_e),
        o = Jy(s, "yAxis", i),
        u = p.useMemo(() => {
            if (o != null) return mI(mI({}, a), {}, {
                type: o
            })
        }, [o, a]);
    return p.useLayoutEffect(() => {
        u != null && (r.current === null ? t(_ve(u)) : r.current !== u && t(yve({
            prev: r.current,
            next: u
        })), r.current = u)
    }, [u, t]), p.useLayoutEffect(() => () => {
        r.current && (t(bve(r.current)), r.current = null)
    }, [t]), null
}

