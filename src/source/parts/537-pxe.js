function pxe(e) {
    var t, r, s = va(e, mxe),
        {
            active: i,
            allowEscapeViewBox: a,
            animationDuration: o,
            animationEasing: u,
            content: d,
            filterNull: h,
            isAnimationActive: m,
            offset: x,
            payloadUniqBy: g,
            position: B,
            reverseDirection: _,
            useTranslate3d: b,
            wrapperStyle: y,
            cursor: j,
            shared: k,
            trigger: D,
            defaultIndex: O,
            portal: N,
            axisId: S
        } = s,
        E = Ts(),
        M = typeof O == "number" ? String(O) : O;
    p.useEffect(() => {
        E(sme({
            shared: k,
            trigger: D,
            axisId: S,
            active: i,
            defaultIndex: M
        }))
    }, [E, k, D, S, i, M]);
    var A = Hy(),
        z = _8(),
        G = Qfe(k),
        {
            activeIndex: R,
            isActive: K
        } = (t = $t(We => vpe(We, G, D, M))) !== null && t !== void 0 ? t : {},
        P = $t(We => gpe(We, G, D, M)),
        I = $t(We => HU(We, G, D, M)),
        $ = $t(We => xpe(We, G, D, M)),
        Y = P,
        V = Hpe(),
        W = (r = i ?? K) !== null && r !== void 0 ? r : !1,
        [X, L] = Zie([Y, W]),
        H = G === "axis" ? I : void 0;
    oxe(G, D, $, H, R, W);
    var re = N ?? V;
    if (re == null || A == null || G == null) return null;
    var ue = Y ?? S5;
    W || (ue = S5), h && ue.length && (ue = jie(ue.filter(We => We.value != null && (We.hide !== !0 || s.includeHidden)), g, hxe));
    var ye = ue.length > 0,
        Me = j5(j5({}, s), {}, {
            payload: ue,
            label: H,
            active: W,
            activeIndex: R,
            coordinate: $,
            accessibilityLayer: z
        }),
        Re = p.createElement(Uoe, {
            allowEscapeViewBox: a,
            animationDuration: o,
            animationEasing: u,
            isAnimationActive: m,
            active: W,
            coordinate: $,
            hasPayload: ye,
            offset: x,
            position: B,
            reverseDirection: _,
            useTranslate3d: b,
            viewBox: A,
            wrapperStyle: y,
            lastBoundingBox: X,
            innerRef: L,
            hasPortalFromProps: !!N
        }, fxe(d, Me));
    return p.createElement(p.Fragment, null, uy.createPortal(Re, re), W && p.createElement($pe, {
        cursor: j,
        tooltipEventType: G,
        coordinate: $,
        payload: ue,
        index: R
    }))
}

function xxe(e, t, r) {
    return (t = gxe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function gxe(e) {
    var t = vxe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function vxe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
