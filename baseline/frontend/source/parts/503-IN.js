function IN() {
    var e = RN().unknown(void 0),
        t = e.domain,
        r = e.range,
        s = 0,
        i = 1,
        a, o, u = !1,
        d = 0,
        h = 0,
        m = .5;
    delete e.unknown;

    function x() {
        var g = t().length,
            B = i < s,
            _ = B ? i : s,
            b = B ? s : i;
        a = (b - _) / Math.max(1, g - d + h * 2), u && (a = Math.floor(a)), _ += (b - _ - a * (g - d)) * m, o = a * (1 - d), u && (_ = Math.round(_), o = Math.round(o));
        var y = kue(g).map(function(j) {
            return _ + a * j
        });
        return r(B ? y.reverse() : y)
    }
    return e.domain = function(g) {
        return arguments.length ? (t(g), x()) : t()
    }, e.range = function(g) {
        return arguments.length ? ([s, i] = g, s = +s, i = +i, x()) : [s, i]
    }, e.rangeRound = function(g) {
        return [s, i] = g, s = +s, i = +i, u = !0, x()
    }, e.bandwidth = function() {
        return o
    }, e.step = function() {
        return a
    }, e.round = function(g) {
        return arguments.length ? (u = !!g, x()) : u
    }, e.padding = function(g) {
        return arguments.length ? (d = Math.min(1, h = +g), x()) : d
    }, e.paddingInner = function(g) {
        return arguments.length ? (d = Math.min(1, g), x()) : d
    }, e.paddingOuter = function(g) {
        return arguments.length ? (h = +g, x()) : h
    }, e.align = function(g) {
        return arguments.length ? (m = Math.max(0, Math.min(1, g)), x()) : m
    }, e.copy = function() {
        return IN(t(), [s, i]).round(u).paddingInner(d).paddingOuter(h).align(m)
    }, wl.apply(x(), arguments)
}

function tH(e) {
    var t = e.copy;
    return e.padding = e.paddingOuter, delete e.paddingInner, delete e.paddingOuter, e.copy = function() {
        return tH(t())
    }, e
}

function Nue() {
    return tH(IN.apply(null, arguments).paddingInner(1))
}

function FN(e, t, r) {
    e.prototype = t.prototype = r, r.constructor = e
}

function rH(e, t) {
    var r = Object.create(e.prototype);
    for (var s in t) r[s] = t[s];
    return r
}

