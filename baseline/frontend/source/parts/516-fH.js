function fH() {
    var e = [],
        t = [],
        r = [],
        s;

    function i() {
        var o = 0,
            u = Math.max(1, t.length);
        for (r = new Array(u - 1); ++o < u;) r[o - 1] = Sue(e, o / u);
        return a
    }

    function a(o) {
        return o == null || isNaN(o = +o) ? s : t[rg(r, o)]
    }
    return a.invertExtent = function(o) {
        var u = t.indexOf(o);
        return u < 0 ? [NaN, NaN] : [u > 0 ? r[u - 1] : e[0], u < r.length ? r[u] : e[e.length - 1]]
    }, a.domain = function(o) {
        if (!arguments.length) return e.slice();
        e = [];
        for (let u of o) u != null && !isNaN(u = +u) && e.push(u);
        return e.sort(wu), i()
    }, a.range = function(o) {
        return arguments.length ? (t = Array.from(o), i()) : t.slice()
    }, a.unknown = function(o) {
        return arguments.length ? (s = o, a) : s
    }, a.quantiles = function() {
        return r.slice()
    }, a.copy = function() {
        return fH().domain(e).range(t).unknown(s)
    }, wl.apply(a, arguments)
}

