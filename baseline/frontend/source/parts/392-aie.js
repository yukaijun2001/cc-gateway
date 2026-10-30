function aie() {
    return eM || (eM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r, s) {
            return function(...i) {
                return r.apply(this, i.slice(0, s))
            }
        }
        e.ary = t
    })(y1)), y1
}
var b1 = {},
    tM;

