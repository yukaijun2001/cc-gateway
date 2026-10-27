function eA(e, t, r, s, i, a) {
    let o = (d, h) => r[h] ? d.route.id !== r[h].route.id : !0,
        u = (d, h) => {
            var m;
            return r[h].pathname !== d.pathname || ((m = r[h].route.path) == null ? void 0 : m.endsWith("*")) && r[h].params["*"] !== d.params["*"]
        };
    return a === "assets" ? t.filter((d, h) => o(d, h) || u(d, h)) : a === "data" ? t.filter((d, h) => {
        var x;
        let m = s.routes[d.route.id];
        if (!m || !m.hasLoader) return !1;
        if (o(d, h) || u(d, h)) return !0;
        if (d.route.shouldRevalidate) {
            let g = d.route.shouldRevalidate({
                currentUrl: new URL(i.pathname + i.search + i.hash, window.origin),
                currentParams: ((x = r[0]) == null ? void 0 : x.params) || {},
                nextUrl: new URL(e, window.origin),
                nextParams: d.params,
                defaultShouldRevalidate: !0
            });
            if (typeof g == "boolean") return g
        }
        return !0
    }) : []
}

function Tq(e, t, {
    includeHydrateFallback: r
} = {}) {
    return Pq(e.map(s => {
        let i = t.routes[s.route.id];
        if (!i) return [];
        let a = [i.module];
        return i.clientActionModule && (a = a.concat(i.clientActionModule)), i.clientLoaderModule && (a = a.concat(i.clientLoaderModule)), r && i.hydrateFallbackModule && (a = a.concat(i.hydrateFallbackModule)), i.imports && (a = a.concat(i.imports)), a
    }).flat(1))
}

function Pq(e) {
    return [...new Set(e)]
}

function Mq(e) {
    let t = {},
        r = Object.keys(e).sort();
    for (let s of r) t[s] = e[s];
    return t
}

function Lq(e, t) {
    let r = new Set;
    return new Set(t), e.reduce((s, i) => {
        let a = JSON.stringify(Mq(i));
        return r.has(a) || (r.add(a), s.push({
            key: a,
            link: i
        })), s
    }, [])
}

function xk() {
    let e = p.useContext(Of);
    return pk(e, "You must render this element inside a <DataRouterContext.Provider> element"), e
}

function Rq() {
    let e = p.useContext(oy);
    return pk(e, "You must render this element inside a <DataRouterStateContext.Provider> element"), e
}
var gk = p.createContext(void 0);
gk.displayName = "FrameworkContext";

function vk() {
    let e = p.useContext(gk);
    return pk(e, "You must render this element inside a <HydratedRouter> element"), e
}

