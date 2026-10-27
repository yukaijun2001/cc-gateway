function oie() {
    return sM || (sM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return typeof r == "object" && r !== null
        }
        e.isObjectLike = t
    })(S1)), S1
}
var iM;

