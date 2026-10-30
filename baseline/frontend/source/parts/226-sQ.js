var sQ = class {
        constructor(e, t) {
            this._renderCallback = e, this._coreBrowserService = t, this._refreshCallbacks = []
        }
        dispose() {
            this._animationFrame && (this._coreBrowserService.window.cancelAnimationFrame(this._animationFrame), this._animationFrame = void 0)
        }
        addRefreshCallback(e) {
            return this._refreshCallbacks.push(e), this._animationFrame || (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._innerRefresh())), this._animationFrame
        }
        refresh(e, t, r) {
            this._rowCount = r, e = e !== void 0 ? e : 0, t = t !== void 0 ? t : this._rowCount - 1, this._rowStart = this._rowStart !== void 0 ? Math.min(this._rowStart, e) : e, this._rowEnd = this._rowEnd !== void 0 ? Math.max(this._rowEnd, t) : t, !this._animationFrame && (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._innerRefresh()))
        }
        _innerRefresh() {
            if (this._animationFrame = void 0, this._rowStart === void 0 || this._rowEnd === void 0 || this._rowCount === void 0) {
                this._runRefreshCallbacks();
                return
            }
            let e = Math.max(this._rowStart, 0),
                t = Math.min(this._rowEnd, this._rowCount - 1);
            this._rowStart = void 0, this._rowEnd = void 0, this._renderCallback(e, t), this._runRefreshCallbacks()
        }
        _runRefreshCallbacks() {
            for (let e of this._refreshCallbacks) e(0);
            this._refreshCallbacks = []
        }
    },
    AF = {};
mY(AF, {
    getSafariVersion: () => aQ,
    isChromeOS: () => LF,
    isFirefox: () => TF,
    isIpad: () => lQ,
    isIphone: () => oQ,
    isLegacyEdge: () => iQ,
    isLinux: () => Wk,
    isMac: () => t_,
    isNode: () => _y,
    isSafari: () => PF,
    isWindows: () => MF
});
var _y = typeof process < "u" && "title" in process,
    Kx = _y ? "node" : navigator.userAgent,
    Wx = _y ? "node" : navigator.platform,
    TF = Kx.includes("Firefox"),
    iQ = Kx.includes("Edge"),
    PF = /^((?!chrome|android).)*safari/i.test(Kx);

