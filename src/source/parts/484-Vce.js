function Vce() {
    return fR || (fR = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = y$(),
            r = Jce();

        function s(i, a, o) {
            o && typeof o != "number" && t.isIterateeCall(i, a, o) && (a = o = void 0), i = r.toFinite(i), a === void 0 ? (a = i, i = 0) : a = r.toFinite(a), o = o === void 0 ? i < a ? 1 : -1 : r.toFinite(o);
            const u = Math.max(Math.ceil((a - i) / (o || 1)), 0),
                d = new Array(u);
            for (let h = 0; h < u; h++) d[h] = i, i += o;
            return d
        }
        e.range = s
    })(_w)), _w
}
var Cw, mR;

function Yce() {
    return mR || (mR = 1, Cw = Vce().range), Cw
}
var Xce = Yce();
const D8 = Nu(Xce);
var wo = e => e.chartData,
    O8 = Ee([wo], e => {
        var t = e.chartData != null ? e.chartData.length - 1 : 0;
        return {
            chartData: e.chartData,
            computedData: e.computedData,
            dataEndIndex: t,
            dataStartIndex: 0
        }
    }),
    tg = (e, t, r, s) => s ? O8(e) : wo(e),
    Qce = Ee([tg], e => {
        var {
            chartData: t,
            dataStartIndex: r,
            dataEndIndex: s
        } = e;
        return t != null ? t.slice(r, s + 1) : []
    });
Ee([O8], e => {
    var {
        chartData: t,
        dataStartIndex: r,
        dataEndIndex: s
    } = e;
    return t != null ? t.slice(r, s + 1) : []
});
var Zce = Ee([wo], e => {
    var {
        chartData: t,
        dataStartIndex: r,
        dataEndIndex: s
    } = e;
    return t != null ? t.slice(r, s + 1) : []
});

function po(e) {
    if (Array.isArray(e) && e.length === 2) {
        var [t, r] = e;
        if (Jr(t) && Jr(r)) return !0
    }
    return !1
}

function pR(e, t, r) {
    return r ? e : [Math.min(e[0], t[0]), Math.max(e[1], t[1])]
}

function A8(e, t) {
    if (t && typeof e != "function" && Array.isArray(e) && e.length === 2) {
        var [r, s] = e, i, a;
        if (Jr(r)) i = r;
        else if (typeof r == "function") return;
        if (Jr(s)) a = s;
        else if (typeof s == "function") return;
        var o = [i, a];
        if (po(o)) return o
    }
}

