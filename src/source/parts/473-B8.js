function B8() {
    var [e, t] = p.useState(() => eg.isSsr || !window.matchMedia ? !1 : window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return p.useEffect(() => {
        if (window.matchMedia) {
            var r = window.matchMedia("(prefers-reduced-motion: reduce)"),
                s = () => {
                    t(r.matches)
                };
            return r.addEventListener("change", s), () => {
                r.removeEventListener("change", s)
            }
        }
    }, []), e
}

function NL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Uh(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? NL(Object(r), !0).forEach(function(s) {
            Roe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : NL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Roe(e, t, r) {
    return (t = Ioe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Ioe(e) {
    var t = Foe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Foe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function $oe(e) {
    if (!(e.prefersReducedMotion && e.isAnimationActive === "auto") && e.isAnimationActive && e.active) return "transform ".concat(e.animationDuration, "ms ").concat(e.animationEasing)
}

