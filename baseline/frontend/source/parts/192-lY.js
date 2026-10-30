function lY(e, t, r, s) {
    const i = rY(s) ? s : null,
        a = (i == null ? void 0 : i.$ref) ?? null,
        [o, u] = p.useState({
            text: null,
            error: null
        });
    return p.useEffect(() => {
        if (a === null) return;
        let h = !0;
        return QV(e, t, a).then(m => {
            h && u({
                text: h3(m, r),
                error: null
            })
        }).catch(m => {
            h && u({
                text: null,
                error: m instanceof Error ? m.message : String(m)
            })
        }), () => {
            h = !1
        }
    }, [e, t, a, r]), i ? {
        text: o.text,
        error: o.error,
        pending: o.text === null && o.error === null,
        len: i.len
    } : s == null ? {
        text: null,
        error: null,
        pending: !1,
        len: null
    } : {
        text: (typeof s == "string" ? h3(s, r) : JSON.stringify(s, null, 2)) ?? null,
        error: null,
        pending: !1,
        len: null
    }
}

