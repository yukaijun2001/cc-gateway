function Zy() {
    var e = LR,
        t = LR,
        r = Uf,
        s, i, a, o = Wi,
        u, d, h;

    function m() {
        var g = Math.min(e.length, t.length);
        return o !== Wi && (o = ede(e[0], e[g - 1])), u = g > 2 ? rde : tde, d = h = null, x
    }

    function x(g) {
        return g == null || isNaN(g = +g) ? a : (d || (d = u(e.map(s), t, r)))(s(o(g)))
    }
    return x.invert = function(g) {
            return o(i((h || (h = u(t, e.map(s), F_)))(g)))
        }, x.domain = function(g) {
            return arguments.length ? (e = Array.from(g, $_), m()) : e.slice()
        }, x.range = function(g) {
            return arguments.length ? (t = Array.from(g), m()) : t.slice()
        }, x.rangeRound = function(g) {
            return t = Array.from(g), r = HN, m()
        }, x.clamp = function(g) {
            return arguments.length ? (o = g ? !0 : Wi, m()) : o !== Wi
        }, x.interpolate = function(g) {
            return arguments.length ? (r = g, m()) : r
        }, x.unknown = function(g) {
            return arguments.length ? (a = g, x) : a
        },
        function(g, B) {
            return s = g, i = B, m()
        }
}

function UN() {
    return Zy()(Wi, Wi)
}

function nde(e) {
    return Math.abs(e = Math.round(e)) >= 1e21 ? e.toLocaleString("en").replace(/,/g, "") : e.toString(10)
}

function H_(e, t) {
    if (!isFinite(e) || e === 0) return null;
    var r = (e = t ? e.toExponential(t - 1) : e.toExponential()).indexOf("e"),
        s = e.slice(0, r);
    return [s.length > 1 ? s[0] + s.slice(2) : s, +e.slice(r + 1)]
}

function wf(e) {
    return e = H_(Math.abs(e)), e ? e[1] : NaN
}

function sde(e, t) {
    return function(r, s) {
        for (var i = r.length, a = [], o = 0, u = e[0], d = 0; i > 0 && u > 0 && (d + u + 1 > s && (u = Math.max(1, s - d)), a.push(r.substring(i -= u, i + u)), !((d += u + 1) > s));) u = e[o = (o + 1) % e.length];
        return a.reverse().join(t)
    }
}

function ide(e) {
    return function(t) {
        return t.replace(/[0-9]/g, function(r) {
            return e[+r]
        })
    }
}
var ade = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i;