function ng() {}
var Nx = .7,
    R_ = 1 / Nx,
    mf = "\\s*([+-]?\\d+)\\s*",
    Ex = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*",
    xo = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*",
    Eue = /^#([0-9a-f]{3,8})$/,
    Due = new RegExp(`^rgb\\(${mf},${mf},${mf}\\)$`),
    Oue = new RegExp(`^rgb\\(${xo},${xo},${xo}\\)$`),
    Aue = new RegExp(`^rgba\\(${mf},${mf},${mf},${Ex}\\)$`),
    Tue = new RegExp(`^rgba\\(${xo},${xo},${xo},${Ex}\\)$`),
    Pue = new RegExp(`^hsl\\(${Ex},${xo},${xo}\\)$`),
    Mue = new RegExp(`^hsla\\(${Ex},${xo},${xo},${Ex}\\)$`),
    kR = {
        aliceblue: 15792383,
        antiquewhite: 16444375,
        aqua: 65535,
        aquamarine: 8388564,
        azure: 15794175,
        beige: 16119260,
        bisque: 16770244,
        black: 0,
        blanchedalmond: 16772045,
        blue: 255,
        blueviolet: 9055202,
        brown: 10824234,
        burlywood: 14596231,
        cadetblue: 6266528,
        chartreuse: 8388352,
        chocolate: 13789470,
        coral: 16744272,
        cornflowerblue: 6591981,
        cornsilk: 16775388,
        crimson: 14423100,
        cyan: 65535,
        darkblue: 139,
        darkcyan: 35723,
        darkgoldenrod: 12092939,
        darkgray: 11119017,
        darkgreen: 25600,
        darkgrey: 11119017,
        darkkhaki: 12433259,
        darkmagenta: 9109643,
        darkolivegreen: 5597999,
        darkorange: 16747520,
        darkorchid: 10040012,
        darkred: 9109504,
        darksalmon: 15308410,
        darkseagreen: 9419919,
        darkslateblue: 4734347,
        darkslategray: 3100495,
        darkslategrey: 3100495,
        darkturquoise: 52945,
        darkviolet: 9699539,
        deeppink: 16716947,
        deepskyblue: 49151,
        dimgray: 6908265,
        dimgrey: 6908265,
        dodgerblue: 2003199,
        firebrick: 11674146,
        floralwhite: 16775920,
        forestgreen: 2263842,
        fuchsia: 16711935,
        gainsboro: 14474460,
        ghostwhite: 16316671,
        gold: 16766720,
        goldenrod: 14329120,
        gray: 8421504,
        green: 32768,
        greenyellow: 11403055,
        grey: 8421504,
        honeydew: 15794160,
        hotpink: 16738740,
        indianred: 13458524,
        indigo: 4915330,
        ivory: 16777200,
        khaki: 15787660,
        lavender: 15132410,
        lavenderblush: 16773365,
        lawngreen: 8190976,
        lemonchiffon: 16775885,
        lightblue: 11393254,
        lightcoral: 15761536,
        lightcyan: 14745599,
        lightgoldenrodyellow: 16448210,
        lightgray: 13882323,
        lightgreen: 9498256,
        lightgrey: 13882323,
        lightpink: 16758465,
        lightsalmon: 16752762,
        lightseagreen: 2142890,
        lightskyblue: 8900346,
        lightslategray: 7833753,
        lightslategrey: 7833753,
        lightsteelblue: 11584734,
        lightyellow: 16777184,
        lime: 65280,
        limegreen: 3329330,
        linen: 16445670,
        magenta: 16711935,
        maroon: 8388608,
        mediumaquamarine: 6737322,
        mediumblue: 205,
        mediumorchid: 12211667,
        mediumpurple: 9662683,
        mediumseagreen: 3978097,
        mediumslateblue: 8087790,
        mediumspringgreen: 64154,
        mediumturquoise: 4772300,
        mediumvioletred: 13047173,
        midnightblue: 1644912,
        mintcream: 16121850,
        mistyrose: 16770273,
        moccasin: 16770229,
        navajowhite: 16768685,
        navy: 128,
        oldlace: 16643558,
        olive: 8421376,
        olivedrab: 7048739,
        orange: 16753920,
        orangered: 16729344,
        orchid: 14315734,
        palegoldenrod: 15657130,
        palegreen: 10025880,
        paleturquoise: 11529966,
        palevioletred: 14381203,
        papayawhip: 16773077,
        peachpuff: 16767673,
        peru: 13468991,
        pink: 16761035,
        plum: 14524637,
        powderblue: 11591910,
        purple: 8388736,
        rebeccapurple: 6697881,
        red: 16711680,
        rosybrown: 12357519,
        royalblue: 4286945,
        saddlebrown: 9127187,
        salmon: 16416882,
        sandybrown: 16032864,
        seagreen: 3050327,
        seashell: 16774638,
        sienna: 10506797,
        silver: 12632256,
        skyblue: 8900331,
        slateblue: 6970061,
        slategray: 7372944,
        slategrey: 7372944,
        snow: 16775930,
        springgreen: 65407,
        steelblue: 4620980,
        tan: 13808780,
        teal: 32896,
        thistle: 14204888,
        tomato: 16737095,
        turquoise: 4251856,
        violet: 15631086,
        wheat: 16113331,
        white: 16777215,
        whitesmoke: 16119285,
        yellow: 16776960,
        yellowgreen: 10145074
    };
FN(ng, Dx, {
    copy(e) {
        return Object.assign(new this.constructor, this, e)
    },
    displayable() {
        return this.rgb().displayable()
    },
    hex: NR,
    formatHex: NR,
    formatHex8: Lue,
    formatHsl: Rue,
    formatRgb: ER,
    toString: ER
});

