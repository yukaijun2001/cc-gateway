var I3 = class {
        constructor() {
            this._data = {}
        }
        set(e, t, r) {
            this._data[e] || (this._data[e] = {}), this._data[e][t] = r
        }
        get(e, t) {
            return this._data[e] ? this._data[e][t] : void 0
        }
        clear() {
            this._data = {}
        }
    },
    F3 = class {
        constructor() {
            this._color = new I3, this._css = new I3
        }
        setCss(e, t, r) {
            this._css.set(e, t, r)
        }
        getCss(e, t) {
            return this._css.get(e, t)
        }
        setColor(e, t, r) {
            this._color.set(e, t, r)
        }
        getColor(e, t) {
            return this._color.get(e, t)
        }
        clear() {
            this._color.clear(), this._css.clear()
        }
    },
    $s = Object.freeze((() => {
        let e = [Jn.toColor("#2e3436"), Jn.toColor("#cc0000"), Jn.toColor("#4e9a06"), Jn.toColor("#c4a000"), Jn.toColor("#3465a4"), Jn.toColor("#75507b"), Jn.toColor("#06989a"), Jn.toColor("#d3d7cf"), Jn.toColor("#555753"), Jn.toColor("#ef2929"), Jn.toColor("#8ae234"), Jn.toColor("#fce94f"), Jn.toColor("#729fcf"), Jn.toColor("#ad7fa8"), Jn.toColor("#34e2e2"), Jn.toColor("#eeeeec")],
            t = [0, 95, 135, 175, 215, 255];
        for (let r = 0; r < 216; r++) {
            let s = t[r / 36 % 6 | 0],
                i = t[r / 6 % 6 | 0],
                a = t[r % 6];
            e.push({
                css: Es.toCss(s, i, a),
                rgba: Es.toRgba(s, i, a)
            })
        }
        for (let r = 0; r < 24; r++) {
            let s = 8 + r * 10;
            e.push({
                css: Es.toCss(s, s, s),
                rgba: Es.toRgba(s, s, s)
            })
        }
        return e
    })()),
    nd = Jn.toColor("#ffffff"),
    Rp = Jn.toColor("#000000"),
    $3 = Jn.toColor("#ffffff"),
    H3 = Rp,
    Vm = {
        css: "rgba(255, 255, 255, 0.3)",
        rgba: 4294967117
    },
    SQ = nd,
    zj = class extends yr {
        constructor(e) {
            super(), this._optionsService = e, this._contrastCache = new F3, this._halfContrastCache = new F3, this._onChangeColors = this._register(new tt), this.onChangeColors = this._onChangeColors.event, this._colors = {
                foreground: nd,
                background: Rp,
                cursor: $3,
                cursorAccent: H3,
                selectionForeground: void 0,
                selectionBackgroundTransparent: Vm,
                selectionBackgroundOpaque: Pn.blend(Rp, Vm),
                selectionInactiveBackgroundTransparent: Vm,
                selectionInactiveBackgroundOpaque: Pn.blend(Rp, Vm),
                scrollbarSliderBackground: Pn.opacity(nd, .2),
                scrollbarSliderHoverBackground: Pn.opacity(nd, .4),
                scrollbarSliderActiveBackground: Pn.opacity(nd, .5),
                overviewRulerBorder: nd,
                ansi: $s.slice(),
                contrastCache: this._contrastCache,
                halfContrastCache: this._halfContrastCache
            }, this._updateRestoreColors(), this._setTheme(this._optionsService.rawOptions.theme), this._register(this._optionsService.onSpecificOptionChange("minimumContrastRatio", () => this._contrastCache.clear())), this._register(this._optionsService.onSpecificOptionChange("theme", () => this._setTheme(this._optionsService.rawOptions.theme)))
        }
        get colors() {
            return this._colors
        }
        _setTheme(e = {}) {
            let t = this._colors;
            if (t.foreground = hn(e.foreground, nd), t.background = hn(e.background, Rp), t.cursor = Pn.blend(t.background, hn(e.cursor, $3)), t.cursorAccent = Pn.blend(t.background, hn(e.cursorAccent, H3)), t.selectionBackgroundTransparent = hn(e.selectionBackground, Vm), t.selectionBackgroundOpaque = Pn.blend(t.background, t.selectionBackgroundTransparent), t.selectionInactiveBackgroundTransparent = hn(e.selectionInactiveBackground, t.selectionBackgroundTransparent), t.selectionInactiveBackgroundOpaque = Pn.blend(t.background, t.selectionInactiveBackgroundTransparent), t.selectionForeground = e.selectionForeground ? hn(e.selectionForeground, P3) : void 0, t.selectionForeground === P3 && (t.selectionForeground = void 0), Pn.isOpaque(t.selectionBackgroundTransparent) && (t.selectionBackgroundTransparent = Pn.opacity(t.selectionBackgroundTransparent, .3)), Pn.isOpaque(t.selectionInactiveBackgroundTransparent) && (t.selectionInactiveBackgroundTransparent = Pn.opacity(t.selectionInactiveBackgroundTransparent, .3)), t.scrollbarSliderBackground = hn(e.scrollbarSliderBackground, Pn.opacity(t.foreground, .2)), t.scrollbarSliderHoverBackground = hn(e.scrollbarSliderHoverBackground, Pn.opacity(t.foreground, .4)), t.scrollbarSliderActiveBackground = hn(e.scrollbarSliderActiveBackground, Pn.opacity(t.foreground, .5)), t.overviewRulerBorder = hn(e.overviewRulerBorder, SQ), t.ansi = $s.slice(), t.ansi[0] = hn(e.black, $s[0]), t.ansi[1] = hn(e.red, $s[1]), t.ansi[2] = hn(e.green, $s[2]), t.ansi[3] = hn(e.yellow, $s[3]), t.ansi[4] = hn(e.blue, $s[4]), t.ansi[5] = hn(e.magenta, $s[5]), t.ansi[6] = hn(e.cyan, $s[6]), t.ansi[7] = hn(e.white, $s[7]), t.ansi[8] = hn(e.brightBlack, $s[8]), t.ansi[9] = hn(e.brightRed, $s[9]), t.ansi[10] = hn(e.brightGreen, $s[10]), t.ansi[11] = hn(e.brightYellow, $s[11]), t.ansi[12] = hn(e.brightBlue, $s[12]), t.ansi[13] = hn(e.brightMagenta, $s[13]), t.ansi[14] = hn(e.brightCyan, $s[14]), t.ansi[15] = hn(e.brightWhite, $s[15]), e.extendedAnsi) {
                let r = Math.min(t.ansi.length - 16, e.extendedAnsi.length);
                for (let s = 0; s < r; s++) t.ansi[s + 16] = hn(e.extendedAnsi[s], $s[s + 16])
            }
            this._contrastCache.clear(), this._halfContrastCache.clear(), this._updateRestoreColors(), this._onChangeColors.fire(this.colors)
        }
        restoreColor(e) {
            this._restoreColor(e), this._onChangeColors.fire(this.colors)
        }
        _restoreColor(e) {
            if (e === void 0) {
                for (let t = 0; t < this._restoreColors.ansi.length; ++t) this._colors.ansi[t] = this._restoreColors.ansi[t];
                return
            }
            switch (e) {
                case 256:
                    this._colors.foreground = this._restoreColors.foreground;
                    break;
                case 257:
                    this._colors.background = this._restoreColors.background;
                    break;
                case 258:
                    this._colors.cursor = this._restoreColors.cursor;
                    break;
                default:
                    this._colors.ansi[e] = this._restoreColors.ansi[e]
            }
        }
        modifyColors(e) {
            e(this._colors), this._onChangeColors.fire(this.colors)
        }
        _updateRestoreColors() {
            this._restoreColors = {
                foreground: this._colors.foreground,
                background: this._colors.background,
                cursor: this._colors.cursor,
                ansi: this._colors.ansi.slice()
            }
        }
    };
zj = ls([ft(0, Xi)], zj);

function hn(e, t) {
    if (e !== void 0) try {
        return Jn.toColor(e)
    } catch {}
    return t
}
