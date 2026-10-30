function Vve(e, t, r, s, i) {
    for (var a = (s || []).slice(), o = a.length, {
            start: u
        } = t, {
            end: d
        } = t, h = function(g) {
            var B = a[g];
            if (B == null) return 1;
            var _ = B,
                b, y = () => (b === void 0 && (b = r(B, g)), b);
            if (g === o - 1) {
                var j = e * (_.coordinate + e * y() / 2 - d);
                a[g] = _ = Ai(Ai({}, _), {}, {
                    tickCoord: j > 0 ? _.coordinate - j * e : _.coordinate
                })
            } else a[g] = _ = Ai(Ai({}, _), {}, {
                tickCoord: _.coordinate
            });
            if (_.tickCoord != null) {
                var k = Px(e, _.tickCoord, y, u, d);
                k && (d = _.tickCoord - e * (y() / 2 + i), a[g] = Ai(Ai({}, _), {}, {
                    isShow: !0
                }))
            }
        }, m = o - 1; m >= 0; m--) h(m);
    return a
}

