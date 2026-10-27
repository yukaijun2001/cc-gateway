function Lse(e, t) {
    if (!(!((o = e.length) > 0) || !((a = (i = e[t[0]]).length) > 0))) {
        for (var r = 0, s = 1, i, a, o; s < a; ++s) {
            for (var u = 0, d = 0, h = 0; u < o; ++u) {
                for (var m = e[t[u]], x = m[s][1] || 0, g = m[s - 1][1] || 0, B = (x - g) / 2, _ = 0; _ < u; ++_) {
                    var b = e[t[_]],
                        y = b[s][1] || 0,
                        j = b[s - 1][1] || 0;
                    B += y - j
                }
                d += x, h += B * x
            }
            i[s - 1][1] += i[s - 1][0] = r, d && (r -= h / d)
        }
        i[s - 1][1] += i[s - 1][0] = r, Td(e, t)
    }
}
var h1 = {},
    f1 = {},
    zP;

