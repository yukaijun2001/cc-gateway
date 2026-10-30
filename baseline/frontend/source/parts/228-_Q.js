var _Q = class {
    constructor(e) {
        this._bufferService = e, this.isSelectAllActive = !1, this.selectionStartLength = 0
    }
    clearSelection() {
        this.selectionStart = void 0, this.selectionEnd = void 0, this.isSelectAllActive = !1, this.selectionStartLength = 0
    }
    get finalSelectionStart() {
        return this.isSelectAllActive ? [0, 0] : !this.selectionEnd || !this.selectionStart ? this.selectionStart : this.areSelectionValuesReversed() ? this.selectionEnd : this.selectionStart
    }
    get finalSelectionEnd() {
        if (this.isSelectAllActive) return [this._bufferService.cols, this._bufferService.buffer.ybase + this._bufferService.rows - 1];
        if (this.selectionStart) {
            if (!this.selectionEnd || this.areSelectionValuesReversed()) {
                let e = this.selectionStart[0] + this.selectionStartLength;
                return e > this._bufferService.cols ? e % this._bufferService.cols === 0 ? [this._bufferService.cols, this.selectionStart[1] + Math.floor(e / this._bufferService.cols) - 1] : [e % this._bufferService.cols, this.selectionStart[1] + Math.floor(e / this._bufferService.cols)] : [e, this.selectionStart[1]]
            }
            if (this.selectionStartLength && this.selectionEnd[1] === this.selectionStart[1]) {
                let e = this.selectionStart[0] + this.selectionStartLength;
                return e > this._bufferService.cols ? [e % this._bufferService.cols, this.selectionStart[1] + Math.floor(e / this._bufferService.cols)] : [Math.max(e, this.selectionEnd[0]), this.selectionEnd[1]]
            }
            return this.selectionEnd
        }
    }
    areSelectionValuesReversed() {
        let e = this.selectionStart,
            t = this.selectionEnd;
        return !e || !t ? !1 : e[1] > t[1] || e[1] === t[1] && e[0] > t[0]
    }
    handleTrim(e) {
        return this.selectionStart && (this.selectionStart[1] -= e), this.selectionEnd && (this.selectionEnd[1] -= e), this.selectionEnd && this.selectionEnd[1] < 0 ? (this.clearSelection(), !0) : (this.selectionStart && this.selectionStart[1] < 0 && (this.selectionStart[1] = 0), !1)
    }
};

