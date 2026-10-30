function fce(e, t, r, s, i, a, o) {
    var u = null,
        d = i.reduce((x, g) => {
            var B = e[g],
                _ = t[g];
            return B == null || _ == null ? x : qs(qs({}, x), {}, {
                [g]: [B, _]
            })
        }, {}),
        h, m = x => {
            h || (h = x);
            var g = (x - h) / s,
                B = Sx((b, y) => D_(...y, r(g)), d);
            if (a(qs(qs(qs({}, e), t), B)), g < 1) u = o.setTimeout(m);
            else {
                var _ = Sx((b, y) => D_(...y, r(1)), d);
                a(qs(qs(qs({}, e), t), _))
            }
        };
    return () => (u = o.setTimeout(m), () => {
        var x;
        (x = u) === null || x === void 0 || x()
    })
}
const mce = (e, t, r, s, i, a) => {
    var o = oce(e, t);
    return r == null ? () => (i(qs(qs({}, e), t)), () => {}) : r.isStepper === !0 ? hce(e, t, r, o, i, a) : fce(e, t, r, s, o, i, a)
};
var O_ = 1e-4,
    w8 = (e, t) => [0, 3 * e, 3 * t - 6 * e, 3 * e - 3 * t + 1],
    j8 = (e, t) => e.map((r, s) => r * t ** s).reduce((r, s) => r + s),
    IL = (e, t) => r => {
        var s = w8(e, t);
        return j8(s, r)
    },
    pce = (e, t) => r => {
        var s = w8(e, t),
            i = [...s.map((a, o) => a * o).slice(1), 0];
        return j8(i, r)
    },
    xce = e => {
        var t, r = e.split("(");
        if (r.length !== 2 || r[0] !== "cubic-bezier") return null;
        var s = (t = r[1]) === null || t === void 0 || (t = t.split(")")[0]) === null || t === void 0 ? void 0 : t.split(",");
        if (s == null || s.length !== 4) return null;
        var i = s.map(a => parseFloat(a));
        return [i[0], i[1], i[2], i[3]]
    },
    gce = function() {
        for (var t = arguments.length, r = new Array(t), s = 0; s < t; s++) r[s] = arguments[s];
        if (r.length === 1) switch (r[0]) {
            case "linear":
                return [0, 0, 1, 1];
            case "ease":
                return [.25, .1, .25, 1];
            case "ease-in":
                return [.42, 0, 1, 1];
            case "ease-out":
                return [.42, 0, .58, 1];
            case "ease-in-out":
                return [0, 0, .58, 1];
            default: {
                var i = xce(r[0]);
                if (i) return i
            }
        }
        return r.length === 4 ? r : [0, 0, 1, 1]
    },
    vce = (e, t, r, s) => {
        var i = IL(e, r),
            a = IL(t, s),
            o = pce(e, r),
            u = h => h > 1 ? 1 : h < 0 ? 0 : h,
            d = h => {
                for (var m = h > 1 ? 1 : h, x = m, g = 0; g < 8; ++g) {
                    var B = i(x) - m,
                        _ = o(x);
                    if (Math.abs(B - m) < O_ || _ < O_) return a(x);
                    x = u(x - B / _)
                }
                return a(x)
            };
        return d.isStepper = !1, d
    },
    FL = function() {
        return vce(...gce(...arguments))
    },
    Bce = function() {
        var t = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {},
            {
                stiff: r = 100,
                damping: s = 8,
                dt: i = 17
            } = t,
            a = (o, u, d) => {
                var h = -(o - u) * r,
                    m = d * s,
                    x = d + (h - m) * i / 1e3,
                    g = d * i / 1e3 + o;
                return Math.abs(g - u) < O_ && Math.abs(x) < O_ ? [u, 0] : [g, x]
            };
        return a.isStepper = !0, a.dt = i, a
    },
    _ce = e => {
        if (typeof e == "string") switch (e) {
            case "ease":
            case "ease-in-out":
            case "ease-out":
            case "ease-in":
            case "linear":
                return FL(e);
            case "spring":
                return Bce();
            default:
                if (e.split("(")[0] === "cubic-bezier") return FL(e)
        }
        return typeof e == "function" ? e : null
    };

