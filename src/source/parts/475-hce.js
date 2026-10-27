function hce(e, t, r, s, i, a) {
    var o, u = s.reduce((g, B) => qs(qs({}, g), {}, {
            [B]: {
                from: e[B],
                velocity: 0,
                to: t[B]
            }
        }), {}),
        d = () => Sx((g, B) => B.from, u),
        h = () => !Object.values(u).filter(US).length,
        m = null,
        x = g => {
            o || (o = g);
            var B = g - o,
                _ = B / r.dt;
            u = C8(r, u, _), i(qs(qs(qs({}, e), t), d())), o = g, h() || (m = a.setTimeout(x))
        };
    return () => (m = a.setTimeout(x), () => {
        var g;
        (g = m) === null || g === void 0 || g()
    })
}