function R3(e, t) {
    if (e.start.y > e.end.y) throw new Error(`Buffer range end (${e.end.x}, ${e.end.y}) cannot be before start (${e.start.x}, ${e.start.y})`);
    return t * (e.end.y - e.start.y) + (e.end.x - e.start.x + 1)
}
var E0 = 50,
    yQ = 15,
    bQ = 50,
    CQ = 500,
    wQ = " ",
    jQ = new RegExp(wQ, "g"),
    Uj = class extends yr {
        constructor(e, t, r, s, i, a, o, u, d) {
            super(), this._element = e, this._screenElement = t, this._linkifier = r, this._bufferService = s, this._coreService = i, this._mouseService = a, this._optionsService = o, this._renderService = u, this._coreBrowserService = d, this._dragScrollAmount = 0, this._enabled = !0, this._workCell = new Bl, this._mouseDownTimeStamp = 0, this._oldHasSelection = !1, this._oldSelectionStart = void 0, this._oldSelectionEnd = void 0, this._onLinuxMouseSelection = this._register(new tt), this.onLinuxMouseSelection = this._onLinuxMouseSelection.event, this._onRedrawRequest = this._register(new tt), this.onRequestRedraw = this._onRedrawRequest.event, this._onSelectionChange = this._register(new tt), this.onSelectionChange = this._onSelectionChange.event, this._onRequestScrollLines = this._register(new tt), this.onRequestScrollLines = this._onRequestScrollLines.event, this._mouseMoveListener = h => this._handleMouseMove(h), this._mouseUpListener = h => this._handleMouseUp(h), this._coreService.onUserInput(() => {
                this.hasSelection && this.clearSelection()
            }), this._trimListener = this._bufferService.buffer.lines.onTrim(h => this._handleTrim(h)), this._register(this._bufferService.buffers.onBufferActivate(h => this._handleBufferActivate(h))), this.enable(), this._model = new _Q(this._bufferService), this._activeSelectionMode = 0, this._register(Kn(() => {
                this._removeMouseDownListeners()
            })), this._register(this._bufferService.onResize(h => {
                h.rowsChanged && this.clearSelection()
            }))
        }
        reset() {
            this.clearSelection()
        }
        disable() {
            this.clearSelection(), this._enabled = !1
        }
        enable() {
            this._enabled = !0
        }
        get selectionStart() {
            return this._model.finalSelectionStart
        }
        get selectionEnd() {
            return this._model.finalSelectionEnd
        }
        get hasSelection() {
            let e = this._model.finalSelectionStart,
                t = this._model.finalSelectionEnd;
            return !e || !t ? !1 : e[0] !== t[0] || e[1] !== t[1]
        }
        get selectionText() {
            let e = this._model.finalSelectionStart,
                t = this._model.finalSelectionEnd;
            if (!e || !t) return "";
            let r = this._bufferService.buffer,
                s = [];
            if (this._activeSelectionMode === 3) {
                if (e[0] === t[0]) return "";
                let i = e[0] < t[0] ? e[0] : t[0],
                    a = e[0] < t[0] ? t[0] : e[0];
                for (let o = e[1]; o <= t[1]; o++) {
                    let u = r.translateBufferLineToString(o, !0, i, a);
                    s.push(u)
                }
            } else {
                let i = e[1] === t[1] ? t[0] : void 0;
                s.push(r.translateBufferLineToString(e[1], !0, e[0], i));
                for (let a = e[1] + 1; a <= t[1] - 1; a++) {
                    let o = r.lines.get(a),
                        u = r.translateBufferLineToString(a, !0);
                    o != null && o.isWrapped ? s[s.length - 1] += u : s.push(u)
                }
                if (e[1] !== t[1]) {
                    let a = r.lines.get(t[1]),
                        o = r.translateBufferLineToString(t[1], !0, 0, t[0]);
                    a && a.isWrapped ? s[s.length - 1] += o : s.push(o)
                }
            }
            return s.map(i => i.replace(jQ, " ")).join(MF ? `\r
` : `
`)
        }
        clearSelection() {
            this._model.clearSelection(), this._removeMouseDownListeners(), this.refresh(), this._onSelectionChange.fire()
        }
        refresh(e) {
            this._refreshAnimationFrame || (this._refreshAnimationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._refresh())), Wk && e && this.selectionText.length && this._onLinuxMouseSelection.fire(this.selectionText)
        }
        _refresh() {
            this._refreshAnimationFrame = void 0, this._onRedrawRequest.fire({
                start: this._model.finalSelectionStart,
                end: this._model.finalSelectionEnd,
                columnSelectMode: this._activeSelectionMode === 3
            })
        }
        _isClickInSelection(e) {
            let t = this._getMouseBufferCoords(e),
                r = this._model.finalSelectionStart,
                s = this._model.finalSelectionEnd;
            return !r || !s || !t ? !1 : this._areCoordsInSelection(t, r, s)
        }
        isCellInSelection(e, t) {
            let r = this._model.finalSelectionStart,
                s = this._model.finalSelectionEnd;
            return !r || !s ? !1 : this._areCoordsInSelection([e, t], r, s)
        }
        _areCoordsInSelection(e, t, r) {
            return e[1] > t[1] && e[1] < r[1] || t[1] === r[1] && e[1] === t[1] && e[0] >= t[0] && e[0] < r[0] || t[1] < r[1] && e[1] === r[1] && e[0] < r[0] || t[1] < r[1] && e[1] === t[1] && e[0] >= t[0]
        }
        _selectWordAtCursor(e, t) {
            var i, a;
            let r = (a = (i = this._linkifier.currentLink) == null ? void 0 : i.link) == null ? void 0 : a.range;
            if (r) return this._model.selectionStart = [r.start.x - 1, r.start.y - 1], this._model.selectionStartLength = R3(r, this._bufferService.cols), this._model.selectionEnd = void 0, !0;
            let s = this._getMouseBufferCoords(e);
            return s ? (this._selectWordAt(s, t), this._model.selectionEnd = void 0, !0) : !1
        }
        selectAll() {
            this._model.isSelectAllActive = !0, this.refresh(), this._onSelectionChange.fire()
        }
        selectLines(e, t) {
            this._model.clearSelection(), e = Math.max(e, 0), t = Math.min(t, this._bufferService.buffer.lines.length - 1), this._model.selectionStart = [0, e], this._model.selectionEnd = [this._bufferService.cols, t], this.refresh(), this._onSelectionChange.fire()
        }
        _handleTrim(e) {
            this._model.handleTrim(e) && this.refresh()
        }
        _getMouseBufferCoords(e) {
            let t = this._mouseService.getCoords(e, this._screenElement, this._bufferService.cols, this._bufferService.rows, !0);
            if (t) return t[0]--, t[1]--, t[1] += this._bufferService.buffer.ydisp, t
        }
        _getMouseEventScrollAmount(e) {
            let t = Kk(this._coreBrowserService.window, e, this._screenElement)[1],
                r = this._renderService.dimensions.css.canvas.height;
            return t >= 0 && t <= r ? 0 : (t > r && (t -= r), t = Math.min(Math.max(t, -E0), E0), t /= E0, t / Math.abs(t) + Math.round(t * (yQ - 1)))
        }
        shouldForceSelection(e) {
            return t_ ? e.altKey && this._optionsService.rawOptions.macOptionClickForcesSelection : e.shiftKey
        }
        handleMouseDown(e) {
            if (this._mouseDownTimeStamp = e.timeStamp, !(e.button === 2 && this.hasSelection) && e.button === 0) {
                if (!this._enabled) {
                    if (!this.shouldForceSelection(e)) return;
                    e.stopPropagation()
                }
                e.preventDefault(), this._dragScrollAmount = 0, this._enabled && e.shiftKey ? this._handleIncrementalClick(e) : e.detail === 1 ? this._handleSingleClick(e) : e.detail === 2 ? this._handleDoubleClick(e) : e.detail === 3 && this._handleTripleClick(e), this._addMouseDownListeners(), this.refresh(!0)
            }
        }
        _addMouseDownListeners() {
            this._screenElement.ownerDocument && (this._screenElement.ownerDocument.addEventListener("mousemove", this._mouseMoveListener), this._screenElement.ownerDocument.addEventListener("mouseup", this._mouseUpListener)), this._dragScrollIntervalTimer = this._coreBrowserService.window.setInterval(() => this._dragScroll(), bQ)
        }
        _removeMouseDownListeners() {
            this._screenElement.ownerDocument && (this._screenElement.ownerDocument.removeEventListener("mousemove", this._mouseMoveListener), this._screenElement.ownerDocument.removeEventListener("mouseup", this._mouseUpListener)), this._coreBrowserService.window.clearInterval(this._dragScrollIntervalTimer), this._dragScrollIntervalTimer = void 0
        }
        _handleIncrementalClick(e) {
            this._model.selectionStart && (this._model.selectionEnd = this._getMouseBufferCoords(e))
        }
        _handleSingleClick(e) {
            if (this._model.selectionStartLength = 0, this._model.isSelectAllActive = !1, this._activeSelectionMode = this.shouldColumnSelect(e) ? 3 : 0, this._model.selectionStart = this._getMouseBufferCoords(e), !this._model.selectionStart) return;
            this._model.selectionEnd = void 0;
            let t = this._bufferService.buffer.lines.get(this._model.selectionStart[1]);
            t && t.length !== this._model.selectionStart[0] && t.hasWidth(this._model.selectionStart[0]) === 0 && this._model.selectionStart[0]++
        }
        _handleDoubleClick(e) {
            this._selectWordAtCursor(e, !0) && (this._activeSelectionMode = 1)
        }
        _handleTripleClick(e) {
            let t = this._getMouseBufferCoords(e);
            t && (this._activeSelectionMode = 2, this._selectLineAt(t[1]))
        }
        shouldColumnSelect(e) {
            return e.altKey && !(t_ && this._optionsService.rawOptions.macOptionClickForcesSelection)
        }
        _handleMouseMove(e) {
            if (e.stopImmediatePropagation(), !this._model.selectionStart) return;
            let t = this._model.selectionEnd ? [this._model.selectionEnd[0], this._model.selectionEnd[1]] : null;
            if (this._model.selectionEnd = this._getMouseBufferCoords(e), !this._model.selectionEnd) {
                this.refresh(!0);
                return
            }
            this._activeSelectionMode === 2 ? this._model.selectionEnd[1] < this._model.selectionStart[1] ? this._model.selectionEnd[0] = 0 : this._model.selectionEnd[0] = this._bufferService.cols : this._activeSelectionMode === 1 && this._selectToWordAt(this._model.selectionEnd), this._dragScrollAmount = this._getMouseEventScrollAmount(e), this._activeSelectionMode !== 3 && (this._dragScrollAmount > 0 ? this._model.selectionEnd[0] = this._bufferService.cols : this._dragScrollAmount < 0 && (this._model.selectionEnd[0] = 0));
            let r = this._bufferService.buffer;
            if (this._model.selectionEnd[1] < r.lines.length) {
                let s = r.lines.get(this._model.selectionEnd[1]);
                s && s.hasWidth(this._model.selectionEnd[0]) === 0 && this._model.selectionEnd[0] < this._bufferService.cols && this._model.selectionEnd[0]++
            }(!t || t[0] !== this._model.selectionEnd[0] || t[1] !== this._model.selectionEnd[1]) && this.refresh(!0)
        }
        _dragScroll() {
            if (!(!this._model.selectionEnd || !this._model.selectionStart) && this._dragScrollAmount) {
                this._onRequestScrollLines.fire({
                    amount: this._dragScrollAmount,
                    suppressScrollEvent: !1
                });
                let e = this._bufferService.buffer;
                this._dragScrollAmount > 0 ? (this._activeSelectionMode !== 3 && (this._model.selectionEnd[0] = this._bufferService.cols), this._model.selectionEnd[1] = Math.min(e.ydisp + this._bufferService.rows, e.lines.length - 1)) : (this._activeSelectionMode !== 3 && (this._model.selectionEnd[0] = 0), this._model.selectionEnd[1] = e.ydisp), this.refresh()
            }
        }
        _handleMouseUp(e) {
            let t = e.timeStamp - this._mouseDownTimeStamp;
            if (this._removeMouseDownListeners(), this.selectionText.length <= 1 && t < CQ && e.altKey && this._optionsService.rawOptions.altClickMovesCursor) {
                if (this._bufferService.buffer.ybase === this._bufferService.buffer.ydisp) {
                    let r = this._mouseService.getCoords(e, this._element, this._bufferService.cols, this._bufferService.rows, !1);
                    if (r && r[0] !== void 0 && r[1] !== void 0) {
                        let s = fQ(r[0] - 1, r[1] - 1, this._bufferService, this._coreService.decPrivateModes.applicationCursorKeys);
                        this._coreService.triggerDataEvent(s, !0)
                    }
                }
            } else this._fireEventIfSelectionChanged()
        }
        _fireEventIfSelectionChanged() {
            let e = this._model.finalSelectionStart,
                t = this._model.finalSelectionEnd,
                r = !!e && !!t && (e[0] !== t[0] || e[1] !== t[1]);
            if (!r) {
                this._oldHasSelection && this._fireOnSelectionChange(e, t, r);
                return
            }!e || !t || (!this._oldSelectionStart || !this._oldSelectionEnd || e[0] !== this._oldSelectionStart[0] || e[1] !== this._oldSelectionStart[1] || t[0] !== this._oldSelectionEnd[0] || t[1] !== this._oldSelectionEnd[1]) && this._fireOnSelectionChange(e, t, r)
        }
        _fireOnSelectionChange(e, t, r) {
            this._oldSelectionStart = e, this._oldSelectionEnd = t, this._oldHasSelection = r, this._onSelectionChange.fire()
        }
        _handleBufferActivate(e) {
            this.clearSelection(), this._trimListener.dispose(), this._trimListener = e.activeBuffer.lines.onTrim(t => this._handleTrim(t))
        }
        _convertViewportColToCharacterIndex(e, t) {
            let r = t;
            for (let s = 0; t >= s; s++) {
                let i = e.loadCell(s, this._workCell).getChars().length;
                this._workCell.getWidth() === 0 ? r-- : i > 1 && t !== s && (r += i - 1)
            }
            return r
        }
        setSelection(e, t, r) {
            this._model.clearSelection(), this._removeMouseDownListeners(), this._model.selectionStart = [e, t], this._model.selectionStartLength = r, this.refresh(), this._fireEventIfSelectionChanged()
        }
        rightClickSelect(e) {
            this._isClickInSelection(e) || (this._selectWordAtCursor(e, !1) && this.refresh(!0), this._fireEventIfSelectionChanged())
        }
        _getWordAt(e, t, r = !0, s = !0) {
            if (e[0] >= this._bufferService.cols) return;
            let i = this._bufferService.buffer,
                a = i.lines.get(e[1]);
            if (!a) return;
            let o = i.translateBufferLineToString(e[1], !1),
                u = this._convertViewportColToCharacterIndex(a, e[0]),
                d = u,
                h = e[0] - u,
                m = 0,
                x = 0,
                g = 0,
                B = 0;
            if (o.charAt(u) === " ") {
                for (; u > 0 && o.charAt(u - 1) === " ";) u--;
                for (; d < o.length && o.charAt(d + 1) === " ";) d++
            } else {
                let y = e[0],
                    j = e[0];
                a.getWidth(y) === 0 && (m++, y--), a.getWidth(j) === 2 && (x++, j++);
                let k = a.getString(j).length;
                for (k > 1 && (B += k - 1, d += k - 1); y > 0 && u > 0 && !this._isCharWordSeparator(a.loadCell(y - 1, this._workCell));) {
                    a.loadCell(y - 1, this._workCell);
                    let D = this._workCell.getChars().length;
                    this._workCell.getWidth() === 0 ? (m++, y--) : D > 1 && (g += D - 1, u -= D - 1), u--, y--
                }
                for (; j < a.length && d + 1 < o.length && !this._isCharWordSeparator(a.loadCell(j + 1, this._workCell));) {
                    a.loadCell(j + 1, this._workCell);
                    let D = this._workCell.getChars().length;
                    this._workCell.getWidth() === 2 ? (x++, j++) : D > 1 && (B += D - 1, d += D - 1), d++, j++
                }
            }
            d++;
            let _ = u + h - m + g,
                b = Math.min(this._bufferService.cols, d - u + m + x - g - B);
            if (!(!t && o.slice(u, d).trim() === "")) {
                if (r && _ === 0 && a.getCodePoint(0) !== 32) {
                    let y = i.lines.get(e[1] - 1);
                    if (y && a.isWrapped && y.getCodePoint(this._bufferService.cols - 1) !== 32) {
                        let j = this._getWordAt([this._bufferService.cols - 1, e[1] - 1], !1, !0, !1);
                        if (j) {
                            let k = this._bufferService.cols - j.start;
                            _ -= k, b += k
                        }
                    }
                }
                if (s && _ + b === this._bufferService.cols && a.getCodePoint(this._bufferService.cols - 1) !== 32) {
                    let y = i.lines.get(e[1] + 1);
                    if (y != null && y.isWrapped && y.getCodePoint(0) !== 32) {
                        let j = this._getWordAt([0, e[1] + 1], !1, !1, !0);
                        j && (b += j.length)
                    }
                }
                return {
                    start: _,
                    length: b
                }
            }
        }
        _selectWordAt(e, t) {
            let r = this._getWordAt(e, t);
            if (r) {
                for (; r.start < 0;) r.start += this._bufferService.cols, e[1]--;
                this._model.selectionStart = [r.start, e[1]], this._model.selectionStartLength = r.length
            }
        }
        _selectToWordAt(e) {
            let t = this._getWordAt(e, !0);
            if (t) {
                let r = e[1];
                for (; t.start < 0;) t.start += this._bufferService.cols, r--;
                if (!this._model.areSelectionValuesReversed())
                    for (; t.start + t.length > this._bufferService.cols;) t.length -= this._bufferService.cols, r++;
                this._model.selectionEnd = [this._model.areSelectionValuesReversed() ? t.start : t.start + t.length, r]
            }
        }
        _isCharWordSeparator(e) {
            return e.getWidth() === 0 ? !1 : this._optionsService.rawOptions.wordSeparator.indexOf(e.getChars()) >= 0
        }
        _selectLineAt(e) {
            let t = this._bufferService.buffer.getWrappedRangeForLine(e),
                r = {
                    start: {
                        x: 0,
                        y: t.first
                    },
                    end: {
                        x: this._bufferService.cols - 1,
                        y: t.last
                    }
                };
            this._model.selectionStart = [0, t.first], this._model.selectionEnd = void 0, this._model.selectionStartLength = R3(r, this._bufferService.cols)
        }
    };
Uj = ls([ft(3, Yi), ft(4, Gd), ft(5, Fk), ft(6, Xi), ft(7, xc), ft(8, pc)], Uj);
