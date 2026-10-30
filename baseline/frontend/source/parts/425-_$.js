function _$() {
    return LM || (LM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return typeof r == "symbol" || r instanceof Symbol
        }
        e.isSymbol = t
    })(rw)), rw
}
var RM;

