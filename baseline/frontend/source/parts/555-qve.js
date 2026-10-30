function qve(e, t, r, s, i) {
    var a = (s || []).slice(),
        o = a.length;
    if (o === 0) return [];
    for (var {
            start: u,
            end: d
        } = t, h = 1; h <= o; h++) {
        for (var m = (o - 1) % h, x = u, g = !0, B = function() {
                var O = s[b];
                if (O == null) return 0;
                var N = b,
                    S, E = () => (S === void 0 && (S = r(O, N)), S),
                    M = O.coordinate,
                    A = b === m || Px(e, M, E, x, d);
                if (!A) return g = !1, 1;
                A && (x = M + e * (E() / 2 + i))
            }, _, b = m; b < o && (_ = B(), !(_ !== 0 && _ === 1)); b += h);
        if (g) {
            for (var y = [], j = m; j < o; j += h) {
                var k = s[j];
                k != null && y.push(k)
            }
            return y
        }
    }
    return []
}

function sI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Ai(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? sI(Object(r), !0).forEach(function(s) {
            Kve(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : sI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Kve(e, t, r) {
    return (t = Wve(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Wve(e) {
    var t = Jve(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Jve(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

