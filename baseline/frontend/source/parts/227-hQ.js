var hQ = class {
    constructor(e, t, r) {
        this._coreBrowserService = e, this._coreService = t, this._onTimeout = r, this._start = 0, this._end = 0, this._isBuffering = !1
    }
    bufferRows(e, t) {
        this._isBuffering ? (this._start = Math.min(this._start, e), this._end = Math.max(this._end, t)) : (this._start = e, this._end = t, this._isBuffering = !0), this._timeout === void 0 && (this._timeout = this._coreBrowserService.window.setTimeout(() => {
            this._timeout = void 0, this._coreService.decPrivateModes.synchronizedOutput = !1, this._onTimeout()
        }, 1e3))
    }
    flush() {
        if (this._timeout !== void 0 && (this._coreBrowserService.window.clearTimeout(this._timeout), this._timeout = void 0), !this._isBuffering) return;
        let e = {
            start: this._start,
            end: this._end
        };
        return this._isBuffering = !1, e
    }
    dispose() {
        this._timeout !== void 0 && (this._coreBrowserService.window.clearTimeout(this._timeout), this._timeout = void 0)
    }
};

function fQ(e, t, r, s) {
    let i = r.buffer.x,
        a = r.buffer.y;
    if (!r.buffer.hasScrollback) return xQ(i, a, e, t, r, s) + yy(a, t, r, s) + gQ(i, a, e, t, r, s);
    let o;
    if (a === t) return o = i > e ? "D" : "C", px(Math.abs(i - e), mx(o, s));
    o = a > t ? "D" : "C";
    let u = Math.abs(a - t),
        d = pQ(a > t ? e : i, r) + (u - 1) * r.cols + 1 + mQ(a > t ? i : e);
    return px(d, mx(o, s))
}

function mQ(e, t) {
    return e - 1
}

function pQ(e, t) {
    return t.cols - e
}

function xQ(e, t, r, s, i, a) {
    return yy(t, s, i, a).length === 0 ? "" : px(FF(e, t, e, t - Ad(t, i), !1, i).length, mx("D", a))
}

function yy(e, t, r, s) {
    let i = e - Ad(e, r),
        a = t - Ad(t, r),
        o = Math.abs(i - a) - vQ(e, t, r);
    return px(o, mx(IF(e, t), s))
}

function gQ(e, t, r, s, i, a) {
    let o;
    yy(t, s, i, a).length > 0 ? o = s - Ad(s, i) : o = t;
    let u = s,
        d = BQ(e, t, r, s, i, a);
    return px(FF(e, o, r, u, d === "C", i).length, mx(d, a))
}

function vQ(e, t, r) {
    var o;
    let s = 0,
        i = e - Ad(e, r),
        a = t - Ad(t, r);
    for (let u = 0; u < Math.abs(i - a); u++) {
        let d = IF(e, t) === "A" ? -1 : 1;
        (o = r.buffer.lines.get(i + d * u)) != null && o.isWrapped && s++
    }
    return s
}

function Ad(e, t) {
    let r = 0,
        s = t.buffer.lines.get(e),
        i = s == null ? void 0 : s.isWrapped;
    for (; i && e >= 0 && e < t.rows;) r++, s = t.buffer.lines.get(--e), i = s == null ? void 0 : s.isWrapped;
    return r
}

function BQ(e, t, r, s, i, a) {
    let o;
    return yy(r, s, i, a).length > 0 ? o = s - Ad(s, i) : o = t, e < r && o <= s || e >= r && o < s ? "C" : "D"
}

function IF(e, t) {
    return e > t ? "A" : "B"
}

function FF(e, t, r, s, i, a) {
    let o = e,
        u = t,
        d = "";
    for (;
        (o !== r || u !== s) && u >= 0 && u < a.buffer.lines.length;) o += i ? 1 : -1, i && o > a.cols - 1 ? (d += a.buffer.translateBufferLineToString(u, !1, e, o), o = 0, e = 0, u++) : !i && o < 0 && (d += a.buffer.translateBufferLineToString(u, !1, 0, e + 1), o = a.cols - 1, e = o, u--);
    return d + a.buffer.translateBufferLineToString(u, !1, e, o)
}

function mx(e, t) {
    let r = t ? "O" : "[";
    return ze.ESC + r + e
}

function px(e, t) {
    e = Math.floor(e);
    let r = "";
    for (let s = 0; s < e; s++) r += t;
    return r
}