function NR() {
    return this.rgb().formatHex()
}

function Lue() {
    return this.rgb().formatHex8()
}

function Rue() {
    return nH(this).formatHsl()
}

function ER() {
    return this.rgb().formatRgb()
}

function Dx(e) {
    var t, r;
    return e = (e + "").trim().toLowerCase(), (t = Eue.exec(e)) ? (r = t[1].length, t = parseInt(t[1], 16), r === 6 ? DR(t) : r === 3 ? new xa(t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, (t & 15) << 4 | t & 15, 1) : r === 8 ? uB(t >> 24 & 255, t >> 16 & 255, t >> 8 & 255, (t & 255) / 255) : r === 4 ? uB(t >> 12 & 15 | t >> 8 & 240, t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, ((t & 15) << 4 | t & 15) / 255) : null) : (t = Due.exec(e)) ? new xa(t[1], t[2], t[3], 1) : (t = Oue.exec(e)) ? new xa(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, 1) : (t = Aue.exec(e)) ? uB(t[1], t[2], t[3], t[4]) : (t = Tue.exec(e)) ? uB(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, t[4]) : (t = Pue.exec(e)) ? TR(t[1], t[2] / 100, t[3] / 100, 1) : (t = Mue.exec(e)) ? TR(t[1], t[2] / 100, t[3] / 100, t[4]) : kR.hasOwnProperty(e) ? DR(kR[e]) : e === "transparent" ? new xa(NaN, NaN, NaN, 0) : null
}

function DR(e) {
    return new xa(e >> 16 & 255, e >> 8 & 255, e & 255, 1)
}

function uB(e, t, r, s) {
    return s <= 0 && (e = t = r = NaN), new xa(e, t, r, s)
}

function Iue(e) {
    return e instanceof ng || (e = Dx(e)), e ? (e = e.rgb(), new xa(e.r, e.g, e.b, e.opacity)) : new xa
}

function JS(e, t, r, s) {
    return arguments.length === 1 ? Iue(e) : new xa(e, t, r, s ?? 1)
}

function xa(e, t, r, s) {
    this.r = +e, this.g = +t, this.b = +r, this.opacity = +s
}
FN(xa, JS, rH(ng, {
    brighter(e) {
        return e = e == null ? R_ : Math.pow(R_, e), new xa(this.r * e, this.g * e, this.b * e, this.opacity)
    },
    darker(e) {
        return e = e == null ? Nx : Math.pow(Nx, e), new xa(this.r * e, this.g * e, this.b * e, this.opacity)
    },
    rgb() {
        return this
    },
    clamp() {
        return new xa(kd(this.r), kd(this.g), kd(this.b), I_(this.opacity))
    },
    displayable() {
        return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1
    },
    hex: OR,
    formatHex: OR,
    formatHex8: Fue,
    formatRgb: AR,
    toString: AR
}));

function OR() {
    return `#${gd(this.r)}${gd(this.g)}${gd(this.b)}`
}

function Fue() {
    return `#${gd(this.r)}${gd(this.g)}${gd(this.b)}${gd((isNaN(this.opacity)?1:this.opacity)*255)}`
}

function AR() {
    const e = I_(this.opacity);
    return `${e===1?"rgb(":"rgba("}${kd(this.r)}, ${kd(this.g)}, ${kd(this.b)}${e===1?")":`, ${e})`}`
}

function I_(e) {
    return isNaN(e) ? 1 : Math.max(0, Math.min(1, e))
}

function kd(e) {
    return Math.max(0, Math.min(255, Math.round(e) || 0))
}

function gd(e) {
    return e = kd(e), (e < 16 ? "0" : "") + e.toString(16)
}

function TR(e, t, r, s) {
    return s <= 0 ? e = t = r = NaN : r <= 0 || r >= 1 ? e = t = NaN : t <= 0 && (e = NaN), new Fl(e, t, r, s)
}

