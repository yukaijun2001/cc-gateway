function pz(e) {
    var t = o8(),
        r = c8(),
        s = l8(),
        i = Ti(Ti({}, va(e, OBe)), {}, {
            x: Mt(e.x) ? e.x : s.left,
            y: Mt(e.y) ? e.y : s.top,
            width: Mt(e.width) ? e.width : s.width,
            height: Mt(e.height) ? e.height : s.height
        }),
        {
            xAxisId: a,
            yAxisId: o,
            x: u,
            y: d,
            width: h,
            height: m,
            syncWithTicks: x,
            horizontalValues: g,
            verticalValues: B
        } = i,
        _ = Ba(),
        b = $t(A => c5(A, "xAxis", a, _)),
        y = $t(A => c5(A, "yAxis", o, _));
    if (!yo(h) || !yo(m) || !Mt(u) || !Mt(d)) return null;
    var j = i.verticalCoordinatesGenerator || EBe,
        k = i.horizontalCoordinatesGenerator || DBe,
        {
            horizontalPoints: D,
            verticalPoints: O
        } = i;
    if ((!D || !D.length) && typeof k == "function") {
        var N = g && g.length,
            S = k({
                yAxis: y ? Ti(Ti({}, y), {}, {
                    ticks: N ? g : y.ticks
                }) : void 0,
                width: t ?? h,
                height: r ?? m,
                offset: s
            }, N ? !0 : x);
        j_(Array.isArray(S), "horizontalCoordinatesGenerator should return Array but instead it returned [".concat(typeof S, "]")), Array.isArray(S) && (D = S)
    }
    if ((!O || !O.length) && typeof j == "function") {
        var E = B && B.length,
            M = j({
                xAxis: b ? Ti(Ti({}, b), {}, {
                    ticks: E ? B : b.ticks
                }) : void 0,
                width: t ?? h,
                height: r ?? m,
                offset: s
            }, E ? !0 : x);
        j_(Array.isArray(M), "verticalCoordinatesGenerator should return Array but instead it returned [".concat(typeof M, "]")), Array.isArray(M) && (O = M)
    }
    return p.createElement(wc, {
        zIndex: i.zIndex
    }, p.createElement("g", {
        className: "recharts-cartesian-grid"
    }, p.createElement(wBe, {
        fill: i.fill,
        fillOpacity: i.fillOpacity,
        x: i.x,
        y: i.y,
        width: i.width,
        height: i.height,
        ry: i.ry
    }), p.createElement(kBe, Bd({}, i, {
        horizontalPoints: D
    })), p.createElement(NBe, Bd({}, i, {
        verticalPoints: O
    })), p.createElement(jBe, Bd({}, i, {
        offset: s,
        horizontalPoints: D,
        xAxis: b,
        yAxis: y
    })), p.createElement(SBe, Bd({}, i, {
        offset: s,
        verticalPoints: O,
        xAxis: b,
        yAxis: y
    }))))
}
pz.displayName = "CartesianGrid";
var ABe = {},
    xz = Pi({
        name: "errorBars",
        initialState: ABe,
        reducers: {
            addErrorBar: (e, t) => {
                var {
                    itemId: r,
                    errorBar: s
                } = t.payload;
                e[r] || (e[r] = []), e[r].push(s)
            },
            replaceErrorBar: (e, t) => {
                var {
                    itemId: r,
                    prev: s,
                    next: i
                } = t.payload;
                e[r] && (e[r] = e[r].map(a => a.dataKey === s.dataKey && a.direction === s.direction ? i : a))
            },
            removeErrorBar: (e, t) => {
                var {
                    itemId: r,
                    errorBar: s
                } = t.payload;
                e[r] && (e[r] = e[r].filter(i => i.dataKey !== s.dataKey || i.direction !== s.direction))
            }
        }
    }),
    {
        addErrorBar: dCe,
        replaceErrorBar: hCe,
        removeErrorBar: fCe
    } = xz.actions,
    TBe = xz.reducer,
    PBe = ["children"];

function MBe(e, t) {
    if (e == null) return {};
    var r, s, i = LBe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function LBe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var RBe = {
        data: [],
        xAxisId: "xAxis-0",
        yAxisId: "yAxis-0",
        dataPointFormatter: () => ({
            x: 0,
            y: 0,
            value: 0
        }),
        errorBarOffset: 0
    },
    IBe = p.createContext(RBe);

function FBe(e) {
    var {
        children: t
    } = e, r = MBe(e, PBe);
    return p.createElement(IBe.Provider, {
        value: r
    }, t)
}

