function L_e(e) {
    var {
        yAxisId: t,
        className: r,
        width: s,
        label: i
    } = e, a = p.useRef(null), o = p.useRef(null), u = $t(n8), d = Ba(), h = Ts(), m = "yAxis", x = $t(S => qfe(S, t)), g = $t(S => Gfe(S, t)), B = $t(S => mU(S, m, t, d)), _ = $t(S => MH(S, t));
    if (p.useLayoutEffect(() => {
            if (!(s !== "auto" || !x || wE(i) || p.isValidElement(i) || _ == null)) {
                var S = a.current;
                if (S) {
                    var E = S.getCalculatedWidth();
                    Math.round(x.width) !== Math.round(E) && h(Cve({
                        id: t,
                        width: E
                    }))
                }
            }
        }, [B, x, h, i, t, s, _]), x == null || g == null || _ == null) return null;
    var {
        dangerouslySetInnerHTML: b,
        ticks: y,
        scale: j
    } = e, k = ik(e, E_e), {
        id: D,
        scale: O
    } = _, N = ik(_, D_e);
    return p.createElement(kE, sk({}, k, N, {
        ref: a,
        labelRef: o,
        x: g.x,
        y: g.y,
        tickTextProps: s === "auto" ? {
            width: void 0
        } : {
            width: s
        },
        width: x.width,
        height: x.height,
        className: bn("recharts-".concat(m, " ").concat(m), r),
        viewBox: u,
        ticks: B,
        axisType: m,
        axisId: t
    }))
}
var R_e = {
        allowDataOverflow: zs.allowDataOverflow,
        allowDecimals: zs.allowDecimals,
        allowDuplicatedCategory: zs.allowDuplicatedCategory,
        angle: zs.angle,
        axisLine: ac.axisLine,
        hide: !1,
        includeHidden: zs.includeHidden,
        interval: zs.interval,
        label: !1,
        minTickGap: zs.minTickGap,
        mirror: zs.mirror,
        orientation: zs.orientation,
        padding: zs.padding,
        reversed: zs.reversed,
        scale: zs.scale,
        tick: zs.tick,
        tickCount: zs.tickCount,
        tickLine: ac.tickLine,
        tickSize: ac.tickSize,
        type: zs.type,
        niceTicks: zs.niceTicks,
        width: zs.width,
        yAxisId: 0
    },
    I_e = e => {
        var t = va(e, R_e);
        return p.createElement(p.Fragment, null, p.createElement(M_e, {
            interval: t.interval,
            id: t.yAxisId,
            scale: t.scale,
            type: t.type,
            domain: t.domain,
            allowDataOverflow: t.allowDataOverflow,
            dataKey: t.dataKey,
            allowDuplicatedCategory: t.allowDuplicatedCategory,
            allowDecimals: t.allowDecimals,
            tickCount: t.tickCount,
            padding: t.padding,
            includeHidden: t.includeHidden,
            reversed: t.reversed,
            ticks: t.ticks,
            width: t.width,
            orientation: t.orientation,
            mirror: t.mirror,
            hide: t.hide,
            unit: t.unit,
            name: t.name,
            angle: t.angle,
            minTickGap: t.minTickGap,
            tick: t.tick,
            tickFormatter: t.tickFormatter,
            niceTicks: t.niceTicks
        }), p.createElement(L_e, t))
    },
    kz = p.memo(I_e, jz);
kz.displayName = "YAxis";
var F_e = (e, t) => t,
    EE = Ee([F_e, Yn, V8, ci, TU, Cc, mpe, ji], ype);

function $_e(e) {
    return "getBBox" in e.currentTarget && typeof e.currentTarget.getBBox == "function"
}

