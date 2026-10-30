function Sle() {
    return uL || (uL = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r, s, {
            signal: i,
            edges: a
        } = {}) {
            let o, u = null;
            const d = a != null && a.includes("leading"),
                h = a == null || a.includes("trailing"),
                m = () => {
                    u !== null && (r.apply(o, u), o = void 0, u = null)
                },
                x = () => {
                    h && m(), b()
                };
            let g = null;
            const B = () => {
                    g != null && clearTimeout(g), g = setTimeout(() => {
                        g = null, x()
                    }, s)
                },
                _ = () => {
                    g !== null && (clearTimeout(g), g = null)
                },
                b = () => {
                    _(), o = void 0, u = null
                },
                y = () => {
                    m()
                },
                j = function(...k) {
                    if (i != null && i.aborted) return;
                    o = this, u = k;
                    const D = g == null;
                    B(), d && D && m()
                };
            return j.schedule = B, j.cancel = b, j.flush = y, i == null || i.addEventListener("abort", b, {
                once: !0
            }), j
        }
        e.debounce = t
    })(dw)), dw
}
var dL;

