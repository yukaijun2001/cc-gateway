function ooe() {
    if (bL) return xw;
    bL = 1;
    var e = Ef();

    function t(d, h) {
        return d === h && (d !== 0 || 1 / d === 1 / h) || d !== d && h !== h
    }
    var r = typeof Object.is == "function" ? Object.is : t,
        s = e.useSyncExternalStore,
        i = e.useRef,
        a = e.useEffect,
        o = e.useMemo,
        u = e.useDebugValue;
    return xw.useSyncExternalStoreWithSelector = function(d, h, m, x, g) {
        var B = i(null);
        if (B.current === null) {
            var _ = {
                hasValue: !1,
                value: null
            };
            B.current = _
        } else _ = B.current;
        B = o(function() {
            function y(N) {
                if (!j) {
                    if (j = !0, k = N, N = x(N), g !== void 0 && _.hasValue) {
                        var S = _.value;
                        if (g(S, N)) return D = S
                    }
                    return D = N
                }
                if (S = D, r(k, N)) return S;
                var E = x(N);
                return g !== void 0 && g(S, E) ? (k = N, S) : (k = N, D = E)
            }
            var j = !1,
                k, D, O = m === void 0 ? null : m;
            return [function() {
                return y(h())
            }, O === null ? void 0 : function() {
                return y(O())
            }]
        }, [h, m, x, g]);
        var b = s(d, B[0], B[1]);
        return a(function() {
            _.hasValue = !0, _.value = b
        }, [b]), u(b), b
    }, xw
}
var CL;

function coe() {
    return CL || (CL = 1, pw.exports = ooe()), pw.exports
}
coe();

function uoe(e) {
    e()
}

