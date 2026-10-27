function lie() {
    return rM || (rM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return Number.isSafeInteger(r) && r >= 0
        }
        e.isLength = t
    })(j1)), j1
}
var nM;

