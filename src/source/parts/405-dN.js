function dN() {
    return fM || (fM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return r == null ? r === void 0 ? "[object Undefined]" : "[object Null]" : Object.prototype.toString.call(r)
        }
        e.getTag = t
    })(I1)), I1
}
var F1 = {},
    mM;

