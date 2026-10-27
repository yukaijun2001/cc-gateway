var HF = class UF {
    constructor(t) {
        this.line = t, this.isDisposed = !1, this._disposables = [], this._id = UF._nextId++, this._onDispose = this.register(new tt), this.onDispose = this._onDispose.event
    }
    get id() {
        return this._id
    }
    dispose() {
        this.isDisposed || (this.isDisposed = !0, this.line = -1, this._onDispose.fire(), Od(this._disposables), this._disposables.length = 0)
    }
    register(t) {
        return this._disposables.push(t), t
    }
};
HF._nextId = 1;
var MQ = HF,
    Ks = {},
    sd = Ks.B;
Ks[0] = {
    "`": "◆",
    a: "▒",
    b: "␉",
    c: "␌",
    d: "␍",
    e: "␊",
    f: "°",
    g: "±",
    h: "␤",
    i: "␋",
    j: "┘",
    k: "┐",
    l: "┌",
    m: "└",
    n: "┼",
    o: "⎺",
    p: "⎻",
    q: "─",
    r: "⎼",
    s: "⎽",
    t: "├",
    u: "┤",
    v: "┴",
    w: "┬",
    x: "│",
    y: "≤",
    z: "≥",
    "{": "π",
    "|": "≠",
    "}": "£",
    "~": "·"
};
Ks.A = {
    "#": "£"
};
Ks.B = void 0;
Ks[4] = {
    "#": "£",
    "@": "¾",
    "[": "ij",
    "\\": "½",
    "]": "|",
    "{": "¨",
    "|": "f",
    "}": "¼",
    "~": "´"
};
Ks.C = Ks[5] = {
    "[": "Ä",
    "\\": "Ö",
    "]": "Å",
    "^": "Ü",
    "`": "é",
    "{": "ä",
    "|": "ö",
    "}": "å",
    "~": "ü"
};
Ks.R = {
    "#": "£",
    "@": "à",
    "[": "°",
    "\\": "ç",
    "]": "§",
    "{": "é",
    "|": "ù",
    "}": "è",
    "~": "¨"
};
Ks.Q = {
    "@": "à",
    "[": "â",
    "\\": "ç",
    "]": "ê",
    "^": "î",
    "`": "ô",
    "{": "é",
    "|": "ù",
    "}": "è",
    "~": "û"
};
Ks.K = {
    "@": "§",
    "[": "Ä",
    "\\": "Ö",
    "]": "Ü",
    "{": "ä",
    "|": "ö",
    "}": "ü",
    "~": "ß"
};
Ks.Y = {
    "#": "£",
    "@": "§",
    "[": "°",
    "\\": "ç",
    "]": "é",
    "`": "ù",
    "{": "à",
    "|": "ò",
    "}": "è",
    "~": "ì"
};
Ks.E = Ks[6] = {
    "@": "Ä",
    "[": "Æ",
    "\\": "Ø",
    "]": "Å",
    "^": "Ü",
    "`": "ä",
    "{": "æ",
    "|": "ø",
    "}": "å",
    "~": "ü"
};
Ks.Z = {
    "#": "£",
    "@": "§",
    "[": "¡",
    "\\": "Ñ",
    "]": "¿",
    "{": "°",
    "|": "ñ",
    "}": "ç"
};
Ks.H = Ks[7] = {
    "@": "É",
    "[": "Ä",
    "\\": "Ö",
    "]": "Å",
    "^": "Ü",
    "`": "é",
    "{": "ä",
    "|": "ö",
    "}": "å",
    "~": "ü"
};
Ks["="] = {
    "#": "ù",
    "@": "à",
    "[": "é",
    "\\": "ç",
    "]": "ê",
    "^": "î",
    _: "è",
    "`": "ô",
    "{": "ä",
    "|": "ö",
    "}": "ü",
    "~": "û"
};
var z3 = 4294967295,
    G3 = class {
        constructor(e, t, r) {
            this._hasScrollback = e, this._optionsService = t, this._bufferService = r, this.ydisp = 0, this.ybase = 0, this.y = 0, this.x = 0, this.tabs = {}, this.savedY = 0, this.savedX = 0, this.savedCurAttrData = Ss.clone(), this.savedCharset = sd, this.markers = [], this._nullCell = Bl.fromCharData([0, iF, 1, 0]), this._whitespaceCell = Bl.fromCharData([0, Bu, 1, 32]), this._isClearing = !1, this._memoryCleanupQueue = new r_, this._memoryCleanupPosition = 0, this._cols = this._bufferService.cols, this._rows = this._bufferService.rows, this.lines = new U3(this._getCorrectBufferLength(this._rows)), this.scrollTop = 0, this.scrollBottom = this._rows - 1, this.setupTabStops()
        }
        getNullCell(e) {
            return e ? (this._nullCell.fg = e.fg, this._nullCell.bg = e.bg, this._nullCell.extended = e.extended) : (this._nullCell.fg = 0, this._nullCell.bg = 0, this._nullCell.extended = new QB), this._nullCell
        }
        getWhitespaceCell(e) {
            return e ? (this._whitespaceCell.fg = e.fg, this._whitespaceCell.bg = e.bg, this._whitespaceCell.extended = e.extended) : (this._whitespaceCell.fg = 0, this._whitespaceCell.bg = 0, this._whitespaceCell.extended = new QB), this._whitespaceCell
        }
        getBlankLine(e, t) {
            return new Ip(this._bufferService.cols, this.getNullCell(e), t)
        }
        get hasScrollback() {
            return this._hasScrollback && this.lines.maxLength > this._rows
        }
        get isCursorInViewport() {
            let e = this.ybase + this.y - this.ydisp;
            return e >= 0 && e < this._rows
        }
        _getCorrectBufferLength(e) {
            if (!this._hasScrollback) return e;
            let t = e + this._optionsService.rawOptions.scrollback;
            return t > z3 ? z3 : t
        }
        fillViewportRows(e) {
            if (this.lines.length === 0) {
                e === void 0 && (e = Ss);
                let t = this._rows;
                for (; t--;) this.lines.push(this.getBlankLine(e))
            }
        }
        clear() {
            this.ydisp = 0, this.ybase = 0, this.y = 0, this.x = 0, this.lines = new U3(this._getCorrectBufferLength(this._rows)), this.scrollTop = 0, this.scrollBottom = this._rows - 1, this.setupTabStops()
        }
        resize(e, t) {
            let r = this.getNullCell(Ss),
                s = 0,
                i = this._getCorrectBufferLength(t);
            if (i > this.lines.maxLength && (this.lines.maxLength = i), this.lines.length > 0) {
                if (this._cols < e)
                    for (let o = 0; o < this.lines.length; o++) s += +this.lines.get(o).resize(e, r);
                let a = 0;
                if (this._rows < t)
                    for (let o = this._rows; o < t; o++) this.lines.length < t + this.ybase && (this._optionsService.rawOptions.windowsMode || this._optionsService.rawOptions.windowsPty.backend !== void 0 || this._optionsService.rawOptions.windowsPty.buildNumber !== void 0 ? this.lines.push(new Ip(e, r)) : this.ybase > 0 && this.lines.length <= this.ybase + this.y + a + 1 ? (this.ybase--, a++, this.ydisp > 0 && this.ydisp--) : this.lines.push(new Ip(e, r)));
                else
                    for (let o = this._rows; o > t; o--) this.lines.length > t + this.ybase && (this.lines.length > this.ybase + this.y + 1 ? this.lines.pop() : (this.ybase++, this.ydisp++));
                if (i < this.lines.maxLength) {
                    let o = this.lines.length - i;
                    o > 0 && (this.lines.trimStart(o), this.ybase = Math.max(this.ybase - o, 0), this.ydisp = Math.max(this.ydisp - o, 0), this.savedY = Math.max(this.savedY - o, 0)), this.lines.maxLength = i
                }
                this.x = Math.min(this.x, e - 1), this.y = Math.min(this.y, t - 1), a && (this.y += a), this.savedX = Math.min(this.savedX, e - 1), this.scrollTop = 0
            }
            if (this.scrollBottom = t - 1, this._isReflowEnabled && (this._reflow(e, t), this._cols > e))
                for (let a = 0; a < this.lines.length; a++) s += +this.lines.get(a).resize(e, r);
            this._cols = e, this._rows = t, this._memoryCleanupQueue.clear(), s > .1 * this.lines.length && (this._memoryCleanupPosition = 0, this._memoryCleanupQueue.enqueue(() => this._batchedMemoryCleanup()))
        }
        _batchedMemoryCleanup() {
            let e = !0;
            this._memoryCleanupPosition >= this.lines.length && (this._memoryCleanupPosition = 0, e = !1);
            let t = 0;
            for (; this._memoryCleanupPosition < this.lines.length;)
                if (t += this.lines.get(this._memoryCleanupPosition++).cleanupMemory(), t > 100) return !0;
            return e
        }
        get _isReflowEnabled() {
            let e = this._optionsService.rawOptions.windowsPty;
            return e && e.buildNumber ? this._hasScrollback && e.backend === "conpty" && e.buildNumber >= 21376 : this._hasScrollback && !this._optionsService.rawOptions.windowsMode
        }
        _reflow(e, t) {
            this._cols !== e && (e > this._cols ? this._reflowLarger(e, t) : this._reflowSmaller(e, t))
        }
        _reflowLarger(e, t) {
            let r = this._optionsService.rawOptions.reflowCursorLine,
                s = OQ(this.lines, this._cols, e, this.ybase + this.y, this.getNullCell(Ss), r);
            if (s.length > 0) {
                let i = AQ(this.lines, s);
                TQ(this.lines, i.layout), this._reflowLargerAdjustViewport(e, t, i.countRemoved)
            }
        }
        _reflowLargerAdjustViewport(e, t, r) {
            let s = this.getNullCell(Ss),
                i = r;
            for (; i-- > 0;) this.ybase === 0 ? (this.y > 0 && this.y--, this.lines.length < t && this.lines.push(new Ip(e, s))) : (this.ydisp === this.ybase && this.ydisp--, this.ybase--);
            this.savedY = Math.max(this.savedY - r, 0)
        }
        _reflowSmaller(e, t) {
            let r = this._optionsService.rawOptions.reflowCursorLine,
                s = this.getNullCell(Ss),
                i = [],
                a = 0;
            for (let o = this.lines.length - 1; o >= 0; o--) {
                let u = this.lines.get(o);
                if (!u || !u.isWrapped && u.getTrimmedLength() <= e) continue;
                let d = [u];
                for (; u.isWrapped && o > 0;) u = this.lines.get(--o), d.unshift(u);
                if (!r) {
                    let D = this.ybase + this.y;
                    if (D >= o && D < o + d.length) continue
                }
                let h = d[d.length - 1].getTrimmedLength(),
                    m = PQ(d, this._cols, e),
                    x = m.length - d.length,
                    g;
                this.ybase === 0 && this.y !== this.lines.length - 1 ? g = Math.max(0, this.y - this.lines.maxLength + x) : g = Math.max(0, this.lines.length - this.lines.maxLength + x);
                let B = [];
                for (let D = 0; D < x; D++) {
                    let O = this.getBlankLine(Ss, !0);
                    B.push(O)
                }
                B.length > 0 && (i.push({
                    start: o + d.length + a,
                    newLines: B
                }), a += B.length), d.push(...B);
                let _ = m.length - 1,
                    b = m[_];
                b === 0 && (_--, b = m[_]);
                let y = d.length - x - 1,
                    j = h;
                for (; y >= 0;) {
                    let D = Math.min(j, b);
                    if (d[_] === void 0) break;
                    if (d[_].copyCellsFrom(d[y], j - D, b - D, D, !0), b -= D, b === 0 && (_--, b = m[_]), j -= D, j === 0) {
                        y--;
                        let O = Math.max(y, 0);
                        j = xx(d, O, this._cols)
                    }
                }
                for (let D = 0; D < d.length; D++) m[D] < e && d[D].setCell(m[D], s);
                let k = x - g;
                for (; k-- > 0;) this.ybase === 0 ? this.y < t - 1 ? (this.y++, this.lines.pop()) : (this.ybase++, this.ydisp++) : this.ybase < Math.min(this.lines.maxLength, this.lines.length + a) - t && (this.ybase === this.ydisp && this.ydisp++, this.ybase++);
                this.savedY = Math.min(this.savedY + x, this.ybase + t - 1)
            }
            if (i.length > 0) {
                let o = [],
                    u = [];
                for (let b = 0; b < this.lines.length; b++) u.push(this.lines.get(b));
                let d = this.lines.length,
                    h = d - 1,
                    m = 0,
                    x = i[m];
                this.lines.length = Math.min(this.lines.maxLength, this.lines.length + a);
                let g = 0;
                for (let b = Math.min(this.lines.maxLength - 1, d + a - 1); b >= 0; b--)
                    if (x && x.start > h + g) {
                        for (let y = x.newLines.length - 1; y >= 0; y--) this.lines.set(b--, x.newLines[y]);
                        b++, o.push({
                            index: h + 1,
                            amount: x.newLines.length
                        }), g += x.newLines.length, x = i[++m]
                    } else this.lines.set(b, u[h--]);
                let B = 0;
                for (let b = o.length - 1; b >= 0; b--) o[b].index += B, this.lines.onInsertEmitter.fire(o[b]), B += o[b].amount;
                let _ = Math.max(0, d + a - this.lines.maxLength);
                _ > 0 && this.lines.onTrimEmitter.fire(_)
            }
        }
        translateBufferLineToString(e, t, r = 0, s) {
            let i = this.lines.get(e);
            return i ? i.translateToString(t, r, s) : ""
        }
        getWrappedRangeForLine(e) {
            let t = e,
                r = e;
            for (; t > 0 && this.lines.get(t).isWrapped;) t--;
            for (; r + 1 < this.lines.length && this.lines.get(r + 1).isWrapped;) r++;
            return {
                first: t,
                last: r
            }
        }
        setupTabStops(e) {
            for (e != null ? this.tabs[e] || (e = this.prevStop(e)) : (this.tabs = {}, e = 0); e < this._cols; e += this._optionsService.rawOptions.tabStopWidth) this.tabs[e] = !0
        }
        prevStop(e) {
            for (e == null && (e = this.x); !this.tabs[--e] && e > 0;);
            return e >= this._cols ? this._cols - 1 : e < 0 ? 0 : e
        }
        nextStop(e) {
            for (e == null && (e = this.x); !this.tabs[++e] && e < this._cols;);
            return e >= this._cols ? this._cols - 1 : e < 0 ? 0 : e
        }
        clearMarkers(e) {
            this._isClearing = !0;
            for (let t = 0; t < this.markers.length; t++) this.markers[t].line === e && (this.markers[t].dispose(), this.markers.splice(t--, 1));
            this._isClearing = !1
        }
        clearAllMarkers() {
            this._isClearing = !0;
            for (let e = 0; e < this.markers.length; e++) this.markers[e].dispose();
            this.markers.length = 0, this._isClearing = !1
        }
        addMarker(e) {
            let t = new MQ(e);
            return this.markers.push(t), t.register(this.lines.onTrim(r => {
                t.line -= r, t.line < 0 && t.dispose()
            })), t.register(this.lines.onInsert(r => {
                t.line >= r.index && (t.line += r.amount)
            })), t.register(this.lines.onDelete(r => {
                t.line >= r.index && t.line < r.index + r.amount && t.dispose(), t.line > r.index && (t.line -= r.amount)
            })), t.register(t.onDispose(() => this._removeMarker(t))), t
        }
        _removeMarker(e) {
            this._isClearing || this.markers.splice(this.markers.indexOf(e), 1)
        }
    },
    LQ = class extends yr {
        constructor(e, t) {
            super(), this._optionsService = e, this._bufferService = t, this._onBufferActivate = this._register(new tt), this.onBufferActivate = this._onBufferActivate.event, this.reset(), this._register(this._optionsService.onSpecificOptionChange("scrollback", () => this.resize(this._bufferService.cols, this._bufferService.rows))), this._register(this._optionsService.onSpecificOptionChange("tabStopWidth", () => this.setupTabStops()))
        }
        reset() {
            this._normal = new G3(!0, this._optionsService, this._bufferService), this._normal.fillViewportRows(), this._alt = new G3(!1, this._optionsService, this._bufferService), this._activeBuffer = this._normal, this._onBufferActivate.fire({
                activeBuffer: this._normal,
                inactiveBuffer: this._alt
            }), this.setupTabStops()
        }
        get alt() {
            return this._alt
        }
        get active() {
            return this._activeBuffer
        }
        get normal() {
            return this._normal
        }
        activateNormalBuffer() {
            this._activeBuffer !== this._normal && (this._normal.x = this._alt.x, this._normal.y = this._alt.y, this._alt.clearAllMarkers(), this._alt.clear(), this._activeBuffer = this._normal, this._onBufferActivate.fire({
                activeBuffer: this._normal,
                inactiveBuffer: this._alt
            }))
        }
        activateAltBuffer(e) {
            this._activeBuffer !== this._alt && (this._alt.fillViewportRows(e), this._alt.x = this._normal.x, this._alt.y = this._normal.y, this._activeBuffer = this._alt, this._onBufferActivate.fire({
                activeBuffer: this._alt,
                inactiveBuffer: this._normal
            }))
        }
        resize(e, t) {
            this._normal.resize(e, t), this._alt.resize(e, t), this.setupTabStops(e)
        }
        setupTabStops(e) {
            this._normal.setupTabStops(e), this._alt.setupTabStops(e)
        }
    },
    zF = 2,
    GF = 1,
    qj = class extends yr {
        constructor(e) {
            super(), this.isUserScrolling = !1, this._onResize = this._register(new tt), this.onResize = this._onResize.event, this._onScroll = this._register(new tt), this.onScroll = this._onScroll.event, this.cols = Math.max(e.rawOptions.cols || 0, zF), this.rows = Math.max(e.rawOptions.rows || 0, GF), this.buffers = this._register(new LQ(e, this)), this._register(this.buffers.onBufferActivate(t => {
                this._onScroll.fire(t.activeBuffer.ydisp)
            }))
        }
        get buffer() {
            return this.buffers.active
        }
        resize(e, t) {
            let r = this.cols !== e,
                s = this.rows !== t;
            this.cols = e, this.rows = t, this.buffers.resize(e, t), this._onResize.fire({
                cols: e,
                rows: t,
                colsChanged: r,
                rowsChanged: s
            })
        }
        reset() {
            this.buffers.reset(), this.isUserScrolling = !1
        }
        scroll(e, t = !1) {
            let r = this.buffer,
                s;
            s = this._cachedBlankLine, (!s || s.length !== this.cols || s.getFg(0) !== e.fg || s.getBg(0) !== e.bg) && (s = r.getBlankLine(e, t), this._cachedBlankLine = s), s.isWrapped = t;
            let i = r.ybase + r.scrollTop,
                a = r.ybase + r.scrollBottom;
            if (r.scrollTop === 0) {
                let o = r.lines.isFull;
                a === r.lines.length - 1 ? o ? r.lines.recycle().copyFrom(s) : r.lines.push(s.clone()) : r.lines.splice(a + 1, 0, s.clone()), o ? this.isUserScrolling && (r.ydisp = Math.max(r.ydisp - 1, 0)) : (r.ybase++, this.isUserScrolling || r.ydisp++)
            } else {
                let o = a - i + 1;
                r.lines.shiftElements(i + 1, o - 1, -1), r.lines.set(a, s.clone())
            }
            this.isUserScrolling || (r.ydisp = r.ybase), this._onScroll.fire(r.ydisp)
        }
        scrollLines(e, t) {
            let r = this.buffer;
            if (e < 0) {
                if (r.ydisp === 0) return;
                this.isUserScrolling = !0
            } else e + r.ydisp >= r.ybase && (this.isUserScrolling = !1);
            let s = r.ydisp;
            r.ydisp = Math.max(Math.min(r.ydisp + e, r.ybase), 0), s !== r.ydisp && (t || this._onScroll.fire(r.ydisp))
        }
    };
