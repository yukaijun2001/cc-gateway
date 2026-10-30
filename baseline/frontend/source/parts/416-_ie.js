function _ie() {
    return wM || (wM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = p$(),
            r = lN(),
            s = gie(),
            i = cN(),
            a = Bie();

        function o(u, d) {
            switch (typeof u) {
                case "object": {
                    Object.is(u == null ? void 0 : u.valueOf(), -0) && (u = "-0");
                    break
                }
                case "number": {
                    u = r.toKey(u);
                    break
                }
            }
            return d = s.cloneDeep(d),
                function(h) {
                    const m = i.get(h, u);
                    return m === void 0 ? a.has(h, u) : d === void 0 ? m === void 0 : t.isMatch(m, d)
                }
        }
        e.matchesProperty = o
    })(H1)), H1
}
var jM;

