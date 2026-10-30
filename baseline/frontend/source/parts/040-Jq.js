function Jq(e, {
    target: t,
    replace: r,
    unstable_mask: s,
    state: i,
    preventScrollReset: a,
    relative: o,
    viewTransition: u,
    unstable_defaultShouldRevalidate: d,
    unstable_useTransitions: h
} = {}) {
    let m = ai(),
        x = za(),
        g = $x(e, {
            relative: o
        });
    return p.useCallback(B => {
        if (jq(B, t)) {
            B.preventDefault();
            let _ = r !== void 0 ? r : lx(x) === lx(g),
                b = () => m(e, {
                    replace: _,
                    unstable_mask: s,
                    state: i,
                    preventScrollReset: a,
                    relative: o,
                    viewTransition: u,
                    unstable_defaultShouldRevalidate: d
                });
            h ? p.startTransition(() => b()) : b()
        }
    }, [x, m, g, r, s, i, t, e, a, o, u, d, h])
}

