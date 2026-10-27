function v9({
    children: e
}) {
    const [t, r] = p.useState(g9), s = p.useCallback(a => {
        localStorage.setItem("locale", a), r(a)
    }, []), i = p.useCallback((a, ...o) => {
        let u = sA[t][a] ?? sA.en[a] ?? a;
        return o.forEach((d, h) => {
            u = u.replace(`{${h}}`, String(d))
        }), u
    }, [t]);
    return n.jsx(_k.Provider, {
        value: {
            locale: t,
            setLocale: s,
            t: i
        },
        children: e
    })
}

function B9() {
    return p.useContext(_k)
}

function yk() {
    return p.useContext(_k).t
}

