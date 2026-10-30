function mH() {
    var e = 0,
        t = 1,
        r = 1,
        s = [.5],
        i = [0, 1],
        a;

    function o(d) {
        return d != null && d <= d ? i[rg(s, d, 0, r)] : a
    }

    function u() {
        var d = -1;
        for (s = new Array(r); ++d < r;) s[d] = ((d + 1) * t - (d - r) * e) / (r + 1);
        return o
    }
    return o.domain = function(d) {
        return arguments.length ? ([e, t] = d, e = +e, t = +t, u()) : [e, t]
    }, o.range = function(d) {
        return arguments.length ? (r = (i = Array.from(d)).length - 1, u()) : i.slice()
    }, o.invertExtent = function(d) {
        var h = i.indexOf(d);
        return h < 0 ? [NaN, NaN] : h < 1 ? [e, s[0]] : h >= r ? [s[r - 1], t] : [s[h - 1], s[h]]
    }, o.unknown = function(d) {
        return arguments.length && (a = d), o
    }, o.thresholds = function() {
        return s.slice()
    }, o.copy = function() {
        return mH().domain([e, t]).range(i).unknown(a)
    }, wl.apply(Ou(o), arguments)
}

