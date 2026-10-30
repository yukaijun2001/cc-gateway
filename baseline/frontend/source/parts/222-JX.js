var JX = class {
        constructor(e, t) {
            this._flat = new Float32Array(256), this._font = "", this._fontSize = 0, this._weight = "normal", this._weightBold = "bold", this._measureElements = [], this._container = e.createElement("div"), this._container.classList.add("xterm-width-cache-measure-container"), this._container.setAttribute("aria-hidden", "true"), this._container.style.whiteSpace = "pre", this._container.style.fontKerning = "none";
            let r = e.createElement("span");
            r.classList.add("xterm-char-measure-element");
            let s = e.createElement("span");
            s.classList.add("xterm-char-measure-element"), s.style.fontWeight = "bold";
            let i = e.createElement("span");
            i.classList.add("xterm-char-measure-element"), i.style.fontStyle = "italic";
            let a = e.createElement("span");
            a.classList.add("xterm-char-measure-element"), a.style.fontWeight = "bold", a.style.fontStyle = "italic", this._measureElements = [r, s, i, a], this._container.appendChild(r), this._container.appendChild(s), this._container.appendChild(i), this._container.appendChild(a), t.appendChild(this._container), this.clear()
        }
        dispose() {
            this._container.remove(), this._measureElements.length = 0, this._holey = void 0
        }
        clear() {
            this._flat.fill(-9999), this._holey = new Map
        }
        setFont(e, t, r, s) {
            e === this._font && t === this._fontSize && r === this._weight && s === this._weightBold || (this._font = e, this._fontSize = t, this._weight = r, this._weightBold = s, this._container.style.fontFamily = this._font, this._container.style.fontSize = `${this._fontSize}px`, this._measureElements[0].style.fontWeight = `${r}`, this._measureElements[1].style.fontWeight = `${s}`, this._measureElements[2].style.fontWeight = `${r}`, this._measureElements[3].style.fontWeight = `${s}`, this.clear())
        }
        get(e, t, r) {
            let s = 0;
            if (!t && !r && e.length === 1 && (s = e.charCodeAt(0)) < 256) {
                if (this._flat[s] !== -9999) return this._flat[s];
                let o = this._measure(e, 0);
                return o > 0 && (this._flat[s] = o), o
            }
            let i = e;
            t && (i += "B"), r && (i += "I");
            let a = this._holey.get(i);
            if (a === void 0) {
                let o = 0;
                t && (o |= 1), r && (o |= 2), a = this._measure(e, o), a > 0 && this._holey.set(i, a)
            }
            return a
        }
        _measure(e, t) {
            let r = this._measureElements[t];
            return r.textContent = e.repeat(32), r.offsetWidth / 32
        }
    },
    VX = class {
        constructor() {
            this.clear()
        }
        clear() {
            this.hasSelection = !1, this.columnSelectMode = !1, this.viewportStartRow = 0, this.viewportEndRow = 0, this.viewportCappedStartRow = 0, this.viewportCappedEndRow = 0, this.startCol = 0, this.endCol = 0, this.selectionStart = void 0, this.selectionEnd = void 0
        }
        update(e, t, r, s = !1) {
            if (this.selectionStart = t, this.selectionEnd = r, !t || !r || t[0] === r[0] && t[1] === r[1]) {
                this.clear();
                return
            }
            let i = e.buffers.active.ydisp,
                a = t[1] - i,
                o = r[1] - i,
                u = Math.max(a, 0),
                d = Math.min(o, e.rows - 1);
            if (u >= e.rows || d < 0) {
                this.clear();
                return
            }
            this.hasSelection = !0, this.columnSelectMode = s, this.viewportStartRow = a, this.viewportEndRow = o, this.viewportCappedStartRow = u, this.viewportCappedEndRow = d, this.startCol = t[0], this.endCol = r[0]
        }
        isCellSelected(e, t, r) {
            return this.hasSelection ? (r -= e.buffer.active.viewportY, this.columnSelectMode ? this.startCol <= this.endCol ? t >= this.startCol && r >= this.viewportCappedStartRow && t < this.endCol && r <= this.viewportCappedEndRow : t < this.startCol && r >= this.viewportCappedStartRow && t >= this.endCol && r <= this.viewportCappedEndRow : r > this.viewportStartRow && r < this.viewportEndRow || this.viewportStartRow === this.viewportEndRow && r === this.viewportStartRow && t >= this.startCol && t < this.endCol || this.viewportStartRow < this.viewportEndRow && r === this.viewportEndRow && t < this.endCol || this.viewportStartRow < this.viewportEndRow && r === this.viewportStartRow && t >= this.startCol) : !1
        }
    };

