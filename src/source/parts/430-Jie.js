function Jie() {
    return HM || (HM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = Kie(),
            r = Wie(),
            s = y$();

        function i(a, ...o) {
            const u = o.length;
            return u > 1 && s.isIterateeCall(a, o[0], o[1]) ? o = [] : u > 2 && s.isIterateeCall(o[0], o[1], o[2]) && (o = [o[0]]), t.orderBy(a, r.flatten(o), ["asc"])
        }
        e.sortBy = i
    })(Q1)), Q1
}
var iw, UM;

function Vie() {
    return UM || (UM = 1, iw = Jie().sortBy), iw
}
var Yie = Vie();
const ky = Nu(Yie);
var b$ = e => e.legend.settings,
    Xie = e => e.legend.size,
    Qie = e => e.legend.payload;
Ee([Qie, b$], (e, t) => {
    var {
        itemSorter: r
    } = t, s = e.flat(1);
    return r ? ky(s, r) : s
});
var nB = 1;