qj = ls([ft(0, Xi)], qj);
var Th = {
        cols: 80,
        rows: 24,
        cursorBlink: !1,
        cursorStyle: "block",
        cursorWidth: 1,
        cursorInactiveStyle: "outline",
        customGlyphs: !0,
        drawBoldTextInBrightColors: !0,
        documentOverride: null,
        fastScrollModifier: "alt",
        fastScrollSensitivity: 5,
        fontFamily: "monospace",
        fontSize: 15,
        fontWeight: "normal",
        fontWeightBold: "bold",
        ignoreBracketedPasteMode: !1,
        lineHeight: 1,
        letterSpacing: 0,
        linkHandler: null,
        logLevel: "info",
        logger: null,
        scrollback: 1e3,
        scrollOnEraseInDisplay: !1,
        scrollOnUserInput: !0,
        scrollSensitivity: 1,
        screenReaderMode: !1,
        smoothScrollDuration: 0,
        macOptionIsMeta: !1,
        macOptionClickForcesSelection: !1,
        minimumContrastRatio: 1,
        disableStdin: !1,
        allowProposedApi: !1,
        allowTransparency: !1,
        tabStopWidth: 8,
        theme: {},
        reflowCursorLine: !1,
        rescaleOverlappingGlyphs: !1,
        rightClickSelectsWord: t_,
        windowOptions: {},
        windowsMode: !1,
        windowsPty: {},
        wordSeparator: " ()[]{}',\"`",
        altClickMovesCursor: !0,
        convertEol: !1,
        termName: "xterm",
        cancelEvents: !1,
        overviewRuler: {}
    },
    RQ = ["normal", "bold", "100", "200", "300", "400", "500", "600", "700", "800", "900"],
    IQ = class extends yr {
        constructor(e) {
            super(), this._onOptionChange = this._register(new tt), this.onOptionChange = this._onOptionChange.event;
            let t = {
                ...Th
            };
            for (let r in e)
                if (r in t) try {
                    let s = e[r];
                    t[r] = this._sanitizeAndValidateOption(r, s)
                } catch (s) {
                    console.error(s)
                }
            this.rawOptions = t, this.options = {
                ...t
            }, this._setupOptions(), this._register(Kn(() => {
                this.rawOptions.linkHandler = null, this.rawOptions.documentOverride = null
            }))
        }
        onSpecificOptionChange(e, t) {
            return this.onOptionChange(r => {
                r === e && t(this.rawOptions[e])
            })
        }
        onMultipleOptionChange(e, t) {
            return this.onOptionChange(r => {
                e.indexOf(r) !== -1 && t()
            })
        }
        _setupOptions() {
            let e = r => {
                    if (!(r in Th)) throw new Error(`No option with key "${r}"`);
                    return this.rawOptions[r]
                },
                t = (r, s) => {
                    if (!(r in Th)) throw new Error(`No option with key "${r}"`);
                    s = this._sanitizeAndValidateOption(r, s), this.rawOptions[r] !== s && (this.rawOptions[r] = s, this._onOptionChange.fire(r))
                };
            for (let r in this.rawOptions) {
                let s = {
                    get: e.bind(this, r),
                    set: t.bind(this, r)
                };
                Object.defineProperty(this.options, r, s)
            }
        }
        _sanitizeAndValidateOption(e, t) {
            switch (e) {
                case "cursorStyle":
                    if (t || (t = Th[e]), !FQ(t)) throw new Error(`"${t}" is not a valid value for ${e}`);
                    break;
                case "wordSeparator":
                    t || (t = Th[e]);
                    break;
                case "fontWeight":
                case "fontWeightBold":
                    if (typeof t == "number" && 1 <= t && t <= 1e3) break;
                    t = RQ.includes(t) ? t : Th[e];
                    break;
                case "cursorWidth":
                    t = Math.floor(t);
                case "lineHeight":
                case "tabStopWidth":
                    if (t < 1) throw new Error(`${e} cannot be less than 1, value: ${t}`);
                    break;
                case "minimumContrastRatio":
                    t = Math.max(1, Math.min(21, Math.round(t * 10) / 10));
                    break;
                case "scrollback":
                    if (t = Math.min(t, 4294967295), t < 0) throw new Error(`${e} cannot be less than 0, value: ${t}`);
                    break;
                case "fastScrollSensitivity":
                case "scrollSensitivity":
                    if (t <= 0) throw new Error(`${e} cannot be less than or equal to 0, value: ${t}`);
                    break;
                case "rows":
                case "cols":
                    if (!t && t !== 0) throw new Error(`${e} must be numeric, value: ${t}`);
                    break;
                case "windowsPty":
                    t = t ?? {};
                    break
            }
            return t
        }
    };

