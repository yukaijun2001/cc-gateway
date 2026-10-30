function Ou(e) {
    var t = e.domain;
    return e.ticks = function(r) {
        var s = t();
        return GS(s[0], s[s.length - 1], r ?? 10)
    }, e.tickFormat = function(r, s) {
        var i = t();
        return aH(i[0], i[i.length - 1], r ?? 10, s)
    }, e.nice = function(r) {
        r == null && (r = 10);
        var s = t(),
            i = 0,
            a = s.length - 1,
            o = s[i],
            u = s[a],
            d, h, m = 10;
        for (u < o && (h = o, o = u, u = h, h = i, i = a, a = h); m-- > 0;) {
            if (h = qS(o, u, r), h === d) return s[i] = o, s[a] = u, t(s);
            if (h > 0) o = Math.floor(o / h) * h, u = Math.ceil(u / h) * h;
            else if (h < 0) o = Math.ceil(o * h) / h, u = Math.floor(u * h) / h;
            else break;
            d = h
        }
        return e
    }, e
}

function lH() {
    var e = UN();
    return e.copy = function() {
        return sg(e, lH())
    }, wl.apply(e, arguments), Ou(e)
}

