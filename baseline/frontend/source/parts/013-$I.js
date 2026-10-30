function $I(e, t = [], r = [], s = "", i = !1) {
    let a = (o, u, d = i, h) => {
        let m = {
            relativePath: h === void 0 ? o.path || "" : h,
            caseSensitive: o.caseSensitive === !0,
            childrenIndex: u,
            route: o
        };
        if (m.relativePath.startsWith("/")) {
            if (!m.relativePath.startsWith(s) && d) return;
            Gn(m.relativePath.startsWith(s), `Absolute route path "${m.relativePath}" nested under path "${s}" is not valid. An absolute child route path must start with the combined path of all its parent routes.`), m.relativePath = m.relativePath.slice(s.length)
        }
        let x = ho([s, m.relativePath]),
            g = r.concat(m);
        o.children && o.children.length > 0 && (Gn(o.index !== !0, `Index routes must not have child routes. Please remove all child routes from route path "${x}".`), $I(o.children, t, g, x, d)), !(o.path == null && !o.index) && t.push({
            path: x,
            score: P7(x, o.index),
            routesMeta: g
        })
    };
    return e.forEach((o, u) => {
        var d;
        if (o.path === "" || !((d = o.path) != null && d.includes("?"))) a(o, u);
        else
            for (let h of HI(o.path)) a(o, u, !0, h)
    }), t
}

function HI(e) {
    let t = e.split("/");
    if (t.length === 0) return [];
    let [r, ...s] = t, i = r.endsWith("?"), a = r.replace(/\?$/, "");
    if (s.length === 0) return i ? [a, ""] : [a];
    let o = HI(s.join("/")),
        u = [];
    return u.push(...o.map(d => d === "" ? a : [a, d].join("/"))), i && u.push(...o), u.map(d => e.startsWith("/") && d === "" ? "/" : d)
}

function k7(e) {
    e.sort((t, r) => t.score !== r.score ? r.score - t.score : M7(t.routesMeta.map(s => s.childrenIndex), r.routesMeta.map(s => s.childrenIndex)))
}
var N7 = /^:[\w-]+$/,
    E7 = 3,
    D7 = 2,
    O7 = 1,
    A7 = 10,
    T7 = -2,
    XO = e => e === "*";

function P7(e, t) {
    let r = e.split("/"),
        s = r.length;
    return r.some(XO) && (s += T7), t && (s += D7), r.filter(i => !XO(i)).reduce((i, a) => i + (N7.test(a) ? E7 : a === "" ? O7 : A7), s)
}

function M7(e, t) {
    return e.length === t.length && e.slice(0, -1).every((s, i) => s === t[i]) ? e[e.length - 1] - t[t.length - 1] : 0
}

