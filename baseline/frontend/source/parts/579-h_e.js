function h_e(e) {
    var {
        layout: t,
        xAxis: r,
        yAxis: s,
        xAxisTicks: i,
        yAxisTicks: a,
        dataKey: o,
        bandSize: u,
        displayedData: d
    } = e;
    return d.map((h, m) => {
        var x = ni(h, o);
        if (t === "horizontal") {
            var g = iL({
                    axis: r,
                    ticks: i,
                    bandSize: u,
                    entry: h,
                    index: m
                }),
                B = ii(x) ? null : s.scale.map(x);
            return {
                x: g,
                y: B ?? null,
                value: x,
                payload: h
            }
        }
        var _ = ii(x) ? null : r.scale.map(x),
            b = iL({
                axis: s,
                ticks: a,
                bandSize: u,
                entry: h,
                index: m
            });
        return _ == null || b == null ? null : {
            x: _,
            y: b,
            value: x,
            payload: h
        }
    }).filter(Boolean)
}

