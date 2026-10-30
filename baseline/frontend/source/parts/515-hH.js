function hH() {
    var e = UN(),
        t = [0, 1],
        r = !1,
        s;

    function i(a) {
        var o = bde(e(a));
        return isNaN(o) ? s : r ? Math.round(o) : o
    }
    return i.invert = function(a) {
        return e.invert(JR(a))
    }, i.domain = function(a) {
        return arguments.length ? (e.domain(a), i) : e.domain()
    }, i.range = function(a) {
        return arguments.length ? (e.range((t = Array.from(a, $_)).map(JR)), i) : t.slice()
    }, i.rangeRound = function(a) {
        return i.range(a).round(!0)
    }, i.round = function(a) {
        return arguments.length ? (r = !!a, i) : r
    }, i.clamp = function(a) {
        return arguments.length ? (e.clamp(a), i) : e.clamp()
    }, i.unknown = function(a) {
        return arguments.length ? (s = a, i) : s
    }, i.copy = function() {
        return hH(e.domain(), t).round(r).clamp(e.clamp()).unknown(s)
    }, wl.apply(i, arguments), Ou(i)
}

