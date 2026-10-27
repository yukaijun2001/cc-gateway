class u_e extends p.Component {
    render() {
        var {
            hide: t,
            dot: r,
            points: s,
            className: i,
            xAxisId: a,
            yAxisId: o,
            top: u,
            left: d,
            width: h,
            height: m,
            id: x,
            needClip: g,
            zIndex: B
        } = this.props;
        if (t) return null;
        var _ = bn("recharts-line", i),
            b = x,
            {
                r: y,
                strokeWidth: j
            } = KBe(r),
            k = lz(r),
            D = y * 2 + j,
            O = g ? "url(#clipPath-".concat(k ? "" : "dots-").concat(b, ")") : void 0;
        return p.createElement(wc, {
            zIndex: B
        }, p.createElement(oc, {
            className: _
        }, g && p.createElement("defs", null, p.createElement($Be, {
            clipPathId: b,
            xAxisId: a,
            yAxisId: o
        }), !k && p.createElement("clipPath", {
            id: "clipPath-dots-".concat(b)
        }, p.createElement("rect", {
            x: d - D / 2,
            y: u - D / 2,
            width: h + D,
            height: m + D
        }))), p.createElement(FBe, {
            xAxisId: a,
            yAxisId: o,
            data: s,
            dataPointFormatter: c_e,
            errorBarOffset: 0
        }, p.createElement(o_e, {
            props: this.props,
            clipPathId: b
        }))), p.createElement(Ave, {
            activeDot: this.props.activeDot,
            points: s,
            mainColor: this.props.stroke,
            itemDataKey: this.props.dataKey,
            clipPath: O
        }))
    }
}
var Cz = {
    activeDot: !0,
    animateNewValues: !0,
    animationBegin: 0,
    animationDuration: 1500,
    animationEasing: "ease",
    connectNulls: !1,
    dot: !0,
    fill: "#fff",
    hide: !1,
    isAnimationActive: "auto",
    label: !1,
    legendType: "line",
    stroke: "#3182bd",
    strokeWidth: 1,
    xAxisId: 0,
    yAxisId: 0,
    zIndex: Ki.line,
    type: "linear"
};

