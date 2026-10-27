function aZ(e, t, r, s) {
    var o;
    let i = {
            type: 0,
            cancel: !1,
            key: void 0
        },
        a = (e.shiftKey ? 1 : 0) | (e.altKey ? 2 : 0) | (e.ctrlKey ? 4 : 0) | (e.metaKey ? 8 : 0);
    switch (e.keyCode) {
        case 0:
            e.key === "UIKeyInputUpArrow" ? t ? i.key = ze.ESC + "OA" : i.key = ze.ESC + "[A" : e.key === "UIKeyInputLeftArrow" ? t ? i.key = ze.ESC + "OD" : i.key = ze.ESC + "[D" : e.key === "UIKeyInputRightArrow" ? t ? i.key = ze.ESC + "OC" : i.key = ze.ESC + "[C" : e.key === "UIKeyInputDownArrow" && (t ? i.key = ze.ESC + "OB" : i.key = ze.ESC + "[B");
            break;
        case 8:
            i.key = e.ctrlKey ? "\b" : ze.DEL, e.altKey && (i.key = ze.ESC + i.key);
            break;
        case 9:
            if (e.shiftKey) {
                i.key = ze.ESC + "[Z";
                break
            }
            i.key = ze.HT, i.cancel = !0;
            break;
        case 13:
            i.key = e.altKey ? ze.ESC + ze.CR : ze.CR, i.cancel = !0;
            break;
        case 27:
            i.key = ze.ESC, e.altKey && (i.key = ze.ESC + ze.ESC), i.cancel = !0;
            break;
        case 37:
            if (e.metaKey) break;
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "D" : t ? i.key = ze.ESC + "OD" : i.key = ze.ESC + "[D";
            break;
        case 39:
            if (e.metaKey) break;
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "C" : t ? i.key = ze.ESC + "OC" : i.key = ze.ESC + "[C";
            break;
        case 38:
            if (e.metaKey) break;
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "A" : t ? i.key = ze.ESC + "OA" : i.key = ze.ESC + "[A";
            break;
        case 40:
            if (e.metaKey) break;
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "B" : t ? i.key = ze.ESC + "OB" : i.key = ze.ESC + "[B";
            break;
        case 45:
            !e.shiftKey && !e.ctrlKey && (i.key = ze.ESC + "[2~");
            break;
        case 46:
            a ? i.key = ze.ESC + "[3;" + (a + 1) + "~" : i.key = ze.ESC + "[3~";
            break;
        case 36:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "H" : t ? i.key = ze.ESC + "OH" : i.key = ze.ESC + "[H";
            break;
        case 35:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "F" : t ? i.key = ze.ESC + "OF" : i.key = ze.ESC + "[F";
            break;
        case 33:
            e.shiftKey ? i.type = 2 : e.ctrlKey ? i.key = ze.ESC + "[5;" + (a + 1) + "~" : i.key = ze.ESC + "[5~";
            break;
        case 34:
            e.shiftKey ? i.type = 3 : e.ctrlKey ? i.key = ze.ESC + "[6;" + (a + 1) + "~" : i.key = ze.ESC + "[6~";
            break;
        case 112:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "P" : i.key = ze.ESC + "OP";
            break;
        case 113:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "Q" : i.key = ze.ESC + "OQ";
            break;
        case 114:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "R" : i.key = ze.ESC + "OR";
            break;
        case 115:
            a ? i.key = ze.ESC + "[1;" + (a + 1) + "S" : i.key = ze.ESC + "OS";
            break;
        case 116:
            a ? i.key = ze.ESC + "[15;" + (a + 1) + "~" : i.key = ze.ESC + "[15~";
            break;
        case 117:
            a ? i.key = ze.ESC + "[17;" + (a + 1) + "~" : i.key = ze.ESC + "[17~";
            break;
        case 118:
            a ? i.key = ze.ESC + "[18;" + (a + 1) + "~" : i.key = ze.ESC + "[18~";
            break;
        case 119:
            a ? i.key = ze.ESC + "[19;" + (a + 1) + "~" : i.key = ze.ESC + "[19~";
            break;
        case 120:
            a ? i.key = ze.ESC + "[20;" + (a + 1) + "~" : i.key = ze.ESC + "[20~";
            break;
        case 121:
            a ? i.key = ze.ESC + "[21;" + (a + 1) + "~" : i.key = ze.ESC + "[21~";
            break;
        case 122:
            a ? i.key = ze.ESC + "[23;" + (a + 1) + "~" : i.key = ze.ESC + "[23~";
            break;
        case 123:
            a ? i.key = ze.ESC + "[24;" + (a + 1) + "~" : i.key = ze.ESC + "[24~";
            break;
        default:
            if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) e.keyCode >= 65 && e.keyCode <= 90 ? i.key = String.fromCharCode(e.keyCode - 64) : e.keyCode === 32 ? i.key = ze.NUL : e.keyCode >= 51 && e.keyCode <= 55 ? i.key = String.fromCharCode(e.keyCode - 51 + 27) : e.keyCode === 56 ? i.key = ze.DEL : e.keyCode === 219 ? i.key = ze.ESC : e.keyCode === 220 ? i.key = ze.FS : e.keyCode === 221 && (i.key = ze.GS);
            else if ((!r || s) && e.altKey && !e.metaKey) {
                let u = (o = iZ[e.keyCode]) == null ? void 0 : o[e.shiftKey ? 1 : 0];
                if (u) i.key = ze.ESC + u;
                else if (e.keyCode >= 65 && e.keyCode <= 90) {
                    let d = e.ctrlKey ? e.keyCode - 64 : e.keyCode + 32,
                        h = String.fromCharCode(d);
                    e.shiftKey && (h = h.toUpperCase()), i.key = ze.ESC + h
                } else if (e.keyCode === 32) i.key = ze.ESC + (e.ctrlKey ? ze.NUL : " ");
                else if (e.key === "Dead" && e.code.startsWith("Key")) {
                    let d = e.code.slice(3, 4);
                    e.shiftKey || (d = d.toLowerCase()), i.key = ze.ESC + d, i.cancel = !0
                }
            } else r && !e.altKey && !e.ctrlKey && !e.shiftKey && e.metaKey ? e.keyCode === 65 && (i.type = 1) : e.key && !e.ctrlKey && !e.altKey && !e.metaKey && e.keyCode >= 48 && e.key.length === 1 ? i.key = e.key : e.key && e.ctrlKey && (e.key === "_" && (i.key = ze.US), e.key === "@" && (i.key = ze.NUL));
            break
    }
    return i
}
var hs = 0,
    lZ = class {
        constructor(e) {
            this._getKey = e, this._array = [], this._insertedValues = [], this._flushInsertedTask = new r_, this._isFlushingInserted = !1, this._deletedIndices = [], this._flushDeletedTask = new r_, this._isFlushingDeleted = !1
        }
        clear() {
            this._array.length = 0, this._insertedValues.length = 0, this._flushInsertedTask.clear(), this._isFlushingInserted = !1, this._deletedIndices.length = 0, this._flushDeletedTask.clear(), this._isFlushingDeleted = !1
        }
        insert(e) {
            this._flushCleanupDeleted(), this._insertedValues.length === 0 && this._flushInsertedTask.enqueue(() => this._flushInserted()), this._insertedValues.push(e)
        }
        _flushInserted() {
            let e = this._insertedValues.sort((i, a) => this._getKey(i) - this._getKey(a)),
                t = 0,
                r = 0,
                s = new Array(this._array.length + this._insertedValues.length);
            for (let i = 0; i < s.length; i++) r >= this._array.length || this._getKey(e[t]) <= this._getKey(this._array[r]) ? (s[i] = e[t], t++) : s[i] = this._array[r++];
            this._array = s, this._insertedValues.length = 0
        }
        _flushCleanupInserted() {
            !this._isFlushingInserted && this._insertedValues.length > 0 && this._flushInsertedTask.flush()
        }
        delete(e) {
            if (this._flushCleanupInserted(), this._array.length === 0) return !1;
            let t = this._getKey(e);
            if (t === void 0 || (hs = this._search(t), hs === -1) || this._getKey(this._array[hs]) !== t) return !1;
            do
                if (this._array[hs] === e) return this._deletedIndices.length === 0 && this._flushDeletedTask.enqueue(() => this._flushDeleted()), this._deletedIndices.push(hs), !0; while (++hs < this._array.length && this._getKey(this._array[hs]) === t);
            return !1
        }
        _flushDeleted() {
            this._isFlushingDeleted = !0;
            let e = this._deletedIndices.sort((i, a) => i - a),
                t = 0,
                r = new Array(this._array.length - e.length),
                s = 0;
            for (let i = 0; i < this._array.length; i++) e[t] === i ? t++ : r[s++] = this._array[i];
            this._array = r, this._deletedIndices.length = 0, this._isFlushingDeleted = !1
        }
        _flushCleanupDeleted() {
            !this._isFlushingDeleted && this._deletedIndices.length > 0 && this._flushDeletedTask.flush()
        }* getKeyIterator(e) {
            if (this._flushCleanupInserted(), this._flushCleanupDeleted(), this._array.length !== 0 && (hs = this._search(e), !(hs < 0 || hs >= this._array.length) && this._getKey(this._array[hs]) === e))
                do yield this._array[hs]; while (++hs < this._array.length && this._getKey(this._array[hs]) === e)
        }
        forEachByKey(e, t) {
            if (this._flushCleanupInserted(), this._flushCleanupDeleted(), this._array.length !== 0 && (hs = this._search(e), !(hs < 0 || hs >= this._array.length) && this._getKey(this._array[hs]) === e))
                do t(this._array[hs]); while (++hs < this._array.length && this._getKey(this._array[hs]) === e)
        }
        values() {
            return this._flushCleanupInserted(), this._flushCleanupDeleted(), [...this._array].values()
        }
        _search(e) {
            let t = 0,
                r = this._array.length - 1;
            for (; r >= t;) {
                let s = t + r >> 1,
                    i = this._getKey(this._array[s]);
                if (i > e) r = s - 1;
                else if (i < e) t = s + 1;
                else {
                    for (; s > 0 && this._getKey(this._array[s - 1]) === e;) s--;
                    return s
                }
            }
            return t
        }
    },
    M0 = 0,
    iT = 0,
    oZ = class extends yr {
        constructor() {
            super(), this._decorations = new lZ(e => e == null ? void 0 : e.marker.line), this._onDecorationRegistered = this._register(new tt), this.onDecorationRegistered = this._onDecorationRegistered.event, this._onDecorationRemoved = this._register(new tt), this.onDecorationRemoved = this._onDecorationRemoved.event, this._register(Kn(() => this.reset()))
        }
        get decorations() {
            return this._decorations.values()
        }
        registerDecoration(e) {
            if (e.marker.isDisposed) return;
            let t = new cZ(e);
            if (t) {
                let r = t.marker.onDispose(() => t.dispose()),
                    s = t.onDispose(() => {
                        s.dispose(), t && (this._decorations.delete(t) && this._onDecorationRemoved.fire(t), r.dispose())
                    });
                this._decorations.insert(t), this._onDecorationRegistered.fire(t)
            }
            return t
        }
        reset() {
            for (let e of this._decorations.values()) e.dispose();
            this._decorations.clear()
        }* getDecorationsAtCell(e, t, r) {
            let s = 0,
                i = 0;
            for (let a of this._decorations.getKeyIterator(t)) s = a.options.x ?? 0, i = s + (a.options.width ?? 1), e >= s && e < i && (!r || (a.options.layer ?? "bottom") === r) && (yield a)
        }
        forEachDecorationAtCell(e, t, r, s) {
            this._decorations.forEachByKey(t, i => {
                M0 = i.options.x ?? 0, iT = M0 + (i.options.width ?? 1), e >= M0 && e < iT && (!r || (i.options.layer ?? "bottom") === r) && s(i)
            })
        }
    },
    cZ = class extends Cu {
        constructor(e) {
            super(), this.options = e, this.onRenderEmitter = this.add(new tt), this.onRender = this.onRenderEmitter.event, this._onDispose = this.add(new tt), this.onDispose = this._onDispose.event, this._cachedBg = null, this._cachedFg = null, this.marker = e.marker, this.options.overviewRulerOptions && !this.options.overviewRulerOptions.position && (this.options.overviewRulerOptions.position = "full")
        }
        get backgroundColorRGB() {
            return this._cachedBg === null && (this.options.backgroundColor ? this._cachedBg = Jn.toColor(this.options.backgroundColor) : this._cachedBg = void 0), this._cachedBg
        }
        get foregroundColorRGB() {
            return this._cachedFg === null && (this.options.foregroundColor ? this._cachedFg = Jn.toColor(this.options.foregroundColor) : this._cachedFg = void 0), this._cachedFg
        }
        dispose() {
            this._onDispose.fire(), super.dispose()
        }
    },
    uZ = 1e3,
    dZ = class {
        constructor(e, t = uZ) {
            this._renderCallback = e, this._debounceThresholdMS = t, this._lastRefreshMs = 0, this._additionalRefreshRequested = !1
        }
        dispose() {
            this._refreshTimeoutID && clearTimeout(this._refreshTimeoutID)
        }
        refresh(e, t, r) {
            this._rowCount = r, e = e !== void 0 ? e : 0, t = t !== void 0 ? t : this._rowCount - 1, this._rowStart = this._rowStart !== void 0 ? Math.min(this._rowStart, e) : e, this._rowEnd = this._rowEnd !== void 0 ? Math.max(this._rowEnd, t) : t;
            let s = performance.now();
            if (s - this._lastRefreshMs >= this._debounceThresholdMS) this._lastRefreshMs = s, this._innerRefresh();
            else if (!this._additionalRefreshRequested) {
                let i = s - this._lastRefreshMs,
                    a = this._debounceThresholdMS - i;
                this._additionalRefreshRequested = !0, this._refreshTimeoutID = window.setTimeout(() => {
                    this._lastRefreshMs = performance.now(), this._innerRefresh(), this._additionalRefreshRequested = !1, this._refreshTimeoutID = void 0
                }, a)
            }
        }
        _innerRefresh() {
            if (this._rowStart === void 0 || this._rowEnd === void 0 || this._rowCount === void 0) return;
            let e = Math.max(this._rowStart, 0),
                t = Math.min(this._rowEnd, this._rowCount - 1);
            this._rowStart = void 0, this._rowEnd = void 0, this._renderCallback(e, t)
        }
    },
    aT = 20,
    n_ = class extends yr {
        constructor(e, t, r, s) {
            super(), this._terminal = e, this._coreBrowserService = r, this._renderService = s, this._rowColumns = new WeakMap, this._liveRegionLineCount = 0, this._charsToConsume = [], this._charsToAnnounce = "";
            let i = this._coreBrowserService.mainDocument;
            this._accessibilityContainer = i.createElement("div"), this._accessibilityContainer.classList.add("xterm-accessibility"), this._rowContainer = i.createElement("div"), this._rowContainer.setAttribute("role", "list"), this._rowContainer.classList.add("xterm-accessibility-tree"), this._rowElements = [];
            for (let a = 0; a < this._terminal.rows; a++) this._rowElements[a] = this._createAccessibilityTreeNode(), this._rowContainer.appendChild(this._rowElements[a]);
            if (this._topBoundaryFocusListener = a => this._handleBoundaryFocus(a, 0), this._bottomBoundaryFocusListener = a => this._handleBoundaryFocus(a, 1), this._rowElements[0].addEventListener("focus", this._topBoundaryFocusListener), this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._accessibilityContainer.appendChild(this._rowContainer), this._liveRegion = i.createElement("div"), this._liveRegion.classList.add("live-region"), this._liveRegion.setAttribute("aria-live", "assertive"), this._accessibilityContainer.appendChild(this._liveRegion), this._liveRegionDebouncer = this._register(new dZ(this._renderRows.bind(this))), !this._terminal.element) throw new Error("Cannot enable accessibility before Terminal.open");
            this._terminal.element.insertAdjacentElement("afterbegin", this._accessibilityContainer), this._register(this._terminal.onResize(a => this._handleResize(a.rows))), this._register(this._terminal.onRender(a => this._refreshRows(a.start, a.end))), this._register(this._terminal.onScroll(() => this._refreshRows())), this._register(this._terminal.onA11yChar(a => this._handleChar(a))), this._register(this._terminal.onLineFeed(() => this._handleChar(`
`))), this._register(this._terminal.onA11yTab(a => this._handleTab(a))), this._register(this._terminal.onKey(a => this._handleKey(a.key))), this._register(this._terminal.onBlur(() => this._clearLiveRegion())), this._register(this._renderService.onDimensionsChange(() => this._refreshRowsDimensions())), this._register(nr(i, "selectionchange", () => this._handleSelectionChange())), this._register(this._coreBrowserService.onDprChange(() => this._refreshRowsDimensions())), this._refreshRowsDimensions(), this._refreshRows(), this._register(Kn(() => {
                this._accessibilityContainer.remove(), this._rowElements.length = 0
            }))
        }
        _handleTab(e) {
            for (let t = 0; t < e; t++) this._handleChar(" ")
        }
        _handleChar(e) {
            this._liveRegionLineCount < aT + 1 && (this._charsToConsume.length > 0 ? this._charsToConsume.shift() !== e && (this._charsToAnnounce += e) : this._charsToAnnounce += e, e === `
` && (this._liveRegionLineCount++, this._liveRegionLineCount === aT + 1 && (this._liveRegion.textContent += xj.get())))
        }
        _clearLiveRegion() {
            this._liveRegion.textContent = "", this._liveRegionLineCount = 0
        }
        _handleKey(e) {
            this._clearLiveRegion(), new RegExp("\\p{Control}", "u").test(e) || this._charsToConsume.push(e)
        }
        _refreshRows(e, t) {
            this._liveRegionDebouncer.refresh(e, t, this._terminal.rows)
        }
        _renderRows(e, t) {
            let r = this._terminal.buffer,
                s = r.lines.length.toString();
            for (let i = e; i <= t; i++) {
                let a = r.lines.get(r.ydisp + i),
                    o = [],
                    u = (a == null ? void 0 : a.translateToString(!0, void 0, void 0, o)) || "",
                    d = (r.ydisp + i + 1).toString(),
                    h = this._rowElements[i];
                h && (u.length === 0 ? (h.textContent = " ", this._rowColumns.set(h, [0, 1])) : (h.textContent = u, this._rowColumns.set(h, o)), h.setAttribute("aria-posinset", d), h.setAttribute("aria-setsize", s), this._alignRowWidth(h))
            }
            this._announceCharacters()
        }
        _announceCharacters() {
            this._charsToAnnounce.length !== 0 && (this._liveRegion.textContent += this._charsToAnnounce, this._charsToAnnounce = "")
        }
        _handleBoundaryFocus(e, t) {
            let r = e.target,
                s = this._rowElements[t === 0 ? 1 : this._rowElements.length - 2],
                i = r.getAttribute("aria-posinset"),
                a = t === 0 ? "1" : `${this._terminal.buffer.lines.length}`;
            if (i === a || e.relatedTarget !== s) return;
            let o, u;
            if (t === 0 ? (o = r, u = this._rowElements.pop(), this._rowContainer.removeChild(u)) : (o = this._rowElements.shift(), u = r, this._rowContainer.removeChild(o)), o.removeEventListener("focus", this._topBoundaryFocusListener), u.removeEventListener("focus", this._bottomBoundaryFocusListener), t === 0) {
                let d = this._createAccessibilityTreeNode();
                this._rowElements.unshift(d), this._rowContainer.insertAdjacentElement("afterbegin", d)
            } else {
                let d = this._createAccessibilityTreeNode();
                this._rowElements.push(d), this._rowContainer.appendChild(d)
            }
            this._rowElements[0].addEventListener("focus", this._topBoundaryFocusListener), this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._terminal.scrollLines(t === 0 ? -1 : 1), this._rowElements[t === 0 ? 1 : this._rowElements.length - 2].focus(), e.preventDefault(), e.stopImmediatePropagation()
        }
        _handleSelectionChange() {
            var u;
            if (this._rowElements.length === 0) return;
            let e = this._coreBrowserService.mainDocument.getSelection();
            if (!e) return;
            if (e.isCollapsed) {
                this._rowContainer.contains(e.anchorNode) && this._terminal.clearSelection();
                return
            }
            if (!e.anchorNode || !e.focusNode) {
                console.error("anchorNode and/or focusNode are null");
                return
            }
            let t = {
                    node: e.anchorNode,
                    offset: e.anchorOffset
                },
                r = {
                    node: e.focusNode,
                    offset: e.focusOffset
                };
            if ((t.node.compareDocumentPosition(r.node) & Node.DOCUMENT_POSITION_PRECEDING || t.node === r.node && t.offset > r.offset) && ([t, r] = [r, t]), t.node.compareDocumentPosition(this._rowElements[0]) & (Node.DOCUMENT_POSITION_CONTAINED_BY | Node.DOCUMENT_POSITION_FOLLOWING) && (t = {
                    node: this._rowElements[0].childNodes[0],
                    offset: 0
                }), !this._rowContainer.contains(t.node)) return;
            let s = this._rowElements.slice(-1)[0];
            if (r.node.compareDocumentPosition(s) & (Node.DOCUMENT_POSITION_CONTAINED_BY | Node.DOCUMENT_POSITION_PRECEDING) && (r = {
                    node: s,
                    offset: ((u = s.textContent) == null ? void 0 : u.length) ?? 0
                }), !this._rowContainer.contains(r.node)) return;
            let i = ({
                    node: d,
                    offset: h
                }) => {
                    let m = d instanceof Text ? d.parentNode : d,
                        x = parseInt(m == null ? void 0 : m.getAttribute("aria-posinset"), 10) - 1;
                    if (isNaN(x)) return console.warn("row is invalid. Race condition?"), null;
                    let g = this._rowColumns.get(m);
                    if (!g) return console.warn("columns is null. Race condition?"), null;
                    let B = h < g.length ? g[h] : g.slice(-1)[0] + 1;
                    return B >= this._terminal.cols && (++x, B = 0), {
                        row: x,
                        column: B
                    }
                },
                a = i(t),
                o = i(r);
            if (!(!a || !o)) {
                if (a.row > o.row || a.row === o.row && a.column >= o.column) throw new Error("invalid range");
                this._terminal.select(a.column, a.row, (o.row - a.row) * this._terminal.cols - a.column + o.column)
            }
        }
        _handleResize(e) {
            this._rowElements[this._rowElements.length - 1].removeEventListener("focus", this._bottomBoundaryFocusListener);
            for (let t = this._rowContainer.children.length; t < this._terminal.rows; t++) this._rowElements[t] = this._createAccessibilityTreeNode(), this._rowContainer.appendChild(this._rowElements[t]);
            for (; this._rowElements.length > e;) this._rowContainer.removeChild(this._rowElements.pop());
            this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._refreshRowsDimensions()
        }
        _createAccessibilityTreeNode() {
            let e = this._coreBrowserService.mainDocument.createElement("div");
            return e.setAttribute("role", "listitem"), e.tabIndex = -1, this._refreshRowDimensions(e), e
        }
        _refreshRowsDimensions() {
            if (this._renderService.dimensions.css.cell.height) {
                Object.assign(this._accessibilityContainer.style, {
                    width: `${this._renderService.dimensions.css.canvas.width}px`,
                    fontSize: `${this._terminal.options.fontSize}px`
                }), this._rowElements.length !== this._terminal.rows && this._handleResize(this._terminal.rows);
                for (let e = 0; e < this._terminal.rows; e++) this._refreshRowDimensions(this._rowElements[e]), this._alignRowWidth(this._rowElements[e])
            }
        }
        _refreshRowDimensions(e) {
            e.style.height = `${this._renderService.dimensions.css.cell.height}px`
        }
        _alignRowWidth(e) {
            var i, a;
            e.style.transform = "";
            let t = e.getBoundingClientRect().width,
                r = (a = (i = this._rowColumns.get(e)) == null ? void 0 : i.slice(-1)) == null ? void 0 : a[0];
            if (!r) return;
            let s = r * this._renderService.dimensions.css.cell.width;
            e.style.transform = `scaleX(${s/t})`
        }
    };
n_ = ls([ft(1, Ik), ft(2, pc), ft(3, xc)], n_);
