function Gge(e) {
    var {
        tooltipEntrySettings: t
    } = e, r = Ts(), s = Ba(), i = p.useRef(null);
    return p.useLayoutEffect(() => {
        s || (i.current === null ? r(tme(t)) : i.current !== t && r(rme({
            prev: i.current,
            next: t
        })), i.current = t)
    }, [t, r, s]), p.useLayoutEffect(() => () => {
        i.current && (r(nme(i.current)), i.current = null)
    }, [r]), null
}

