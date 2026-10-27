function Iq(e, t) {
    let r = p.useContext(gk),
        [s, i] = p.useState(!1),
        [a, o] = p.useState(!1),
        {
            onFocus: u,
            onBlur: d,
            onMouseEnter: h,
            onMouseLeave: m,
            onTouchStart: x
        } = t,
        g = p.useRef(null);
    p.useEffect(() => {
        if (e === "render" && o(!0), e === "viewport") {
            let b = j => {
                    j.forEach(k => {
                        o(k.isIntersecting)
                    })
                },
                y = new IntersectionObserver(b, {
                    threshold: .5
                });
            return g.current && y.observe(g.current), () => {
                y.disconnect()
            }
        }
    }, [e]), p.useEffect(() => {
        if (s) {
            let b = setTimeout(() => {
                o(!0)
            }, 100);
            return () => {
                clearTimeout(b)
            }
        }
    }, [s]);
    let B = () => {
            i(!0)
        },
        _ = () => {
            i(!1), o(!1)
        };
    return r ? e !== "intent" ? [a, g, {}] : [a, g, {
        onFocus: Fm(u, B),
        onBlur: Fm(d, _),
        onMouseEnter: Fm(h, B),
        onMouseLeave: Fm(m, _),
        onTouchStart: Fm(x, B)
    }] : [!1, g, {}]
}

function Fm(e, t) {
    return r => {
        e && e(r), r.defaultPrevented || t(r)
    }
}

