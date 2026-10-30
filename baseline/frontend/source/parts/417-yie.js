function yie() {
    return jM || (jM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = u$(),
            r = uie(),
            s = pie(),
            i = _ie();

        function a(o) {
            if (o == null) return t.identity;
            switch (typeof o) {
                case "function":
                    return o;
                case "object":
                    return Array.isArray(o) && o.length === 2 ? i.matchesProperty(o[0], o[1]) : s.matches(o);
                case "string":
                case "symbol":
                case "number":
                    return r.property(o)
            }
        }
        e.iteratee = a
    })(k1)), k1
}
var SM;

