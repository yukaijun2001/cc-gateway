function nH(e) {
    if (e instanceof Fl) return new Fl(e.h, e.s, e.l, e.opacity);
    if (e instanceof ng || (e = Dx(e)), !e) return new Fl;
    if (e instanceof Fl) return e;
    e = e.rgb();
    var t = e.r / 255,
        r = e.g / 255,
        s = e.b / 255,
        i = Math.min(t, r, s),
        a = Math.max(t, r, s),
        o = NaN,
        u = a - i,
        d = (a + i) / 2;
    return u ? (t === a ? o = (r - s) / u + (r < s) * 6 : r === a ? o = (s - t) / u + 2 : o = (t - r) / u + 4, u /= d < .5 ? a + i : 2 - a - i, o *= 60) : u = d > 0 && d < 1 ? 0 : o, new Fl(o, u, d, e.opacity)
}

function $ue(e, t, r, s) {
    return arguments.length === 1 ? nH(e) : new Fl(e, t, r, s ?? 1)
}

function Fl(e, t, r, s) {
    this.h = +e, this.s = +t, this.l = +r, this.opacity = +s
}
FN(Fl, $ue, rH(ng, {
    brighter(e) {
        return e = e == null ? R_ : Math.pow(R_, e), new Fl(this.h, this.s, this.l * e, this.opacity)
    },
    darker(e) {
        return e = e == null ? Nx : Math.pow(Nx, e), new Fl(this.h, this.s, this.l * e, this.opacity)
    },
    rgb() {
        var e = this.h % 360 + (this.h < 0) * 360,
            t = isNaN(e) || isNaN(this.s) ? 0 : this.s,
            r = this.l,
            s = r + (r < .5 ? r : 1 - r) * t,
            i = 2 * r - s;
        return new xa(jw(e >= 240 ? e - 240 : e + 120, i, s), jw(e, i, s), jw(e < 120 ? e + 240 : e - 120, i, s), this.opacity)
    },
    clamp() {
        return new Fl(PR(this.h), dB(this.s), dB(this.l), I_(this.opacity))
    },
    displayable() {
        return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1
    },
    formatHsl() {
        const e = I_(this.opacity);
        return `${e===1?"hsl(":"hsla("}${PR(this.h)}, ${dB(this.s)*100}%, ${dB(this.l)*100}%${e===1?")":`, ${e})`}`
    }
}));

function PR(e) {
    return e = (e || 0) % 360, e < 0 ? e + 360 : e
}

function dB(e) {
    return Math.max(0, Math.min(1, e || 0))
}

function jw(e, t, r) {
    return (e < 60 ? t + (r - t) * e / 60 : e < 180 ? r : e < 240 ? t + (r - t) * (240 - e) / 60 : t) * 255
}
const $N = e => () => e;

function Hue(e, t) {
    return function(r) {
        return e + r * t
    }
}

function Uue(e, t, r) {
    return e = Math.pow(e, r), t = Math.pow(t, r) - e, r = 1 / r,
        function(s) {
            return Math.pow(e + s * t, r)
        }
}

function zue(e) {
    return (e = +e) == 1 ? sH : function(t, r) {
        return r - t ? Uue(t, r, e) : $N(isNaN(t) ? r : t)
    }
}

function sH(e, t) {
    var r = t - e;
    return r ? Hue(e, r) : $N(isNaN(e) ? t : e)
}
const MR = (function e(t) {
    var r = zue(t);

    function s(i, a) {
        var o = r((i = JS(i)).r, (a = JS(a)).r),
            u = r(i.g, a.g),
            d = r(i.b, a.b),
            h = sH(i.opacity, a.opacity);
        return function(m) {
            return i.r = o(m), i.g = u(m), i.b = d(m), i.opacity = h(m), i + ""
        }
    }
    return s.gamma = e, s
})(1);

function Gue(e, t) {
    t || (t = []);
    var r = e ? Math.min(t.length, e.length) : 0,
        s = t.slice(),
        i;
    return function(a) {
        for (i = 0; i < r; ++i) s[i] = e[i] * (1 - a) + t[i] * a;
        return s
    }
}

function que(e) {
    return ArrayBuffer.isView(e) && !(e instanceof DataView)
}

