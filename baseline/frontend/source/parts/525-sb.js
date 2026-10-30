function sb() {
    var e = 0,
        t = .5,
        r = 1,
        s = 1,
        i, a, o, u, d, h = Wi,
        m, x = !1,
        g;

    function B(b) {
        return isNaN(b = +b) ? g : (b = .5 + ((b = +m(b)) - a) * (s * b < s * a ? u : d), h(x ? Math.max(0, Math.min(1, b)) : b))
    }
    B.domain = function(b) {
        return arguments.length ? ([e, t, r] = b, i = m(e = +e), a = m(t = +t), o = m(r = +r), u = i === a ? 0 : .5 / (a - i), d = a === o ? 0 : .5 / (o - a), s = a < i ? -1 : 1, B) : [e, t, r]
    }, B.clamp = function(b) {
        return arguments.length ? (x = !!b, B) : x
    }, B.interpolator = function(b) {
        return arguments.length ? (h = b, B) : h
    };

    function _(b) {
        return function(y) {
            var j, k, D;
            return arguments.length ? ([j, k, D] = y, h = Que(b, [j, k, D]), B) : [h(0), h(.5), h(1)]
        }
    }
    return B.range = _(Uf), B.rangeRound = _(HN), B.unknown = function(b) {
            return arguments.length ? (g = b, B) : g
        },
        function(b) {
            return m = b, i = b(e), a = b(t), o = b(r), u = i === a ? 0 : .5 / (a - i), d = a === o ? 0 : .5 / (o - a), s = a < i ? -1 : 1, B
        }
}

function NH() {
    var e = Ou(sb()(Wi));
    return e.copy = function() {
        return Au(e, NH())
    }, _c.apply(e, arguments)
}

function EH() {
    var e = qN(sb()).domain([.1, 1, 10]);
    return e.copy = function() {
        return Au(e, EH()).base(e.base())
    }, _c.apply(e, arguments)
}

function DH() {
    var e = KN(sb());
    return e.copy = function() {
        return Au(e, DH()).constant(e.constant())
    }, _c.apply(e, arguments)
}

function sE() {
    var e = WN(sb());
    return e.copy = function() {
        return Au(e, sE()).exponent(e.exponent())
    }, _c.apply(e, arguments)
}

function Hhe() {
    return sE.apply(null, arguments).exponent(.5)
}
const OH = Object.freeze(Object.defineProperty({
    __proto__: null,
    scaleBand: IN,
    scaleDiverging: NH,
    scaleDivergingLog: EH,
    scaleDivergingPow: sE,
    scaleDivergingSqrt: Hhe,
    scaleDivergingSymlog: DH,
    scaleIdentity: oH,
    scaleImplicit: WS,
    scaleLinear: lH,
    scaleLog: uH,
    scaleOrdinal: RN,
    scalePoint: Nue,
    scalePow: JN,
    scaleQuantile: fH,
    scaleQuantize: mH,
    scaleRadial: hH,
    scaleSequential: wH,
    scaleSequentialLog: jH,
    scaleSequentialPow: nE,
    scaleSequentialQuantile: kH,
    scaleSequentialSqrt: $he,
    scaleSequentialSymlog: SH,
    scaleSqrt: yde,
    scaleSymlog: dH,
    scaleThreshold: pH,
    scaleTime: Ihe,
    scaleUtc: Fhe,
    tickFormat: aH
}, Symbol.toStringTag, {
    value: "Module"
}));

function Uhe(e) {
    var t = OH;
    if (e in t && typeof t[e] == "function") return t[e]();
    var r = "scale".concat(Jx(e));
    if (r in t && typeof t[r] == "function") return t[r]()
}

function a5(e, t, r) {
    if (typeof e == "function") return e.copy().domain(t).range(r);
    if (e != null) {
        var s = Uhe(e);
        if (s != null) return s.domain(t).range(r), s
    }
}

function iE(e, t, r, s) {
    if (!(r == null || s == null)) return typeof e.scale == "function" ? a5(e.scale, r, s) : a5(t, r, s)
}

function zhe(e) {
    return "scale".concat(Jx(e))
}

function Ghe(e) {
    return zhe(e) in OH
}
var AH = (e, t, r) => {
    if (e != null) {
        var {
            scale: s,
            type: i
        } = e;
        if (s === "auto") return i === "category" && r && (r.indexOf("LineChart") >= 0 || r.indexOf("AreaChart") >= 0 || r.indexOf("ComposedChart") >= 0 && !t) ? "point" : i === "category" ? "band" : "linear";
        if (typeof s == "string") return Ghe(s) ? s : "point"
    }
};

function qhe(e, t) {
    for (var r = 0, s = e.length, i = e[0] < e[e.length - 1]; r < s;) {
        var a = Math.floor((r + s) / 2);
        (i ? e[a] < t : e[a] > t) ? r = a + 1: s = a
    }
    return r
}

