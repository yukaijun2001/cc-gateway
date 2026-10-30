function kle() {
    return dL || (dL = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = Sle();

        function r(s, i = 0, a = {}) {
            typeof a != "object" && (a = {});
            const {
                leading: o = !1,
                trailing: u = !0,
                maxWait: d
            } = a, h = Array(2);
            o && (h[0] = "leading"), u && (h[1] = "trailing");
            let m, x = null;
            const g = t.debounce(function(...b) {
                    m = s.apply(this, b), x = null
                }, i, {
                    edges: h
                }),
                B = function(...b) {
                    return d != null && (x === null && (x = Date.now()), Date.now() - x >= d) ? (m = s.apply(this, b), x = Date.now(), g.cancel(), g.schedule(), m) : (g.apply(this, b), m)
                },
                _ = () => (g.flush(), m);
            return B.cancel = g.cancel, B.flush = _, B
        }
        e.debounce = r
    })(uw)), uw
}
var hL;

