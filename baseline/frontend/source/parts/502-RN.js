function RN() {
    var e = new CR,
        t = [],
        r = [],
        s = WS;

    function i(a) {
        let o = e.get(a);
        if (o === void 0) {
            if (s !== WS) return s;
            e.set(a, o = t.push(a) - 1)
        }
        return r[o % r.length]
    }
    return i.domain = function(a) {
        if (!arguments.length) return t.slice();
        t = [], e = new CR;
        for (const o of a) e.has(o) || e.set(o, t.push(o) - 1);
        return i
    }, i.range = function(a) {
        return arguments.length ? (r = Array.from(a), i) : r.slice()
    }, i.unknown = function(a) {
        return arguments.length ? (s = a, i) : s
    }, i.copy = function() {
        return RN(t, r).unknown(s)
    }, wl.apply(i, arguments), i
}

