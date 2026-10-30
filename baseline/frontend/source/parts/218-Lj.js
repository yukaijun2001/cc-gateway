var Lj = class {
    constructor(e, t, r, s, i, a) {
        this._textarea = e, this._compositionView = t, this._bufferService = r, this._optionsService = s, this._coreService = i, this._renderService = a, this._isComposing = !1, this._isSendingComposition = !1, this._compositionPosition = {
            start: 0,
            end: 0
        }, this._dataAlreadySent = ""
    }
    get isComposing() {
        return this._isComposing
    }
    compositionstart() {
        this._isComposing = !0, this._compositionPosition.start = this._textarea.value.length, this._compositionView.textContent = "", this._dataAlreadySent = "", this._compositionView.classList.add("active")
    }
    compositionupdate(e) {
        this._compositionView.textContent = e.data, this.updateCompositionElements(), setTimeout(() => {
            this._compositionPosition.end = this._textarea.value.length
        }, 0)
    }
    compositionend() {
        this._finalizeComposition(!0)
    }
    keydown(e) {
        if (this._isComposing || this._isSendingComposition) {
            if (e.keyCode === 20 || e.keyCode === 229 || e.keyCode === 16 || e.keyCode === 17 || e.keyCode === 18) return !1;
            this._finalizeComposition(!1)
        }
        return e.keyCode === 229 ? (this._handleAnyTextareaChanges(), !1) : !0
    }
    _finalizeComposition(e) {
        if (this._compositionView.classList.remove("active"), this._isComposing = !1, e) {
            let t = {
                start: this._compositionPosition.start,
                end: this._compositionPosition.end
            };
            this._isSendingComposition = !0, setTimeout(() => {
                if (this._isSendingComposition) {
                    this._isSendingComposition = !1;
                    let r;
                    t.start += this._dataAlreadySent.length, this._isComposing ? r = this._textarea.value.substring(t.start, this._compositionPosition.start) : r = this._textarea.value.substring(t.start), r.length > 0 && this._coreService.triggerDataEvent(r, !0)
                }
            }, 0)
        } else {
            this._isSendingComposition = !1;
            let t = this._textarea.value.substring(this._compositionPosition.start, this._compositionPosition.end);
            this._coreService.triggerDataEvent(t, !0)
        }
    }
    _handleAnyTextareaChanges() {
        let e = this._textarea.value;
        setTimeout(() => {
            if (!this._isComposing) {
                let t = this._textarea.value,
                    r = t.replace(e, "");
                this._dataAlreadySent = r, t.length > e.length ? this._coreService.triggerDataEvent(r, !0) : t.length < e.length ? this._coreService.triggerDataEvent(`${ze.DEL}`, !0) : t.length === e.length && t !== e && this._coreService.triggerDataEvent(t, !0)
            }
        }, 0)
    }
    updateCompositionElements(e) {
        if (this._isComposing) {
            if (this._bufferService.buffer.isCursorInViewport) {
                let t = Math.min(this._bufferService.buffer.x, this._bufferService.cols - 1),
                    r = this._renderService.dimensions.css.cell.height,
                    s = this._bufferService.buffer.y * this._renderService.dimensions.css.cell.height,
                    i = t * this._renderService.dimensions.css.cell.width;
                this._compositionView.style.left = i + "px", this._compositionView.style.top = s + "px", this._compositionView.style.height = r + "px", this._compositionView.style.lineHeight = r + "px", this._compositionView.style.fontFamily = this._optionsService.rawOptions.fontFamily, this._compositionView.style.fontSize = this._optionsService.rawOptions.fontSize + "px";
                let a = this._compositionView.getBoundingClientRect();
                this._textarea.style.left = i + "px", this._textarea.style.top = s + "px", this._textarea.style.width = Math.max(a.width, 1) + "px", this._textarea.style.height = Math.max(a.height, 1) + "px", this._textarea.style.lineHeight = a.height + "px"
            }
            e || setTimeout(() => this.updateCompositionElements(!0), 0)
        }
    }
};
Lj = ls([ft(2, Yi), ft(3, Xi), ft(4, Gd), ft(5, xc)], Lj);
var ei = 0,
    ti = 0,
    ri = 0,
    ss = 0,
    P3 = {
        css: "#00000000",
        rgba: 0
    },
    Es;
