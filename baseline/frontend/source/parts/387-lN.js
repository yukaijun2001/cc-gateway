function lN() {
    return qP || (qP = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            var s;
            return typeof r == "string" || typeof r == "symbol" ? r : Object.is((s = r == null ? void 0 : r.valueOf) == null ? void 0 : s.call(r), -0) ? "-0" : String(r)
        }
        e.toKey = t
    })(p1)), p1
}
var x1 = {},
    g1 = {},
    KP;

