function kH() {
    var e = [],
        t = Wi;

    function r(s) {
        if (s != null && !isNaN(s = +s)) return t((rg(e, s, 1) - 1) / (e.length - 1))
    }
    return r.domain = function(s) {
        if (!arguments.length) return e.slice();
        e = [];
        for (let i of s) i != null && !isNaN(i = +i) && e.push(i);
        return e.sort(wu), r
    }, r.interpolator = function(s) {
        return arguments.length ? (t = s, r) : t
    }, r.range = function() {
        return e.map((s, i) => t(i / (e.length - 1)))
    }, r.quantiles = function(s) {
        return Array.from({
            length: s + 1
        }, (i, a) => jue(e, a / s))
    }, r.copy = function() {
        return kH(t).domain(e)
    }, _c.apply(r, arguments)
}

