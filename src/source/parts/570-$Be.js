function $Be(e) {
    var {
        xAxisId: t,
        yAxisId: r,
        clipPathId: s
    } = e, i = jE(), {
        needClipX: a,
        needClipY: o,
        needClip: u
    } = gz(t, r);
    if (!u || !i) return null;
    var {
        x: d,
        y: h,
        width: m,
        height: x
    } = i;
    return p.createElement("clipPath", {
        id: "clipPath-".concat(s)
    }, p.createElement("rect", {
        x: a ? d : d - m / 2,
        y: o ? h : h - x / 2,
        width: a ? m : m * 2,
        height: o ? x : x * 2
    }))
}
var vz = (e, t, r, s) => xU(e, "xAxis", t, s),
    Bz = (e, t, r, s) => pU(e, "xAxis", t, s),
    _z = (e, t, r, s) => xU(e, "yAxis", r, s),
    yz = (e, t, r, s) => pU(e, "yAxis", r, s),
    HBe = Ee([Yn, vz, _z, Bz, yz], (e, t, r, s, i) => gc(e, "xAxis") ? w_(t, s, !1) : w_(r, i, !1)),
    UBe = (e, t, r, s, i) => i;

function zBe(e) {
    return e.type === "line"
}
var GBe = Ee([IH, UBe], (e, t) => e.filter(zBe).find(r => r.id === t)),
    qBe = Ee([Yn, vz, _z, Bz, yz, GBe, HBe, tg], (e, t, r, s, i, a, o, u) => {
        var {
            chartData: d,
            dataStartIndex: h,
            dataEndIndex: m
        } = u;
        if (!(a == null || t == null || r == null || s == null || i == null || s.length === 0 || i.length === 0 || o == null || e !== "horizontal" && e !== "vertical")) {
            var {
                dataKey: x,
                data: g
            } = a, B;
            if (g != null && g.length > 0 ? B = g : B = d == null ? void 0 : d.slice(h, m + 1), B != null) return h_e({
                layout: e,
                xAxis: t,
                yAxis: r,
                xAxisTicks: s,
                yAxisTicks: i,
                dataKey: x,
                bandSize: o,
                displayedData: B
            })
        }
    });

