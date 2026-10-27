function xie() {
    return BM || (BM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = g$(),
            r = dN(),
            s = x$();

        function i(a, o) {
            return t.cloneDeepWith(a, (u, d, h, m) => {
                const x = o == null ? void 0 : o(u, d, h, m);
                if (x !== void 0) return x;
                if (typeof a == "object") {
                    if (r.getTag(a) === s.objectTag && typeof a.constructor != "function") {
                        const g = {};
                        return m.set(a, g), t.copyProperties(g, a, h, m), g
                    }
                    switch (Object.prototype.toString.call(a)) {
                        case s.numberTag:
                        case s.stringTag:
                        case s.booleanTag: {
                            const g = new a.constructor(a == null ? void 0 : a.valueOf());
                            return t.copyProperties(g, a), g
                        }
                        case s.argumentsTag: {
                            const g = {};
                            return t.copyProperties(g, a), g.length = a.length, g[Symbol.iterator] = a[Symbol.iterator], g
                        }
                        default:
                            return
                    }
                }
            })
        }
        e.cloneDeepWith = i
    })(z1)), z1
}
var _M;

