function Wie() {
    return FM || (FM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r, s = 1) {
            const i = [],
                a = Math.floor(s),
                o = (u, d) => {
                    for (let h = 0; h < u.length; h++) {
                        const m = u[h];
                        Array.isArray(m) && d < a ? o(m, d + 1) : i.push(m)
                    }
                };
            return o(r, 0), i
        }
        e.flatten = t
    })(nw)), nw
}
var sw = {},
    $M;

