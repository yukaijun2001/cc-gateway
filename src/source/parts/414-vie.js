function vie() {
    return bM || (bM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = dN();

        function r(s) {
            return s !== null && typeof s == "object" && t.getTag(s) === "[object Arguments]"
        }
        e.isArguments = r
    })(K1)), K1
}
var CM;