function aQ() {
    if (!PF) return 0;
    let e = Kx.match(/Version\/(\d+)/);
    return e === null || e.length < 2 ? 0 : parseInt(e[1])
}
var t_ = ["Macintosh", "MacIntel", "MacPPC", "Mac68K"].includes(Wx),
    lQ = Wx === "iPad",
    oQ = Wx === "iPhone",
    MF = ["Windows", "Win16", "Win32", "WinCE"].includes(Wx),
    Wk = Wx.indexOf("Linux") >= 0,
    LF = /\bCrOS\b/.test(Kx),
    RF = class {
        constructor() {
            this._tasks = [], this._i = 0
        }
        enqueue(e) {
            this._tasks.push(e), this._start()
        }
        flush() {
            for (; this._i < this._tasks.length;) this._tasks[this._i]() || this._i++;
            this.clear()
        }
        clear() {
            this._idleCallback && (this._cancelCallback(this._idleCallback), this._idleCallback = void 0), this._i = 0, this._tasks.length = 0
        }
        _start() {
            this._idleCallback || (this._idleCallback = this._requestCallback(this._process.bind(this)))
        }
        _process(e) {
            this._idleCallback = void 0;
            let t = 0,
                r = 0,
                s = e.timeRemaining(),
                i = 0;
            for (; this._i < this._tasks.length;) {
                if (t = performance.now(), this._tasks[this._i]() || this._i++, t = Math.max(1, performance.now() - t), r = Math.max(t, r), i = e.timeRemaining(), r * 1.5 > i) {
                    s - t < -20 && console.warn(`task queue exceeded allotted deadline by ${Math.abs(Math.round(s-t))}ms`), this._start();
                    return
                }
                s = i
            }
            this.clear()
        }
    },
    cQ = class extends RF {
        _requestCallback(e) {
            return setTimeout(() => e(this._createDeadline(16)))
        }
        _cancelCallback(e) {
            clearTimeout(e)
        }
        _createDeadline(e) {
            let t = performance.now() + e;
            return {
                timeRemaining: () => Math.max(0, t - performance.now())
            }
        }
    },
    uQ = class extends RF {
        _requestCallback(e) {
            return requestIdleCallback(e)
        }
        _cancelCallback(e) {
            cancelIdleCallback(e)
        }
    },
    r_ = !_y && "requestIdleCallback" in window ? uQ : cQ,
    dQ = class {
        constructor() {
            this._queue = new r_
        }
        set(e) {
            this._queue.clear(), this._queue.enqueue(e)
        }
        flush() {
            this._queue.flush()
        }
    },
    Hj = class extends yr {
        constructor(e, t, r, s, i, a, o, u, d) {
            super(), this._rowCount = e, this._optionsService = r, this._charSizeService = s, this._coreService = i, this._coreBrowserService = u, this._renderer = this._register(new yf), this._pausedResizeTask = new dQ, this._observerDisposable = this._register(new yf), this._isPaused = !1, this._needsFullRefresh = !1, this._isNextRenderRedrawOnly = !0, this._needsSelectionRefresh = !1, this._canvasWidth = 0, this._canvasHeight = 0, this._selectionState = {
                start: void 0,
                end: void 0,
                columnSelectMode: !1
            }, this._onDimensionsChange = this._register(new tt), this.onDimensionsChange = this._onDimensionsChange.event, this._onRenderedViewportChange = this._register(new tt), this.onRenderedViewportChange = this._onRenderedViewportChange.event, this._onRender = this._register(new tt), this.onRender = this._onRender.event, this._onRefreshRequest = this._register(new tt), this.onRefreshRequest = this._onRefreshRequest.event, this._renderDebouncer = new sQ((h, m) => this._renderRows(h, m), this._coreBrowserService), this._register(this._renderDebouncer), this._syncOutputHandler = new hQ(this._coreBrowserService, this._coreService, () => this._fullRefresh()), this._register(Kn(() => this._syncOutputHandler.dispose())), this._register(this._coreBrowserService.onDprChange(() => this.handleDevicePixelRatioChange())), this._register(o.onResize(() => this._fullRefresh())), this._register(o.buffers.onBufferActivate(() => {
                var h;
                return (h = this._renderer.value) == null ? void 0 : h.clear()
            })), this._register(this._optionsService.onOptionChange(() => this._handleOptionsChanged())), this._register(this._charSizeService.onCharSizeChange(() => this.handleCharSizeChanged())), this._register(a.onDecorationRegistered(() => this._fullRefresh())), this._register(a.onDecorationRemoved(() => this._fullRefresh())), this._register(this._optionsService.onMultipleOptionChange(["customGlyphs", "drawBoldTextInBrightColors", "letterSpacing", "lineHeight", "fontFamily", "fontSize", "fontWeight", "fontWeightBold", "minimumContrastRatio", "rescaleOverlappingGlyphs"], () => {
                this.clear(), this.handleResize(o.cols, o.rows), this._fullRefresh()
            })), this._register(this._optionsService.onMultipleOptionChange(["cursorBlink", "cursorStyle"], () => this.refreshRows(o.buffer.y, o.buffer.y, !0))), this._register(d.onChangeColors(() => this._fullRefresh())), this._registerIntersectionObserver(this._coreBrowserService.window, t), this._register(this._coreBrowserService.onWindowChange(h => this._registerIntersectionObserver(h, t)))
        }
        get dimensions() {
            return this._renderer.value.dimensions
        }
        _registerIntersectionObserver(e, t) {
            if ("IntersectionObserver" in e) {
                let r = new e.IntersectionObserver(s => this._handleIntersectionChange(s[s.length - 1]), {
                    threshold: 0
                });
                r.observe(t), this._observerDisposable.value = Kn(() => r.disconnect())
            }
        }
        _handleIntersectionChange(e) {
            this._isPaused = e.isIntersecting === void 0 ? e.intersectionRatio === 0 : !e.isIntersecting, !this._isPaused && !this._charSizeService.hasValidSize && this._charSizeService.measure(), !this._isPaused && this._needsFullRefresh && (this._pausedResizeTask.flush(), this.refreshRows(0, this._rowCount - 1), this._needsFullRefresh = !1)
        }
        refreshRows(e, t, r = !1) {
            if (this._isPaused) {
                this._needsFullRefresh = !0;
                return
            }
            if (this._coreService.decPrivateModes.synchronizedOutput) {
                this._syncOutputHandler.bufferRows(e, t);
                return
            }
            let s = this._syncOutputHandler.flush();
            s && (e = Math.min(e, s.start), t = Math.max(t, s.end)), r || (this._isNextRenderRedrawOnly = !1), this._renderDebouncer.refresh(e, t, this._rowCount)
        }
        _renderRows(e, t) {
            if (this._renderer.value) {
                if (this._coreService.decPrivateModes.synchronizedOutput) {
                    this._syncOutputHandler.bufferRows(e, t);
                    return
                }
                e = Math.min(e, this._rowCount - 1), t = Math.min(t, this._rowCount - 1), this._renderer.value.renderRows(e, t), this._needsSelectionRefresh && (this._renderer.value.handleSelectionChanged(this._selectionState.start, this._selectionState.end, this._selectionState.columnSelectMode), this._needsSelectionRefresh = !1), this._isNextRenderRedrawOnly || this._onRenderedViewportChange.fire({
                    start: e,
                    end: t
                }), this._onRender.fire({
                    start: e,
                    end: t
                }), this._isNextRenderRedrawOnly = !0
            }
        }
        resize(e, t) {
            this._rowCount = t, this._fireOnCanvasResize()
        }
        _handleOptionsChanged() {
            this._renderer.value && (this.refreshRows(0, this._rowCount - 1), this._fireOnCanvasResize())
        }
        _fireOnCanvasResize() {
            this._renderer.value && (this._renderer.value.dimensions.css.canvas.width === this._canvasWidth && this._renderer.value.dimensions.css.canvas.height === this._canvasHeight || this._onDimensionsChange.fire(this._renderer.value.dimensions))
        }
        hasRenderer() {
            return !!this._renderer.value
        }
        setRenderer(e) {
            this._renderer.value = e, this._renderer.value && (this._renderer.value.onRequestRedraw(t => this.refreshRows(t.start, t.end, !0)), this._needsSelectionRefresh = !0, this._fullRefresh())
        }
        addRefreshCallback(e) {
            return this._renderDebouncer.addRefreshCallback(e)
        }
        _fullRefresh() {
            this._isPaused ? this._needsFullRefresh = !0 : this.refreshRows(0, this._rowCount - 1)
        }
        clearTextureAtlas() {
            var e, t;
            this._renderer.value && ((t = (e = this._renderer.value).clearTextureAtlas) == null || t.call(e), this._fullRefresh())
        }
        handleDevicePixelRatioChange() {
            this._charSizeService.measure(), this._renderer.value && (this._renderer.value.handleDevicePixelRatioChange(), this.refreshRows(0, this._rowCount - 1))
        }
        handleResize(e, t) {
            this._renderer.value && (this._isPaused ? this._pausedResizeTask.set(() => {
                var r;
                return (r = this._renderer.value) == null ? void 0 : r.handleResize(e, t)
            }) : this._renderer.value.handleResize(e, t), this._fullRefresh())
        }
        handleCharSizeChanged() {
            var e;
            (e = this._renderer.value) == null || e.handleCharSizeChanged()
        }
        handleBlur() {
            var e;
            (e = this._renderer.value) == null || e.handleBlur()
        }
        handleFocus() {
            var e;
            (e = this._renderer.value) == null || e.handleFocus()
        }
        handleSelectionChanged(e, t, r) {
            var s;
            this._selectionState.start = e, this._selectionState.end = t, this._selectionState.columnSelectMode = r, (s = this._renderer.value) == null || s.handleSelectionChanged(e, t, r)
        }
        handleCursorMove() {
            var e;
            (e = this._renderer.value) == null || e.handleCursorMove()
        }
        clear() {
            var e;
            (e = this._renderer.value) == null || e.clear()
        }
    };
Hj = ls([ft(2, Xi), ft(3, By), ft(4, Gd), ft(5, qx), ft(6, Yi), ft(7, pc), ft(8, Mf)], Hj);
