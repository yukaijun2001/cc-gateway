function Uie(e, ...t) {
    const r = typeof e == "function" ? {
            memoize: e,
            memoizeOptions: t
        } : e,
        s = (...i) => {
            let a = 0,
                o = 0,
                u, d = {},
                h = i.pop();
            typeof h == "object" && (d = h, h = i.pop()), Pie(h, `createSelector expects an output function after the inputs, but received: [${typeof h}]`);
            const m = {
                    ...r,
                    ...d
                },
                {
                    memoize: x,
                    memoizeOptions: g = [],
                    argsMemoize: B = B$,
                    argsMemoizeOptions: _ = []
                } = m,
                b = TM(g),
                y = TM(_),
                j = Rie(i),
                k = x(function() {
                    return a++, h.apply(null, arguments)
                }, ...b),
                D = B(function() {
                    o++;
                    const N = Iie(j, arguments);
                    return u = k.apply(null, N), u
                }, ...y);
            return Object.assign(D, {
                resultFunc: h,
                memoizedResultFunc: k,
                dependencies: j,
                dependencyRecomputations: () => o,
                resetDependencyRecomputations: () => {
                    o = 0
                },
                lastResult: () => u,
                recomputations: () => a,
                resetRecomputations: () => {
                    a = 0
                },
                memoize: x,
                argsMemoize: B
            })
        };
    return Object.assign(s, {
        withTypes: () => s
    }), s
}
var Ee = Uie(B$),
    zie = Object.assign((e, t = Ee) => {
        Mie(e, `createStructuredSelector expects first argument to be an object where each property is a selector, instead received a ${typeof e}`);
        const r = Object.keys(e),
            s = r.map(a => e[a]);
        return t(s, (...a) => a.reduce((o, u, d) => (o[r[d]] = u, o), {}))
    }, {
        withTypes: () => zie
    }),
    Q1 = {},
    Z1 = {},
    ew = {},
    MM;

