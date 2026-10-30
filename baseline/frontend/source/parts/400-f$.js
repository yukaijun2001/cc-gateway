function f$() {
    return oM || (oM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return r == null || typeof r != "object" && typeof r != "function"
        }
        e.isPrimitive = t
    })(T1)), T1
}
var P1 = {},
    cM;

