class Bxe {
    constructor(t) {
        xxe(this, "cache", new Map), this.maxSize = t
    }
    get(t) {
        var r = this.cache.get(t);
        return r !== void 0 && (this.cache.delete(t), this.cache.set(t, r)), r
    }
    set(t, r) {
        if (this.cache.has(t)) this.cache.delete(t);
        else if (this.cache.size >= this.maxSize) {
            var s = this.cache.keys().next().value;
            s != null && this.cache.delete(s)
        }
        this.cache.set(t, r)
    }
    clear() {
        this.cache.clear()
    }
    size() {
        return this.cache.size
    }
}

function k5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function _xe(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? k5(Object(r), !0).forEach(function(s) {
            yxe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : k5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function yxe(e, t, r) {
    return (t = bxe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function bxe(e) {
    var t = Cxe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Cxe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var wxe = {
        cacheSize: 2e3,
        enableCache: !0
    },
    KU = _xe({}, wxe),
    N5 = new Bxe(KU.cacheSize),
    jxe = {
        position: "absolute",
        top: "-20000px",
        left: 0,
        padding: 0,
        margin: 0,
        border: "none",
        whiteSpace: "pre"
    },
    E5 = "recharts_measurement_span";

function Sxe(e, t) {
    var r = t.fontSize || "",
        s = t.fontFamily || "",
        i = t.fontWeight || "",
        a = t.fontStyle || "",
        o = t.letterSpacing || "",
        u = t.textTransform || "";
    return "".concat(e, "|").concat(r, "|").concat(s, "|").concat(i, "|").concat(a, "|").concat(o, "|").concat(u)
}
var D5 = (e, t) => {
        try {
            var r = document.getElementById(E5);
            r || (r = document.createElement("span"), r.setAttribute("id", E5), r.setAttribute("aria-hidden", "true"), document.body.appendChild(r)), Object.assign(r.style, jxe, t), r.textContent = "".concat(e);
            var s = r.getBoundingClientRect();
            return {
                width: s.width,
                height: s.height
            }
        } catch {
            return {
                width: 0,
                height: 0
            }
        }
    },
    ax = function(t) {
        var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        if (t == null || eg.isSsr) return {
            width: 0,
            height: 0
        };
        if (!KU.enableCache) return D5(t, r);
        var s = Sxe(t, r),
            i = N5.get(s);
        if (i) return i;
        var a = D5(t, r);
        return N5.set(s, a), a
    },
    WU;

function kxe(e, t, r) {
    return (t = Nxe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Nxe(e) {
    var t = Exe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Exe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var O5 = /(-?\d+(?:\.\d+)?[a-zA-Z%]*)([*/])(-?\d+(?:\.\d+)?[a-zA-Z%]*)/,
    A5 = /(-?\d+(?:\.\d+)?[a-zA-Z%]*)([+-])(-?\d+(?:\.\d+)?[a-zA-Z%]*)/,
    Dxe = /^(px|cm|vh|vw|em|rem|%|mm|in|pt|pc|ex|ch|vmin|vmax|Q)$/,
    Oxe = /(-?\d+(?:\.\d+)?)([a-zA-Z%]+)?/,
    Axe = {
        cm: 96 / 2.54,
        mm: 96 / 25.4,
        pt: 96 / 72,
        pc: 96 / 6,
        in: 96,
        Q: 96 / (2.54 * 40),
        px: 1
    },
    Txe = ["cm", "mm", "pt", "pc", "in", "Q", "px"];

function Pxe(e) {
    return Txe.includes(e)
}
var lf = "NaN";

function Mxe(e, t) {
    return e * Axe[t]
}