function FQ(e) {
    return e === "block" || e === "underline" || e === "bar"
}

function Fp(e, t = 5) {
    if (typeof e != "object") return e;
    let r = Array.isArray(e) ? [] : {};
    for (let s in e) r[s] = t <= 1 ? e[s] : e[s] && Fp(e[s], t - 1);
    return r
}
var q3 = Object.freeze({
        insertMode: !1
    }),
    K3 = Object.freeze({
        applicationCursorKeys: !1,
        applicationKeypad: !1,
        bracketedPasteMode: !1,
        cursorBlink: void 0,
        cursorStyle: void 0,
        origin: !1,
        reverseWraparound: !1,
        sendFocus: !1,
        synchronizedOutput: !1,
        wraparound: !0
    }),
    Kj = class extends yr {
        constructor(e, t, r) {
            super(), this._bufferService = e, this._logService = t, this._optionsService = r, this.isCursorInitialized = !1, this.isCursorHidden = !1, this._onData = this._register(new tt), this.onData = this._onData.event, this._onUserInput = this._register(new tt), this.onUserInput = this._onUserInput.event, this._onBinary = this._register(new tt), this.onBinary = this._onBinary.event, this._onRequestScrollToBottom = this._register(new tt), this.onRequestScrollToBottom = this._onRequestScrollToBottom.event, this.modes = Fp(q3), this.decPrivateModes = Fp(K3)
        }
        reset() {
            this.modes = Fp(q3), this.decPrivateModes = Fp(K3)
        }
        triggerDataEvent(e, t = !1) {
            if (this._optionsService.rawOptions.disableStdin) return;
            let r = this._bufferService.buffer;
            t && this._optionsService.rawOptions.scrollOnUserInput && r.ybase !== r.ydisp && this._onRequestScrollToBottom.fire(), t && this._onUserInput.fire(), this._logService.debug(`sending data "${e}"`), this._logService.trace("sending data (codes)", () => e.split("").map(s => s.charCodeAt(0))), this._onData.fire(e)
        }
        triggerBinaryEvent(e) {
            this._optionsService.rawOptions.disableStdin || (this._logService.debug(`sending binary "${e}"`), this._logService.trace("sending binary (codes)", () => e.split("").map(t => t.charCodeAt(0))), this._onBinary.fire(e))
        }
    };
