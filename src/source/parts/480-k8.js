function k8(e) {
    var {
        cx: t,
        cy: r,
        radius: s,
        startAngle: i,
        endAngle: a
    } = e, o = wi(t, r, s, i), u = wi(t, r, s, a);
    return {
        points: [o, u],
        cx: t,
        cy: r,
        radius: s,
        startAngle: i,
        endAngle: a
    }
}
var sR, iR, aR, lR, oR, cR, uR;

function zS() {
    return zS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, zS.apply(null, arguments)
}

function xd(e, t) {
    return t || (t = e.slice(0)), Object.freeze(Object.defineProperties(e, {
        raw: {
            value: Object.freeze(t)
        }
    }))
}
var zce = (e, t) => {
        var r = xl(t - e),
            s = Math.min(Math.abs(t - e), 359.999);
        return r * s
    },
    cB = e => {
        var {
            cx: t,
            cy: r,
            radius: s,
            angle: i,
            sign: a,
            isExternal: o,
            cornerRadius: u,
            cornerIsExternal: d
        } = e, h = u * (o ? 1 : -1) + s, m = Math.asin(u / h) / T_, x = d ? i : i + a * m, g = wi(t, r, h, x), B = wi(t, r, s, x), _ = d ? i - a * m : i, b = wi(t, r, h * Math.cos(m * T_), _);
        return {
            center: g,
            circleTangency: B,
            lineTangency: b,
            theta: m
        }
    },
    N8 = e => {
        var {
            cx: t,
            cy: r,
            innerRadius: s,
            outerRadius: i,
            startAngle: a,
            endAngle: o
        } = e, u = zce(a, o), d = a + u, h = wi(t, r, i, a), m = wi(t, r, i, d), x = is(sR || (sR = xd(["M ", ",", `
    A `, ",", `,0,
    `, ",", `,
    `, ",", `
  `])), h.x, h.y, i, i, +(Math.abs(u) > 180), +(a > d), m.x, m.y);
        if (s > 0) {
            var g = wi(t, r, s, a),
                B = wi(t, r, s, d);
            x += is(iR || (iR = xd(["L ", ",", `
            A `, ",", `,0,
            `, ",", `,
            `, ",", " Z"])), B.x, B.y, s, s, +(Math.abs(u) > 180), +(a <= d), g.x, g.y)
        } else x += is(aR || (aR = xd(["L ", ",", " Z"])), t, r);
        return x
    },
    Gce = e => {
        var {
            cx: t,
            cy: r,
            innerRadius: s,
            outerRadius: i,
            cornerRadius: a,
            forceCornerRadius: o,
            cornerIsExternal: u,
            startAngle: d,
            endAngle: h
        } = e, m = xl(h - d), {
            circleTangency: x,
            lineTangency: g,
            theta: B
        } = cB({
            cx: t,
            cy: r,
            radius: i,
            angle: d,
            sign: m,
            cornerRadius: a,
            cornerIsExternal: u
        }), {
            circleTangency: _,
            lineTangency: b,
            theta: y
        } = cB({
            cx: t,
            cy: r,
            radius: i,
            angle: h,
            sign: -m,
            cornerRadius: a,
            cornerIsExternal: u
        }), j = u ? Math.abs(d - h) : Math.abs(d - h) - B - y;
        if (j < 0) return o ? is(lR || (lR = xd(["M ", ",", `
        a`, ",", ",0,0,1,", `,0
        a`, ",", ",0,0,1,", `,0
      `])), g.x, g.y, a, a, a * 2, a, a, -a * 2) : N8({
            cx: t,
            cy: r,
            innerRadius: s,
            outerRadius: i,
            startAngle: d,
            endAngle: h
        });
        var k = is(oR || (oR = xd(["M ", ",", `
    A`, ",", ",0,0,", ",", ",", `
    A`, ",", ",0,", ",", ",", ",", `
    A`, ",", ",0,0,", ",", ",", `
  `])), g.x, g.y, a, a, +(m < 0), x.x, x.y, i, i, +(j > 180), +(m < 0), _.x, _.y, a, a, +(m < 0), b.x, b.y);
        if (s > 0) {
            var {
                circleTangency: D,
                lineTangency: O,
                theta: N
            } = cB({
                cx: t,
                cy: r,
                radius: s,
                angle: d,
                sign: m,
                isExternal: !0,
                cornerRadius: a,
                cornerIsExternal: u
            }), {
                circleTangency: S,
                lineTangency: E,
                theta: M
            } = cB({
                cx: t,
                cy: r,
                radius: s,
                angle: h,
                sign: -m,
                isExternal: !0,
                cornerRadius: a,
                cornerIsExternal: u
            }), A = u ? Math.abs(d - h) : Math.abs(d - h) - N - M;
            if (A < 0 && a === 0) return "".concat(k, "L").concat(t, ",").concat(r, "Z");
            k += is(cR || (cR = xd(["L", ",", `
      A`, ",", ",0,0,", ",", ",", `
      A`, ",", ",0,", ",", ",", ",", `
      A`, ",", ",0,0,", ",", ",", "Z"])), E.x, E.y, a, a, +(m < 0), S.x, S.y, s, s, +(A > 180), +(m > 0), D.x, D.y, a, a, +(m < 0), O.x, O.y)
        } else k += is(uR || (uR = xd(["L", ",", "Z"])), t, r);
        return k
    },
    qce = {
        cx: 0,
        cy: 0,
        innerRadius: 0,
        outerRadius: 0,
        startAngle: 0,
        endAngle: 0,
        cornerRadius: 0,
        forceCornerRadius: !1,
        cornerIsExternal: !1
    },
    E8 = e => {
        var t = va(e, qce),
            {
                cx: r,
                cy: s,
                innerRadius: i,
                outerRadius: a,
                cornerRadius: o,
                forceCornerRadius: u,
                cornerIsExternal: d,
                startAngle: h,
                endAngle: m,
                className: x
            } = t;
        if (a < i || h === m) return null;
        var g = bn("recharts-sector", x),
            B = a - i,
            _ = ku(o, B, 0, !0),
            b;
        return _ > 0 && Math.abs(h - m) < 360 ? b = Gce({
            cx: r,
            cy: s,
            innerRadius: i,
            outerRadius: a,
            cornerRadius: Math.min(_, B / 2),
            forceCornerRadius: u,
            cornerIsExternal: d,
            startAngle: h,
            endAngle: m
        }) : b = N8({
            cx: r,
            cy: s,
            innerRadius: i,
            outerRadius: a,
            startAngle: h,
            endAngle: m
        }), p.createElement("path", zS({}, Ji(t), {
            className: g,
            d: b
        }))
    };