(e => {
    function t(i, a, o, u) {
        return u !== void 0 ? `#${Xu(i)}${Xu(a)}${Xu(o)}${Xu(u)}` : `#${Xu(i)}${Xu(a)}${Xu(o)}`
    }
    e.toCss = t;

    function r(i, a, o, u = 255) {
        return (i << 24 | a << 16 | o << 8 | u) >>> 0
    }
    e.toRgba = r;

    function s(i, a, o, u) {
        return {
            css: e.toCss(i, a, o, u),
            rgba: e.toRgba(i, a, o, u)
        }
    }
    e.toColor = s
})(Es || (Es = {}));
var Pn;
(e => {
    function t(d, h) {
        if (ss = (h.rgba & 255) / 255, ss === 1) return {
            css: h.css,
            rgba: h.rgba
        };
        let m = h.rgba >> 24 & 255,
            x = h.rgba >> 16 & 255,
            g = h.rgba >> 8 & 255,
            B = d.rgba >> 24 & 255,
            _ = d.rgba >> 16 & 255,
            b = d.rgba >> 8 & 255;
        ei = B + Math.round((m - B) * ss), ti = _ + Math.round((x - _) * ss), ri = b + Math.round((g - b) * ss);
        let y = Es.toCss(ei, ti, ri),
            j = Es.toRgba(ei, ti, ri);
        return {
            css: y,
            rgba: j
        }
    }
    e.blend = t;

    function r(d) {
        return (d.rgba & 255) === 255
    }
    e.isOpaque = r;

    function s(d, h, m) {
        let x = EB.ensureContrastRatio(d.rgba, h.rgba, m);
        if (x) return Es.toColor(x >> 24 & 255, x >> 16 & 255, x >> 8 & 255)
    }
    e.ensureContrastRatio = s;

    function i(d) {
        let h = (d.rgba | 255) >>> 0;
        return [ei, ti, ri] = EB.toChannels(h), {
            css: Es.toCss(ei, ti, ri),
            rgba: h
        }
    }
    e.opaque = i;

    function a(d, h) {
        return ss = Math.round(h * 255), [ei, ti, ri] = EB.toChannels(d.rgba), {
            css: Es.toCss(ei, ti, ri, ss),
            rgba: Es.toRgba(ei, ti, ri, ss)
        }
    }
    e.opacity = a;

    function o(d, h) {
        return ss = d.rgba & 255, a(d, ss * h / 255)
    }
    e.multiplyOpacity = o;

    function u(d) {
        return [d.rgba >> 24 & 255, d.rgba >> 16 & 255, d.rgba >> 8 & 255]
    }
    e.toColorRGB = u
})(Pn || (Pn = {}));
var Jn;
(e => {
    let t, r;
    try {
        let i = document.createElement("canvas");
        i.width = 1, i.height = 1;
        let a = i.getContext("2d", {
            willReadFrequently: !0
        });
        a && (t = a, t.globalCompositeOperation = "copy", r = t.createLinearGradient(0, 0, 1, 1))
    } catch {}

    function s(i) {
        if (i.match(/#[\da-f]{3,8}/i)) switch (i.length) {
            case 4:
                return ei = parseInt(i.slice(1, 2).repeat(2), 16), ti = parseInt(i.slice(2, 3).repeat(2), 16), ri = parseInt(i.slice(3, 4).repeat(2), 16), Es.toColor(ei, ti, ri);
            case 5:
                return ei = parseInt(i.slice(1, 2).repeat(2), 16), ti = parseInt(i.slice(2, 3).repeat(2), 16), ri = parseInt(i.slice(3, 4).repeat(2), 16), ss = parseInt(i.slice(4, 5).repeat(2), 16), Es.toColor(ei, ti, ri, ss);
            case 7:
                return {
                    css: i, rgba: (parseInt(i.slice(1), 16) << 8 | 255) >>> 0
                };
            case 9:
                return {
                    css: i, rgba: parseInt(i.slice(1), 16) >>> 0
                }
        }
        let a = i.match(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(,\s*(0|1|\d?\.(\d+))\s*)?\)/);
        if (a) return ei = parseInt(a[1]), ti = parseInt(a[2]), ri = parseInt(a[3]), ss = Math.round((a[5] === void 0 ? 1 : parseFloat(a[5])) * 255), Es.toColor(ei, ti, ri, ss);
        if (!t || !r) throw new Error("css.toColor: Unsupported css format");
        if (t.fillStyle = r, t.fillStyle = i, typeof t.fillStyle != "string") throw new Error("css.toColor: Unsupported css format");
        if (t.fillRect(0, 0, 1, 1), [ei, ti, ri, ss] = t.getImageData(0, 0, 1, 1).data, ss !== 255) throw new Error("css.toColor: Unsupported css format");
        return {
            rgba: Es.toRgba(ei, ti, ri, ss),
            css: i
        }
    }
    e.toColor = s
})(Jn || (Jn = {}));
var Ui;
(e => {
    function t(s) {
        return r(s >> 16 & 255, s >> 8 & 255, s & 255)
    }
    e.relativeLuminance = t;

    function r(s, i, a) {
        let o = s / 255,
            u = i / 255,
            d = a / 255,
            h = o <= .03928 ? o / 12.92 : Math.pow((o + .055) / 1.055, 2.4),
            m = u <= .03928 ? u / 12.92 : Math.pow((u + .055) / 1.055, 2.4),
            x = d <= .03928 ? d / 12.92 : Math.pow((d + .055) / 1.055, 2.4);
        return h * .2126 + m * .7152 + x * .0722
    }
    e.relativeLuminance2 = r
})(Ui || (Ui = {}));
var EB;
(e => {
    function t(o, u) {
        if (ss = (u & 255) / 255, ss === 1) return u;
        let d = u >> 24 & 255,
            h = u >> 16 & 255,
            m = u >> 8 & 255,
            x = o >> 24 & 255,
            g = o >> 16 & 255,
            B = o >> 8 & 255;
        return ei = x + Math.round((d - x) * ss), ti = g + Math.round((h - g) * ss), ri = B + Math.round((m - B) * ss), Es.toRgba(ei, ti, ri)
    }
    e.blend = t;

    function r(o, u, d) {
        let h = Ui.relativeLuminance(o >> 8),
            m = Ui.relativeLuminance(u >> 8);
        if (Jo(h, m) < d) {
            if (m < h) {
                let B = s(o, u, d),
                    _ = Jo(h, Ui.relativeLuminance(B >> 8));
                if (_ < d) {
                    let b = i(o, u, d),
                        y = Jo(h, Ui.relativeLuminance(b >> 8));
                    return _ > y ? B : b
                }
                return B
            }
            let x = i(o, u, d),
                g = Jo(h, Ui.relativeLuminance(x >> 8));
            if (g < d) {
                let B = s(o, u, d),
                    _ = Jo(h, Ui.relativeLuminance(B >> 8));
                return g > _ ? x : B
            }
            return x
        }
    }
    e.ensureContrastRatio = r;

    function s(o, u, d) {
        let h = o >> 24 & 255,
            m = o >> 16 & 255,
            x = o >> 8 & 255,
            g = u >> 24 & 255,
            B = u >> 16 & 255,
            _ = u >> 8 & 255,
            b = Jo(Ui.relativeLuminance2(g, B, _), Ui.relativeLuminance2(h, m, x));
        for (; b < d && (g > 0 || B > 0 || _ > 0);) g -= Math.max(0, Math.ceil(g * .1)), B -= Math.max(0, Math.ceil(B * .1)), _ -= Math.max(0, Math.ceil(_ * .1)), b = Jo(Ui.relativeLuminance2(g, B, _), Ui.relativeLuminance2(h, m, x));
        return (g << 24 | B << 16 | _ << 8 | 255) >>> 0
    }
    e.reduceLuminance = s;

    function i(o, u, d) {
        let h = o >> 24 & 255,
            m = o >> 16 & 255,
            x = o >> 8 & 255,
            g = u >> 24 & 255,
            B = u >> 16 & 255,
            _ = u >> 8 & 255,
            b = Jo(Ui.relativeLuminance2(g, B, _), Ui.relativeLuminance2(h, m, x));
        for (; b < d && (g < 255 || B < 255 || _ < 255);) g = Math.min(255, g + Math.ceil((255 - g) * .1)), B = Math.min(255, B + Math.ceil((255 - B) * .1)), _ = Math.min(255, _ + Math.ceil((255 - _) * .1)), b = Jo(Ui.relativeLuminance2(g, B, _), Ui.relativeLuminance2(h, m, x));
        return (g << 24 | B << 16 | _ << 8 | 255) >>> 0
    }
    e.increaseLuminance = i;

    function a(o) {
        return [o >> 24 & 255, o >> 16 & 255, o >> 8 & 255, o & 255]
    }
    e.toChannels = a
})(EB || (EB = {}));

function Xu(e) {
    let t = e.toString(16);
    return t.length < 2 ? "0" + t : t
}

function Jo(e, t) {
    return e < t ? (t + .05) / (e + .05) : (e + .05) / (t + .05)
}
