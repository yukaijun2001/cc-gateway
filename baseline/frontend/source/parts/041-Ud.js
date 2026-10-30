function Ud(e) {
    _l(typeof URLSearchParams < "u", "You cannot use the `useSearchParams` hook in a browser that does not support the URLSearchParams API. If you need to support Internet Explorer 11, we recommend you load a polyfill such as https://github.com/ungap/url-search-params.");
    let t = p.useRef(Qw(e)),
        r = p.useRef(!1),
        s = za(),
        i = p.useMemo(() => Sq(s.search, r.current ? null : t.current), [s.search]),
        a = ai(),
        o = p.useCallback((u, d) => {
            const h = Qw(typeof u == "function" ? u(new URLSearchParams(i)) : u);
            r.current = !0, a("?" + h, d)
        }, [a, i]);
    return [i, o]
}
var Vq = 0,
    Yq = () => `__${String(++Vq)}__`;

