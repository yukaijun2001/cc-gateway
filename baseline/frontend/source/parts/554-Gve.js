function Gve(e, t, r, s, i) {
    for (var a = (s || []).slice(), {
            start: o,
            end: u
        } = t, d = 0, h = 1, m = o, x = function() {
            var _ = s == null ? void 0 : s[d];
            if (_ === void 0) return {
                v: hz(s, h)
            };
            var b = d,
                y, j = () => (y === void 0 && (y = r(_, b)), y),
                k = _.coordinate,
                D = d === 0 || Px(e, k, j, m, u);
            D || (d = 0, m = o, h += 1), D && (m = k + e * (j() / 2 + i), d += h)
        }, g; h <= a.length;)
        if (g = x(), g) return g.v;
    return []
}

