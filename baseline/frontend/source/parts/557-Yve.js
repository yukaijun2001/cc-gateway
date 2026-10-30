function Yve(e, t, r, s, i, a) {
    var o = (s || []).slice(),
        u = o.length,
        {
            start: d,
            end: h
        } = t;
    if (a) {
        var m = s[u - 1];
        if (m != null) {
            var x = r(m, u - 1),
                g = e * (m.coordinate + e * x / 2 - h);
            if (o[u - 1] = m = Ai(Ai({}, m), {}, {
                    tickCoord: g > 0 ? m.coordinate - g * e : m.coordinate
                }), m.tickCoord != null) {
                var B = Px(e, m.tickCoord, () => x, d, h);
                B && (h = m.tickCoord - e * (x / 2 + i), o[u - 1] = Ai(Ai({}, m), {}, {
                    isShow: !0
                }))
            }
        }
    }
    for (var _ = a ? u - 1 : u, b = function(k) {
            var D = o[k];
            if (D == null) return 1;
            var O = D,
                N, S = () => (N === void 0 && (N = r(D, k)), N);
            if (k === 0) {
                var E = e * (O.coordinate - e * S() / 2 - d);
                o[k] = O = Ai(Ai({}, O), {}, {
                    tickCoord: E < 0 ? O.coordinate - E * e : O.coordinate
                })
            } else o[k] = O = Ai(Ai({}, O), {}, {
                tickCoord: O.coordinate
            });
            if (O.tickCoord != null) {
                var M = Px(e, O.tickCoord, S, d, h);
                M && (d = O.tickCoord + e * (S() / 2 + i), o[k] = Ai(Ai({}, O), {}, {
                    isShow: !0
                }))
            }
        }, y = 0; y < _; y++) b(y);
    return o
}

