function w_e(e) {
    var t = Ts(),
        r = p.useRef(null),
        s = u8(),
        {
            type: i
        } = e,
        a = nk(e, g_e),
        o = Jy(s, "xAxis", i),
        u = p.useMemo(() => {
            if (o != null) return hI(hI({}, a), {}, {
                type: o
            })
        }, [a, o]);
    return p.useLayoutEffect(() => {
        u != null && (r.current === null ? t(gve(u)) : r.current !== u && t(vve({
            prev: r.current,
            next: u
        })), r.current = u)
    }, [u, t]), p.useLayoutEffect(() => () => {
        r.current && (t(Bve(r.current)), r.current = null)
    }, [t]), null
}
var j_e = e => {
        var {
            xAxisId: t,
            className: r
        } = e, s = $t(n8), i = Ba(), a = "xAxis", o = $t(j => mU(j, a, t, i)), u = $t(j => Lfe(j, t)), d = $t(j => Ufe(j, t)), h = $t(j => PH(j, t));
        if (u == null || d == null || h == null) return null;
        var {
            dangerouslySetInnerHTML: m,
            ticks: x,
            scale: g
        } = e, B = nk(e, v_e), {
            id: _,
            scale: b
        } = h, y = nk(h, B_e);
        return p.createElement(kE, rk({}, B, y, {
            x: d.x,
            y: d.y,
            width: u.width,
            height: u.height,
            className: bn("recharts-".concat(a, " ").concat(a), r),
            viewBox: s,
            ticks: o,
            axisType: a,
            axisId: t
        }))
    },
    S_e = {
        allowDataOverflow: Us.allowDataOverflow,
        allowDecimals: Us.allowDecimals,
        allowDuplicatedCategory: Us.allowDuplicatedCategory,
        angle: Us.angle,
        axisLine: ac.axisLine,
        height: Us.height,
        hide: !1,
        includeHidden: Us.includeHidden,
        interval: Us.interval,
        label: !1,
        minTickGap: Us.minTickGap,
        mirror: Us.mirror,
        orientation: Us.orientation,
        padding: Us.padding,
        reversed: Us.reversed,
        scale: Us.scale,
        tick: Us.tick,
        tickCount: Us.tickCount,
        tickLine: ac.tickLine,
        tickSize: ac.tickSize,
        type: Us.type,
        niceTicks: Us.niceTicks,
        xAxisId: 0
    },
    k_e = e => {
        var t = va(e, S_e);
        return p.createElement(p.Fragment, null, p.createElement(w_e, {
            allowDataOverflow: t.allowDataOverflow,
            allowDecimals: t.allowDecimals,
            allowDuplicatedCategory: t.allowDuplicatedCategory,
            angle: t.angle,
            dataKey: t.dataKey,
            domain: t.domain,
            height: t.height,
            hide: t.hide,
            id: t.xAxisId,
            includeHidden: t.includeHidden,
            interval: t.interval,
            minTickGap: t.minTickGap,
            mirror: t.mirror,
            name: t.name,
            orientation: t.orientation,
            padding: t.padding,
            reversed: t.reversed,
            scale: t.scale,
            tick: t.tick,
            tickCount: t.tickCount,
            tickFormatter: t.tickFormatter,
            ticks: t.ticks,
            type: t.type,
            unit: t.unit,
            niceTicks: t.niceTicks
        }), p.createElement(j_e, t))
    },
    Sz = p.memo(k_e, jz);
Sz.displayName = "XAxis";
var N_e = ["type"],
    E_e = ["dangerouslySetInnerHTML", "ticks", "scale"],
    D_e = ["id", "scale"];

function sk() {
    return sk = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, sk.apply(null, arguments)
}

function fI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function mI(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? fI(Object(r), !0).forEach(function(s) {
            O_e(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : fI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function O_e(e, t, r) {
    return (t = A_e(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function A_e(e) {
    var t = T_e(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function T_e(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function ik(e, t) {
    if (e == null) return {};
    var r, s, i = P_e(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function P_e(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

