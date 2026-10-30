function Fpe(e) {
    var t, {
            coordinate: r,
            payload: s,
            index: i,
            offset: a,
            tooltipAxisBandSize: o,
            layout: u,
            cursor: d,
            tooltipEventType: h,
            chartName: m
        } = e,
        x = r,
        g = s,
        B = i;
    if (!d || !x || m !== "ScatterChart" && h !== "axis") return null;
    var _, b, y;
    if (m === "ScatterChart") _ = x, b = rce, y = Ki.cursorLine;
    else if (m === "BarChart") _ = nce(u, x, a, o), b = S8, y = Ki.cursorRectangle;
    else if (u === "radial" && c$(x)) {
        var {
            cx: j,
            cy: k,
            radius: D,
            startAngle: O,
            endAngle: N
        } = k8(x);
        _ = {
            cx: j,
            cy: k,
            startAngle: O,
            endAngle: N,
            innerRadius: D,
            outerRadius: D
        }, b = E8, y = Ki.cursorLine
    } else _ = {
        points: Kce(u, x, a)
    }, b = y8, y = Ki.cursorLine;
    var S = typeof d == "object" && "className" in d ? d.className : void 0,
        E = mB(mB(mB(mB({
            stroke: "#ccc",
            pointerEvents: "none"
        }, a), _), by(d)), {}, {
            payload: g,
            payloadIndex: B,
            className: bn("recharts-tooltip-cursor", S)
        });
    return p.createElement(wc, {
        zIndex: (t = e.zIndex) !== null && t !== void 0 ? t : y
    }, p.createElement(Ipe, {
        cursor: d,
        cursorComp: b,
        cursorProps: E
    }))
}