Kj = ls([ft(0, Yi), ft(1, uF), ft(2, Xi)], Kj);
var W3 = {
    NONE: {
        events: 0,
        restrict: () => !1
    },
    X10: {
        events: 1,
        restrict: e => e.button === 4 || e.action !== 1 ? !1 : (e.ctrl = !1, e.alt = !1, e.shift = !1, !0)
    },
    VT200: {
        events: 19,
        restrict: e => e.action !== 32
    },
    DRAG: {
        events: 23,
        restrict: e => !(e.action === 32 && e.button === 3)
    },
    ANY: {
        events: 31,
        restrict: e => !0
    }
};

function O0(e, t) {
    let r = (e.ctrl ? 16 : 0) | (e.shift ? 4 : 0) | (e.alt ? 8 : 0);
    return e.button === 4 ? (r |= 64, r |= e.action) : (r |= e.button & 3, e.button & 4 && (r |= 64), e.button & 8 && (r |= 128), e.action === 32 ? r |= 32 : e.action === 0 && !t && (r |= 3)), r
}
var A0 = String.fromCharCode,
    J3 = {
        DEFAULT: e => {
            let t = [O0(e, !1) + 32, e.col + 32, e.row + 32];
            return t[0] > 255 || t[1] > 255 || t[2] > 255 ? "" : `\x1B[M${A0(t[0])}${A0(t[1])}${A0(t[2])}`
        },
        SGR: e => {
            let t = e.action === 0 && e.button !== 4 ? "m" : "M";
            return `\x1B[<${O0(e,!0)};${e.col};${e.row}${t}`
        },
        SGR_PIXELS: e => {
            let t = e.action === 0 && e.button !== 4 ? "m" : "M";
            return `\x1B[<${O0(e,!0)};${e.x};${e.y}${t}`
        }
    },
    Wj = class extends yr {
        constructor(e, t, r) {
            super(), this._bufferService = e, this._coreService = t, this._optionsService = r, this._protocols = {}, this._encodings = {}, this._activeProtocol = "", this._activeEncoding = "", this._lastEvent = null, this._wheelPartialScroll = 0, this._onProtocolChange = this._register(new tt), this.onProtocolChange = this._onProtocolChange.event;
            for (let s of Object.keys(W3)) this.addProtocol(s, W3[s]);
            for (let s of Object.keys(J3)) this.addEncoding(s, J3[s]);
            this.reset()
        }
        addProtocol(e, t) {
            this._protocols[e] = t
        }
        addEncoding(e, t) {
            this._encodings[e] = t
        }
        get activeProtocol() {
            return this._activeProtocol
        }
        get areMouseEventsActive() {
            return this._protocols[this._activeProtocol].events !== 0
        }
        set activeProtocol(e) {
            if (!this._protocols[e]) throw new Error(`unknown protocol "${e}"`);
            this._activeProtocol = e, this._onProtocolChange.fire(this._protocols[e].events)
        }
        get activeEncoding() {
            return this._activeEncoding
        }
        set activeEncoding(e) {
            if (!this._encodings[e]) throw new Error(`unknown encoding "${e}"`);
            this._activeEncoding = e
        }
        reset() {
            this.activeProtocol = "NONE", this.activeEncoding = "DEFAULT", this._lastEvent = null, this._wheelPartialScroll = 0
        }
        consumeWheelEvent(e, t, r) {
            if (e.deltaY === 0 || e.shiftKey || t === void 0 || r === void 0) return 0;
            let s = t / r,
                i = this._applyScrollModifier(e.deltaY, e);
            return e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? (i /= s + 0, Math.abs(e.deltaY) < 50 && (i *= .3), this._wheelPartialScroll += i, i = Math.floor(Math.abs(this._wheelPartialScroll)) * (this._wheelPartialScroll > 0 ? 1 : -1), this._wheelPartialScroll %= 1) : e.deltaMode === WheelEvent.DOM_DELTA_PAGE && (i *= this._bufferService.rows), i
        }
        _applyScrollModifier(e, t) {
            return t.altKey || t.ctrlKey || t.shiftKey ? e * this._optionsService.rawOptions.fastScrollSensitivity * this._optionsService.rawOptions.scrollSensitivity : e * this._optionsService.rawOptions.scrollSensitivity
        }
        triggerMouseEvent(e) {
            if (e.col < 0 || e.col >= this._bufferService.cols || e.row < 0 || e.row >= this._bufferService.rows || e.button === 4 && e.action === 32 || e.button === 3 && e.action !== 32 || e.button !== 4 && (e.action === 2 || e.action === 3) || (e.col++, e.row++, e.action === 32 && this._lastEvent && this._equalEvents(this._lastEvent, e, this._activeEncoding === "SGR_PIXELS")) || !this._protocols[this._activeProtocol].restrict(e)) return !1;
            let t = this._encodings[this._activeEncoding](e);
            return t && (this._activeEncoding === "DEFAULT" ? this._coreService.triggerBinaryEvent(t) : this._coreService.triggerDataEvent(t, !0)), this._lastEvent = e, !0
        }
        explainEvents(e) {
            return {
                down: !!(e & 1),
                up: !!(e & 2),
                drag: !!(e & 4),
                move: !!(e & 8),
                wheel: !!(e & 16)
            }
        }
        _equalEvents(e, t, r) {
            if (r) {
                if (e.x !== t.x || e.y !== t.y) return !1
            } else if (e.col !== t.col || e.row !== t.row) return !1;
            return !(e.button !== t.button || e.action !== t.action || e.ctrl !== t.ctrl || e.alt !== t.alt || e.shift !== t.shift)
        }
    };
