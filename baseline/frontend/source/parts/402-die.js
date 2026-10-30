function die() {
    return uM || (uM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = h$(),
            r = f$(),
            s = m$();

        function i(m, x, g) {
            return typeof g != "function" ? i(m, x, () => {}) : a(m, x, function B(_, b, y, j, k, D) {
                const O = g(_, b, y, j, k, D);
                return O !== void 0 ? !!O : a(_, b, B, D)
            }, new Map)
        }

        function a(m, x, g, B) {
            if (x === m) return !0;
            switch (typeof x) {
                case "object":
                    return o(m, x, g, B);
                case "function":
                    return Object.keys(x).length > 0 ? a(m, {
                        ...x
                    }, g, B) : s.isEqualsSameValueZero(m, x);
                default:
                    return t.isObject(m) ? typeof x == "string" ? x === "" : !0 : s.isEqualsSameValueZero(m, x)
            }
        }

        function o(m, x, g, B) {
            if (x == null) return !0;
            if (Array.isArray(x)) return d(m, x, g, B);
            if (x instanceof Map) return u(m, x, g, B);
            if (x instanceof Set) return h(m, x, g, B);
            const _ = Object.keys(x);
            if (m == null || r.isPrimitive(m)) return _.length === 0;
            if (_.length === 0) return !0;
            if (B != null && B.has(x)) return B.get(x) === m;
            B == null || B.set(x, m);
            try {
                for (let b = 0; b < _.length; b++) {
                    const y = _[b];
                    if (!r.isPrimitive(m) && !(y in m) || x[y] === void 0 && m[y] !== void 0 || x[y] === null && m[y] !== null || !g(m[y], x[y], y, m, x, B)) return !1
                }
                return !0
            } finally {
                B == null || B.delete(x)
            }
        }

        function u(m, x, g, B) {
            if (x.size === 0) return !0;
            if (!(m instanceof Map)) return !1;
            for (const [_, b] of x.entries()) {
                const y = m.get(_);
                if (g(y, b, _, m, x, B) === !1) return !1
            }
            return !0
        }

        function d(m, x, g, B) {
            if (x.length === 0) return !0;
            if (!Array.isArray(m)) return !1;
            const _ = new Set;
            for (let b = 0; b < x.length; b++) {
                const y = x[b];
                let j = !1;
                for (let k = 0; k < m.length; k++) {
                    if (_.has(k)) continue;
                    const D = m[k];
                    let O = !1;
                    if (g(D, y, b, m, x, B) && (O = !0), O) {
                        _.add(k), j = !0;
                        break
                    }
                }
                if (!j) return !1
            }
            return !0
        }

        function h(m, x, g, B) {
            return x.size === 0 ? !0 : m instanceof Set ? d([...m], [...x], g, B) : !1
        }
        e.isMatchWith = i, e.isSetMatch = h
    })(O1)), O1
}
var dM;