function YX() {
    return new VX
}
var N0 = "xterm-dom-renderer-owner-",
    al = "xterm-rows",
    Mv = "xterm-fg-",
    L3 = "xterm-bg-",
    Jm = "xterm-focus",
    Lv = "xterm-selection",
    XX = 1,
    Ij = class extends yr {
        constructor(e, t, r, s, i, a, o, u, d, h, m, x, g, B) {
            super(), this._terminal = e, this._document = t, this._element = r, this._screenElement = s, this._viewportElement = i, this._helperContainer = a, this._linkifier2 = o, this._charSizeService = d, this._optionsService = h, this._bufferService = m, this._coreService = x, this._coreBrowserService = g, this._themeService = B, this._terminalClass = XX++, this._rowElements = [], this._selectionRenderModel = YX(), this.onRequestRedraw = this._register(new tt).event, this._rowContainer = this._document.createElement("div"), this._rowContainer.classList.add(al), this._rowContainer.style.lineHeight = "normal", this._rowContainer.setAttribute("aria-hidden", "true"), this._refreshRowElements(this._bufferService.cols, this._bufferService.rows), this._selectionContainer = this._document.createElement("div"), this._selectionContainer.classList.add(Lv), this._selectionContainer.setAttribute("aria-hidden", "true"), this.dimensions = WX(), this._updateDimensions(), this._register(this._optionsService.onOptionChange(() => this._handleOptionsChanged())), this._register(this._themeService.onChangeColors(_ => this._injectCss(_))), this._injectCss(this._themeService.colors), this._rowFactory = u.createInstance(Rj, document), this._element.classList.add(N0 + this._terminalClass), this._screenElement.appendChild(this._rowContainer), this._screenElement.appendChild(this._selectionContainer), this._register(this._linkifier2.onShowLinkUnderline(_ => this._handleLinkHover(_))), this._register(this._linkifier2.onHideLinkUnderline(_ => this._handleLinkLeave(_))), this._register(Kn(() => {
                this._element.classList.remove(N0 + this._terminalClass), this._rowContainer.remove(), this._selectionContainer.remove(), this._widthCache.dispose(), this._themeStyleElement.remove(), this._dimensionsStyleElement.remove()
            })), this._widthCache = new JX(this._document, this._helperContainer), this._widthCache.setFont(this._optionsService.rawOptions.fontFamily, this._optionsService.rawOptions.fontSize, this._optionsService.rawOptions.fontWeight, this._optionsService.rawOptions.fontWeightBold), this._setDefaultSpacing()
        }
        _updateDimensions() {
            let e = this._coreBrowserService.dpr;
            this.dimensions.device.char.width = this._charSizeService.width * e, this.dimensions.device.char.height = Math.ceil(this._charSizeService.height * e), this.dimensions.device.cell.width = this.dimensions.device.char.width + Math.round(this._optionsService.rawOptions.letterSpacing), this.dimensions.device.cell.height = Math.floor(this.dimensions.device.char.height * this._optionsService.rawOptions.lineHeight), this.dimensions.device.char.left = 0, this.dimensions.device.char.top = 0, this.dimensions.device.canvas.width = this.dimensions.device.cell.width * this._bufferService.cols, this.dimensions.device.canvas.height = this.dimensions.device.cell.height * this._bufferService.rows, this.dimensions.css.canvas.width = Math.round(this.dimensions.device.canvas.width / e), this.dimensions.css.canvas.height = Math.round(this.dimensions.device.canvas.height / e), this.dimensions.css.cell.width = this.dimensions.css.canvas.width / this._bufferService.cols, this.dimensions.css.cell.height = this.dimensions.css.canvas.height / this._bufferService.rows;
            for (let r of this._rowElements) r.style.width = `${this.dimensions.css.canvas.width}px`, r.style.height = `${this.dimensions.css.cell.height}px`, r.style.lineHeight = `${this.dimensions.css.cell.height}px`, r.style.overflow = "hidden";
            this._dimensionsStyleElement || (this._dimensionsStyleElement = this._document.createElement("style"), this._screenElement.appendChild(this._dimensionsStyleElement));
            let t = `${this._terminalSelector} .${al} span { display: inline-block; height: 100%; vertical-align: top;}`;
            this._dimensionsStyleElement.textContent = t, this._selectionContainer.style.height = this._viewportElement.style.height, this._screenElement.style.width = `${this.dimensions.css.canvas.width}px`, this._screenElement.style.height = `${this.dimensions.css.canvas.height}px`
        }
        _injectCss(e) {
            this._themeStyleElement || (this._themeStyleElement = this._document.createElement("style"), this._screenElement.appendChild(this._themeStyleElement));
            let t = `${this._terminalSelector} .${al} { pointer-events: none; color: ${e.foreground.css}; font-family: ${this._optionsService.rawOptions.fontFamily}; font-size: ${this._optionsService.rawOptions.fontSize}px; font-kerning: none; white-space: pre}`;
            t += `${this._terminalSelector} .${al} .xterm-dim { color: ${Pn.multiplyOpacity(e.foreground,.5).css};}`, t += `${this._terminalSelector} span:not(.xterm-bold) { font-weight: ${this._optionsService.rawOptions.fontWeight};}${this._terminalSelector} span.xterm-bold { font-weight: ${this._optionsService.rawOptions.fontWeightBold};}${this._terminalSelector} span.xterm-italic { font-style: italic;}`;
            let r = `blink_underline_${this._terminalClass}`,
                s = `blink_bar_${this._terminalClass}`,
                i = `blink_block_${this._terminalClass}`;
            t += `@keyframes ${r} { 50% {  border-bottom-style: hidden; }}`, t += `@keyframes ${s} { 50% {  box-shadow: none; }}`, t += `@keyframes ${i} { 0% {  background-color: ${e.cursor.css};  color: ${e.cursorAccent.css}; } 50% {  background-color: inherit;  color: ${e.cursor.css}; }}`, t += `${this._terminalSelector} .${al}.${Jm} .xterm-cursor.xterm-cursor-blink.xterm-cursor-underline { animation: ${r} 1s step-end infinite;}${this._terminalSelector} .${al}.${Jm} .xterm-cursor.xterm-cursor-blink.xterm-cursor-bar { animation: ${s} 1s step-end infinite;}${this._terminalSelector} .${al}.${Jm} .xterm-cursor.xterm-cursor-blink.xterm-cursor-block { animation: ${i} 1s step-end infinite;}${this._terminalSelector} .${al} .xterm-cursor.xterm-cursor-block { background-color: ${e.cursor.css}; color: ${e.cursorAccent.css};}${this._terminalSelector} .${al} .xterm-cursor.xterm-cursor-block:not(.xterm-cursor-blink) { background-color: ${e.cursor.css} !important; color: ${e.cursorAccent.css} !important;}${this._terminalSelector} .${al} .xterm-cursor.xterm-cursor-outline { outline: 1px solid ${e.cursor.css}; outline-offset: -1px;}${this._terminalSelector} .${al} .xterm-cursor.xterm-cursor-bar { box-shadow: ${this._optionsService.rawOptions.cursorWidth}px 0 0 ${e.cursor.css} inset;}${this._terminalSelector} .${al} .xterm-cursor.xterm-cursor-underline { border-bottom: 1px ${e.cursor.css}; border-bottom-style: solid; height: calc(100% - 1px);}`, t += `${this._terminalSelector} .${Lv} { position: absolute; top: 0; left: 0; z-index: 1; pointer-events: none;}${this._terminalSelector}.focus .${Lv} div { position: absolute; background-color: ${e.selectionBackgroundOpaque.css};}${this._terminalSelector} .${Lv} div { position: absolute; background-color: ${e.selectionInactiveBackgroundOpaque.css};}`;
            for (let [a, o] of e.ansi.entries()) t += `${this._terminalSelector} .${Mv}${a} { color: ${o.css}; }${this._terminalSelector} .${Mv}${a}.xterm-dim { color: ${Pn.multiplyOpacity(o,.5).css}; }${this._terminalSelector} .${L3}${a} { background-color: ${o.css}; }`;
            t += `${this._terminalSelector} .${Mv}257 { color: ${Pn.opaque(e.background).css}; }${this._terminalSelector} .${Mv}257.xterm-dim { color: ${Pn.multiplyOpacity(Pn.opaque(e.background),.5).css}; }${this._terminalSelector} .${L3}257 { background-color: ${e.foreground.css}; }`, this._themeStyleElement.textContent = t
        }
        _setDefaultSpacing() {
            let e = this.dimensions.css.cell.width - this._widthCache.get("W", !1, !1);
            this._rowContainer.style.letterSpacing = `${e}px`, this._rowFactory.defaultSpacing = e
        }
        handleDevicePixelRatioChange() {
            this._updateDimensions(), this._widthCache.clear(), this._setDefaultSpacing()
        }
        _refreshRowElements(e, t) {
            for (let r = this._rowElements.length; r <= t; r++) {
                let s = this._document.createElement("div");
                this._rowContainer.appendChild(s), this._rowElements.push(s)
            }
            for (; this._rowElements.length > t;) this._rowContainer.removeChild(this._rowElements.pop())
        }
        handleResize(e, t) {
            this._refreshRowElements(e, t), this._updateDimensions(), this.handleSelectionChanged(this._selectionRenderModel.selectionStart, this._selectionRenderModel.selectionEnd, this._selectionRenderModel.columnSelectMode)
        }
        handleCharSizeChanged() {
            this._updateDimensions(), this._widthCache.clear(), this._setDefaultSpacing()
        }
        handleBlur() {
            this._rowContainer.classList.remove(Jm), this.renderRows(0, this._bufferService.rows - 1)
        }
        handleFocus() {
            this._rowContainer.classList.add(Jm), this.renderRows(this._bufferService.buffer.y, this._bufferService.buffer.y)
        }
        handleSelectionChanged(e, t, r) {
            if (this._selectionContainer.replaceChildren(), this._rowFactory.handleSelectionChanged(e, t, r), this.renderRows(0, this._bufferService.rows - 1), !e || !t || (this._selectionRenderModel.update(this._terminal, e, t, r), !this._selectionRenderModel.hasSelection)) return;
            let s = this._selectionRenderModel.viewportStartRow,
                i = this._selectionRenderModel.viewportEndRow,
                a = this._selectionRenderModel.viewportCappedStartRow,
                o = this._selectionRenderModel.viewportCappedEndRow,
                u = this._document.createDocumentFragment();
            if (r) {
                let d = e[0] > t[0];
                u.appendChild(this._createSelectionElement(a, d ? t[0] : e[0], d ? e[0] : t[0], o - a + 1))
            } else {
                let d = s === a ? e[0] : 0,
                    h = a === i ? t[0] : this._bufferService.cols;
                u.appendChild(this._createSelectionElement(a, d, h));
                let m = o - a - 1;
                if (u.appendChild(this._createSelectionElement(a + 1, 0, this._bufferService.cols, m)), a !== o) {
                    let x = i === o ? t[0] : this._bufferService.cols;
                    u.appendChild(this._createSelectionElement(o, 0, x))
                }
            }
            this._selectionContainer.appendChild(u)
        }
        _createSelectionElement(e, t, r, s = 1) {
            let i = this._document.createElement("div"),
                a = t * this.dimensions.css.cell.width,
                o = this.dimensions.css.cell.width * (r - t);
            return a + o > this.dimensions.css.canvas.width && (o = this.dimensions.css.canvas.width - a), i.style.height = `${s*this.dimensions.css.cell.height}px`, i.style.top = `${e*this.dimensions.css.cell.height}px`, i.style.left = `${a}px`, i.style.width = `${o}px`, i
        }
        handleCursorMove() {}
        _handleOptionsChanged() {
            this._updateDimensions(), this._injectCss(this._themeService.colors), this._widthCache.setFont(this._optionsService.rawOptions.fontFamily, this._optionsService.rawOptions.fontSize, this._optionsService.rawOptions.fontWeight, this._optionsService.rawOptions.fontWeightBold), this._setDefaultSpacing()
        }
        clear() {
            for (let e of this._rowElements) e.replaceChildren()
        }
        renderRows(e, t) {
            let r = this._bufferService.buffer,
                s = r.ybase + r.y,
                i = Math.min(r.x, this._bufferService.cols - 1),
                a = this._coreService.decPrivateModes.cursorBlink ?? this._optionsService.rawOptions.cursorBlink,
                o = this._coreService.decPrivateModes.cursorStyle ?? this._optionsService.rawOptions.cursorStyle,
                u = this._optionsService.rawOptions.cursorInactiveStyle;
            for (let d = e; d <= t; d++) {
                let h = d + r.ydisp,
                    m = this._rowElements[d],
                    x = r.lines.get(h);
                if (!m || !x) break;
                m.replaceChildren(...this._rowFactory.createRow(x, h, h === s, o, u, i, a, this.dimensions.css.cell.width, this._widthCache, -1, -1))
            }
        }
        get _terminalSelector() {
            return `.${N0}${this._terminalClass}`
        }
        _handleLinkHover(e) {
            this._setCellUnderline(e.x1, e.x2, e.y1, e.y2, e.cols, !0)
        }
        _handleLinkLeave(e) {
            this._setCellUnderline(e.x1, e.x2, e.y1, e.y2, e.cols, !1)
        }
        _setCellUnderline(e, t, r, s, i, a) {
            r < 0 && (e = 0), s < 0 && (t = 0);
            let o = this._bufferService.rows - 1;
            r = Math.max(Math.min(r, o), 0), s = Math.max(Math.min(s, o), 0), i = Math.min(i, this._bufferService.cols);
            let u = this._bufferService.buffer,
                d = u.ybase + u.y,
                h = Math.min(u.x, i - 1),
                m = this._optionsService.rawOptions.cursorBlink,
                x = this._optionsService.rawOptions.cursorStyle,
                g = this._optionsService.rawOptions.cursorInactiveStyle;
            for (let B = r; B <= s; ++B) {
                let _ = B + u.ydisp,
                    b = this._rowElements[B],
                    y = u.lines.get(_);
                if (!b || !y) break;
                b.replaceChildren(...this._rowFactory.createRow(y, _, _ === d, x, g, h, m, this.dimensions.css.cell.width, this._widthCache, a ? B === r ? e : 0 : -1, a ? (B === s ? t : i) - 1 : -1))
            }
        }
    };
Ij = ls([ft(7, Ik), ft(8, By), ft(9, Xi), ft(10, Yi), ft(11, Gd), ft(12, pc), ft(13, Mf)], Ij);
