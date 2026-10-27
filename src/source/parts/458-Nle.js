function Nle() {
    return hL || (hL = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = kle();

        function r(s, i = 0, a = {}) {
            const {
                leading: o = !0,
                trailing: u = !0
            } = a;
            return t.debounce(s, i, {
                leading: o,
                maxWait: i,
                trailing: u
            })
        }
        e.throttle = r
    })(cw)), cw
}
var hw, fL;

function Ele() {
    return fL || (fL = 1, hw = Nle().throttle), hw
}
var Dle = Ele();
const Ole = Nu(Dle);
var j_ = function(t, r) {
        for (var s = arguments.length, i = new Array(s > 2 ? s - 2 : 0), a = 2; a < s; a++) i[a - 2] = arguments[a];
        if (typeof console < "u" && console.warn && (r === void 0 && console.warn("LogUtils requires an error message argument"), !t))
            if (r === void 0) console.warn("Minified exception occurred; use the non-minified dev environment for the full error message and additional helpful warnings.");
            else {
                var o = 0;
                console.warn(r.replace(/%s/g, () => i[o++]))
            }
    },
    oo = {
        width: "100%",
        height: "100%",
        debounce: 0,
        minWidth: 0,
        initialDimension: {
            width: -1,
            height: -1
        }
    },
    s8 = (e, t, r) => {
        var {
            width: s = oo.width,
            height: i = oo.height,
            aspect: a,
            maxHeight: o
        } = r, u = Pd(s) ? e : Number(s), d = Pd(i) ? t : Number(i);
        return a && a > 0 && (u ? d = u / a : d && (u = d * a), o && d != null && d > o && (d = o)), {
            calculatedWidth: u,
            calculatedHeight: d
        }
    },
    Ale = {
        width: 0,
        height: 0,
        overflow: "visible"
    },
    Tle = {
        width: 0,
        overflowX: "visible"
    },
    Ple = {
        height: 0,
        overflowY: "visible"
    },
    Mle = {},
    Lle = e => {
        var {
            width: t,
            height: r
        } = e, s = Pd(t), i = Pd(r);
        return s && i ? Ale : s ? Tle : i ? Ple : Mle
    };

function Rle(e) {
    var {
        width: t,
        height: r,
        aspect: s
    } = e, i = t, a = r;
    return i === void 0 && a === void 0 ? (i = oo.width, a = oo.height) : i === void 0 ? i = s && s > 0 ? void 0 : oo.width : a === void 0 && (a = s && s > 0 ? void 0 : oo.height), {
        width: i,
        height: a
    }
}

function AS() {
    return AS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, AS.apply(null, arguments)
}

function mL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function pL(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? mL(Object(r), !0).forEach(function(s) {
            Ile(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : mL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Ile(e, t, r) {
    return (t = Fle(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Fle(e) {
    var t = $le(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function $le(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var i8 = p.createContext(oo.initialDimension);

function Hle(e) {
    return yo(e.width) && yo(e.height)
}

