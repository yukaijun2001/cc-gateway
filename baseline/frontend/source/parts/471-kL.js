function kL(e) {
    var {
        allowEscapeViewBox: t,
        coordinate: r,
        key: s,
        offset: i,
        position: a,
        reverseDirection: o,
        tooltipDimension: u,
        viewBox: d,
        viewBoxDimension: h
    } = e;
    if (a && Mt(a[s])) return a[s];
    var m = r[s] - u - (i > 0 ? i : 0),
        x = r[s] + i;
    if (t[s]) return o[s] ? m : x;
    var g = d[s];
    if (g == null) return 0;
    if (o[s]) {
        var B = m,
            _ = g;
        return B < _ ? Math.max(x, g) : Math.max(m, g)
    }
    if (h == null) return 0;
    var b = x + u,
        y = g + h;
    return b > y ? Math.max(m, g) : Math.max(x, g)
}

function Poe(e) {
    var {
        translateX: t,
        translateY: r,
        useTranslate3d: s
    } = e;
    return {
        transform: s ? "translate3d(".concat(t, "px, ").concat(r, "px, 0)") : "translate(".concat(t, "px, ").concat(r, "px)")
    }
}

