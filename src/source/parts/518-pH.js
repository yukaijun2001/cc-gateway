function pH() {
    var e = [.5],
        t = [0, 1],
        r, s = 1;

    function i(a) {
        return a != null && a <= a ? t[rg(e, a, 0, s)] : r
    }
    return i.domain = function(a) {
        return arguments.length ? (e = Array.from(a), s = Math.min(e.length, t.length - 1), i) : e.slice()
    }, i.range = function(a) {
        return arguments.length ? (t = Array.from(a), s = Math.min(e.length, t.length - 1), i) : t.slice()
    }, i.invertExtent = function(a) {
        var o = t.indexOf(a);
        return [e[o - 1], e[o]]
    }, i.unknown = function(a) {
        return arguments.length ? (r = a, i) : r
    }, i.copy = function() {
        return pH().domain(e).range(t).unknown(r)
    }, wl.apply(i, arguments)
}
const kw = new Date,
    Nw = new Date;

