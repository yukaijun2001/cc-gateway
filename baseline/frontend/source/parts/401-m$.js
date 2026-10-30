function m$() {
    return cM || (cM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r, s) {
            return r === s || Number.isNaN(r) && Number.isNaN(s)
        }
        e.isEqualsSameValueZero = t
    })(P1)), P1
}
var uM;