Wj = ls([ft(0, Yi), ft(1, Gd), ft(2, Xi)], Wj);
var T0 = [
        [768, 879],
        [1155, 1158],
        [1160, 1161],
        [1425, 1469],
        [1471, 1471],
        [1473, 1474],
        [1476, 1477],
        [1479, 1479],
        [1536, 1539],
        [1552, 1557],
        [1611, 1630],
        [1648, 1648],
        [1750, 1764],
        [1767, 1768],
        [1770, 1773],
        [1807, 1807],
        [1809, 1809],
        [1840, 1866],
        [1958, 1968],
        [2027, 2035],
        [2305, 2306],
        [2364, 2364],
        [2369, 2376],
        [2381, 2381],
        [2385, 2388],
        [2402, 2403],
        [2433, 2433],
        [2492, 2492],
        [2497, 2500],
        [2509, 2509],
        [2530, 2531],
        [2561, 2562],
        [2620, 2620],
        [2625, 2626],
        [2631, 2632],
        [2635, 2637],
        [2672, 2673],
        [2689, 2690],
        [2748, 2748],
        [2753, 2757],
        [2759, 2760],
        [2765, 2765],
        [2786, 2787],
        [2817, 2817],
        [2876, 2876],
        [2879, 2879],
        [2881, 2883],
        [2893, 2893],
        [2902, 2902],
        [2946, 2946],
        [3008, 3008],
        [3021, 3021],
        [3134, 3136],
        [3142, 3144],
        [3146, 3149],
        [3157, 3158],
        [3260, 3260],
        [3263, 3263],
        [3270, 3270],
        [3276, 3277],
        [3298, 3299],
        [3393, 3395],
        [3405, 3405],
        [3530, 3530],
        [3538, 3540],
        [3542, 3542],
        [3633, 3633],
        [3636, 3642],
        [3655, 3662],
        [3761, 3761],
        [3764, 3769],
        [3771, 3772],
        [3784, 3789],
        [3864, 3865],
        [3893, 3893],
        [3895, 3895],
        [3897, 3897],
        [3953, 3966],
        [3968, 3972],
        [3974, 3975],
        [3984, 3991],
        [3993, 4028],
        [4038, 4038],
        [4141, 4144],
        [4146, 4146],
        [4150, 4151],
        [4153, 4153],
        [4184, 4185],
        [4448, 4607],
        [4959, 4959],
        [5906, 5908],
        [5938, 5940],
        [5970, 5971],
        [6002, 6003],
        [6068, 6069],
        [6071, 6077],
        [6086, 6086],
        [6089, 6099],
        [6109, 6109],
        [6155, 6157],
        [6313, 6313],
        [6432, 6434],
        [6439, 6440],
        [6450, 6450],
        [6457, 6459],
        [6679, 6680],
        [6912, 6915],
        [6964, 6964],
        [6966, 6970],
        [6972, 6972],
        [6978, 6978],
        [7019, 7027],
        [7616, 7626],
        [7678, 7679],
        [8203, 8207],
        [8234, 8238],
        [8288, 8291],
        [8298, 8303],
        [8400, 8431],
        [12330, 12335],
        [12441, 12442],
        [43014, 43014],
        [43019, 43019],
        [43045, 43046],
        [64286, 64286],
        [65024, 65039],
        [65056, 65059],
        [65279, 65279],
        [65529, 65531]
    ],
    $Q = [
        [68097, 68099],
        [68101, 68102],
        [68108, 68111],
        [68152, 68154],
        [68159, 68159],
        [119143, 119145],
        [119155, 119170],
        [119173, 119179],
        [119210, 119213],
        [119362, 119364],
        [917505, 917505],
        [917536, 917631],
        [917760, 917999]
    ],
    Hs;

function HQ(e, t) {
    let r = 0,
        s = t.length - 1,
        i;
    if (e < t[0][0] || e > t[s][1]) return !1;
    for (; s >= r;)
        if (i = r + s >> 1, e > t[i][1]) r = i + 1;
        else if (e < t[i][0]) s = i - 1;
    else return !0;
    return !1
}
