function gq() {
    let {
        router: e
    } = hq("useNavigate"), t = mk("useNavigate"), r = p.useRef(!1);
    return VI(() => {
        r.current = !0
    }), p.useCallback(async (i, a = {}) => {
        _l(r.current, JI), r.current && (typeof i == "number" ? await e.navigate(i) : await e.navigate(i, {
            fromRouteId: t,
            ...a
        }))
    }, [e, t])
}
var ZO = {};

function QI(e, t, r) {
    !t && !ZO[e] && (ZO[e] = !0, _l(!1, r))
}
p.memo(vq);

