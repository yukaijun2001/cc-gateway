function RH(e, t) {
    return r => {
        switch (e) {
            case "xAxis":
                return "xAxisId" in r && r.xAxisId === t;
            case "yAxis":
                return "yAxisId" in r && r.yAxisId === t;
            case "zAxis":
                return "zAxisId" in r && r.zAxisId === t;
            case "angleAxis":
                return "angleAxisId" in r && r.angleAxisId === t;
            case "radiusAxis":
                return "radiusAxisId" in r && r.radiusAxisId === t;
            default:
                return !1
        }
    }
}
var IH = e => e.graphicalItems.cartesianItems,
    Qhe = Ee([oi, Yy], RH),
    FH = (e, t, r) => e.filter(r).filter(s => (t == null ? void 0 : t.includeHidden) === !0 ? !0 : !s.hide),
    zf = Ee([IH, Qi, Qhe], FH, {
        memoizeOptions: {
            resultEqualityCheck: Qy
        }
    }),
    $H = Ee([zf], e => e.filter(t => t.type === "area" || t.type === "bar").filter(PN)),
    HH = e => e.filter(t => !("stackId" in t) || t.stackId === void 0),
    Zhe = Ee([zf], HH),
    UH = e => e.map(t => t.data).filter(Boolean).flat(1),
    efe = Ee([zf], e => e.some(t => !t.data)),
    zH = Ee([zf], UH, {
        memoizeOptions: {
            resultEqualityCheck: Qy
        }
    }),
    GH = (e, t) => {
        var {
            chartData: r = [],
            dataStartIndex: s,
            dataEndIndex: i
        } = t;
        return e.length > 0 ? e : r.slice(s, i + 1)
    },
    lE = Ee([zH, tg], GH),
    tfe = (e, t, r) => (t == null ? void 0 : t.dataKey) != null ? e.map(s => ({
        value: ni(s, t.dataKey)
    })) : r.length > 0 ? r.map(s => s.dataKey).flatMap(s => e.map(i => ({
        value: ni(i, s)
    }))) : e.map(s => ({
        value: s
    })),
    qH = (e, t, r, s, i, a) => {
        var {
            chartData: o = [],
            dataStartIndex: u,
            dataEndIndex: d
        } = s, h = tfe(e, t, r);
        if (i && (t == null ? void 0 : t.dataKey) != null && a.length > 0) {
            var m = o.slice(u, d + 1),
                x = m.map(g => ({
                    value: ni(g, t.dataKey)
                })).filter(g => g.value != null);
            return [...x, ...h]
        }
        return h
    },
    lg = Ee([lE, Qi, zf, tg, efe, zH], qH);

function pf(e) {
    if (_o(e) || e instanceof Date) {
        var t = Number(e);
        if (Jr(t)) return t
    }
}

function o5(e) {
    if (Array.isArray(e)) {
        var t = [pf(e[0]), pf(e[1])];
        return po(t) ? t : void 0
    }
    var r = pf(e);
    if (r != null) return [r, r]
}

function Co(e) {
    return e.map(pf).filter(pa)
}

function rfe(e, t) {
    var r = pf(e),
        s = pf(t);
    return r == null && s == null ? 0 : r == null ? -1 : s == null ? 1 : r - s
}
var nfe = Ee([lg], e => e == null ? void 0 : e.map(t => t.value).sort(rfe));

function KH(e, t) {
    switch (e) {
        case "xAxis":
            return t.direction === "x";
        case "yAxis":
            return t.direction === "y";
        default:
            return !1
    }
}

