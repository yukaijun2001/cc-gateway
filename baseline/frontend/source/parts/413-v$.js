function v$() {
    return yM || (yM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = /^(?:0|[1-9]\d*)$/;

        function r(s, i = Number.MAX_SAFE_INTEGER) {
            switch (typeof s) {
                case "number":
                    return Number.isInteger(s) && s >= 0 && s < i;
                case "symbol":
                    return !1;
                case "string":
                    return t.test(s)
            }
        }
        e.isIndex = r
    })(q1)), q1
}
var K1 = {},
    bM;

