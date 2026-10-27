function nb() {
    var e = 0,
        t = 1,
        r, s, i, a, o = Wi,
        u = !1,
        d;

    function h(x) {
        return x == null || isNaN(x = +x) ? d : o(i === 0 ? .5 : (x = (a(x) - r) * i, u ? Math.max(0, Math.min(1, x)) : x))
    }
    h.domain = function(x) {
        return arguments.length ? ([e, t] = x, r = a(e = +e), s = a(t = +t), i = r === s ? 0 : 1 / (s - r), h) : [e, t]
    }, h.clamp = function(x) {
        return arguments.length ? (u = !!x, h) : u
    }, h.interpolator = function(x) {
        return arguments.length ? (o = x, h) : o
    };

    function m(x) {
        return function(g) {
            var B, _;
            return arguments.length ? ([B, _] = g, o = x(B, _), h) : [o(0), o(1)]
        }
    }
    return h.range = m(Uf), h.rangeRound = m(HN), h.unknown = function(x) {
            return arguments.length ? (d = x, h) : d
        },
        function(x) {
            return a = x, r = x(e), s = x(t), i = r === s ? 0 : 1 / (s - r), h
        }
}

function Au(e, t) {
    return t.domain(e.domain()).interpolator(e.interpolator()).clamp(e.clamp()).unknown(e.unknown())
}

function wH() {
    var e = Ou(nb()(Wi));
    return e.copy = function() {
        return Au(e, wH())
    }, _c.apply(e, arguments)
}

function jH() {
    var e = qN(nb()).domain([1, 10]);
    return e.copy = function() {
        return Au(e, jH()).base(e.base())
    }, _c.apply(e, arguments)
}

function SH() {
    var e = KN(nb());
    return e.copy = function() {
        return Au(e, SH()).constant(e.constant())
    }, _c.apply(e, arguments)
}

function nE() {
    var e = WN(nb());
    return e.copy = function() {
        return Au(e, nE()).exponent(e.exponent())
    }, _c.apply(e, arguments)
}

function $he() {
    return nE.apply(null, arguments).exponent(.5)
}

