function p$() {
    return dM || (dM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = die();

        function r(s, i) {
            return t.isMatchWith(s, i, () => {})
        }
        e.isMatch = r
    })(D1)), D1
}
var M1 = {},
    L1 = {},
    R1 = {},
    hM;

