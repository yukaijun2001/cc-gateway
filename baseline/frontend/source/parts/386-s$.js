function s$() {
    return GP || (GP = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            switch (typeof r) {
                case "number":
                case "symbol":
                    return !1;
                case "string":
                    return r.includes(".") || r.includes("[") || r.includes("]")
            }
        }
        e.isDeepKey = t
    })(m1)), m1
}
var p1 = {},
    qP;

