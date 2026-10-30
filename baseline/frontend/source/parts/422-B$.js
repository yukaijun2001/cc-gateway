function B$(e, t = {}) {
    let r = rB();
    const {
        resultEqualityCheck: s
    } = t;
    let i, a = 0;

    function o() {
        var x;
        let u = r;
        const {
            length: d
        } = arguments;
        for (let g = 0, B = d; g < B; g++) {
            const _ = arguments[g];
            if (typeof _ == "function" || typeof _ == "object" && _ !== null) {
                let b = u.o;
                b === null && (u.o = b = new WeakMap);
                const y = b.get(_);
                y === void 0 ? (u = rB(), b.set(_, u)) : u = y
            } else {
                let b = u.p;
                b === null && (u.p = b = new Map);
                const y = b.get(_);
                y === void 0 ? (u = rB(), b.set(_, u)) : u = y
            }
        }
        const h = u;
        let m;
        if (u.s === PM) m = u.v;
        else if (m = e.apply(null, arguments), a++, s) {
            const g = ((x = i == null ? void 0 : i.deref) == null ? void 0 : x.call(i)) ?? i;
            g != null && s(g, m) && (m = g, a !== 0 && a--), i = typeof m == "object" && m !== null || typeof m == "function" ? new $ie(m) : m
        }
        return h.s = PM, h.v = m, m
    }
    return o.clearCache = () => {
        r = rB(), o.resetResultsCount()
    }, o.resultsCount = () => a, o.resetResultsCount = () => {
        a = 0
    }, o
}

