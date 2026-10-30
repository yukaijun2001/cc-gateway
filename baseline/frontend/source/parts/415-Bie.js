function Bie() {
    return CM || (CM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = s$(),
            r = v$(),
            s = vie(),
            i = oN();

        function a(o, u) {
            let d;
            if (Array.isArray(u) ? d = u : typeof u == "string" && t.isDeepKey(u) && (o == null ? void 0 : o[u]) == null ? d = i.toPath(u) : d = [u], d.length === 0) return !1;
            let h = o;
            for (let m = 0; m < d.length; m++) {
                const x = d[m];
                if ((h == null || !Object.hasOwn(h, x)) && !((Array.isArray(h) || s.isArguments(h)) && r.isIndex(x) && x < h.length)) return !1;
                h = h[x]
            }
            return !0
        }
        e.has = a
    })(G1)), G1
}
var wM;

