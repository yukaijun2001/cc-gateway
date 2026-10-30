function Ise() {
    return KP || (KP = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            if (r == null) return "";
            if (typeof r == "string") return r;
            if (Array.isArray(r)) return r.map(t).join(",");
            const s = String(r);
            return s === "0" && Object.is(Number(r), -0) ? "-0" : s
        }
        e.toString = t
    })(g1)), g1
}
var WP;

