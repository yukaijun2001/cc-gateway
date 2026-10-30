function Jce() {
    return hR || (hR = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = Wce();

        function r(s) {
            return s ? (s = t.toNumber(s), s === 1 / 0 || s === -1 / 0 ? (s < 0 ? -1 : 1) * Number.MAX_VALUE : s === s ? s : 0) : s === 0 ? s : 0
        }
        e.toFinite = r
    })(yw)), yw
}
var fR;

