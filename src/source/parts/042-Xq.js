function Xq() {
    let {
        router: e
    } = r4("useSubmit"), {
        basename: t
    } = p.useContext(Ua), r = pq(), s = e.fetch, i = e.navigate;
    return p.useCallback(async (a, o = {}) => {
        let {
            action: u,
            method: d,
            encType: h,
            formData: m,
            body: x
        } = Eq(a, t);
        if (o.navigate === !1) {
            let g = o.fetcherKey || Yq();
            await s(g, r, o.action || u, {
                unstable_defaultShouldRevalidate: o.unstable_defaultShouldRevalidate,
                preventScrollReset: o.preventScrollReset,
                formData: m,
                body: x,
                formMethod: o.method || d,
                formEncType: o.encType || h,
                flushSync: o.flushSync
            })
        } else await i(o.action || u, {
            unstable_defaultShouldRevalidate: o.unstable_defaultShouldRevalidate,
            preventScrollReset: o.preventScrollReset,
            formData: m,
            body: x,
            formMethod: o.method || d,
            formEncType: o.encType || h,
            replace: o.replace,
            state: o.state,
            fromRouteId: r,
            flushSync: o.flushSync,
            viewTransition: o.viewTransition
        })
    }, [s, i, t, r])
}

