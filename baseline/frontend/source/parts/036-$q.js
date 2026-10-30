function $q(e) {
    let {
        manifest: t,
        routeModules: r
    } = vk(), [s, i] = p.useState([]);
    return p.useEffect(() => {
        let a = !1;
        return Aq(e, t, r).then(o => {
            a || i(o)
        }), () => {
            a = !0
        }
    }, [e, t, r]), s
}

