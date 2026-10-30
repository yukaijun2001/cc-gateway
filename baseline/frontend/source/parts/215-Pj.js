var Pj = class extends yr {
    constructor(e, t, r, s, i, a, o, u) {
        super(), this._bufferService = r, this._optionsService = o, this._renderService = u, this._onRequestScrollLines = this._register(new tt), this.onRequestScrollLines = this._onRequestScrollLines.event, this._isSyncing = !1, this._isHandlingScroll = !1, this._suppressOnScrollHandler = !1;
        let d = this._register(new NX({
            forceIntegerValues: !1,
            smoothScrollDuration: this._optionsService.rawOptions.smoothScrollDuration,
            scheduleAtNextAnimationFrame: h => Gk(s.window, h)
        }));
        this._register(this._optionsService.onSpecificOptionChange("smoothScrollDuration", () => {
            d.setSmoothScrollDuration(this._optionsService.rawOptions.smoothScrollDuration)
        })), this._scrollableElement = this._register(new $X(t, {
            vertical: 1,
            horizontal: 2,
            useShadows: !1,
            mouseWheelSmoothScroll: !0,
            ...this._getChangeOptions()
        }, d)), this._register(this._optionsService.onMultipleOptionChange(["scrollSensitivity", "fastScrollSensitivity", "overviewRuler"], () => this._scrollableElement.updateOptions(this._getChangeOptions()))), this._register(i.onProtocolChange(h => {
            this._scrollableElement.updateOptions({
                handleMouseWheel: !(h & 16)
            })
        })), this._scrollableElement.setScrollDimensions({
            height: 0,
            scrollHeight: 0
        }), this._register(Ci.runAndSubscribe(a.onChangeColors, () => {
            this._scrollableElement.getDomNode().style.backgroundColor = a.colors.background.css
        })), e.appendChild(this._scrollableElement.getDomNode()), this._register(Kn(() => this._scrollableElement.getDomNode().remove())), this._styleElement = s.mainDocument.createElement("style"), t.appendChild(this._styleElement), this._register(Kn(() => this._styleElement.remove())), this._register(Ci.runAndSubscribe(a.onChangeColors, () => {
            this._styleElement.textContent = [".xterm .xterm-scrollable-element > .scrollbar > .slider {", `  background: ${a.colors.scrollbarSliderBackground.css};`, "}", ".xterm .xterm-scrollable-element > .scrollbar > .slider:hover {", `  background: ${a.colors.scrollbarSliderHoverBackground.css};`, "}", ".xterm .xterm-scrollable-element > .scrollbar > .slider.active {", `  background: ${a.colors.scrollbarSliderActiveBackground.css};`, "}"].join(`
`)
        })), this._register(this._bufferService.onResize(() => this.queueSync())), this._register(this._bufferService.buffers.onBufferActivate(() => {
            this._latestYDisp = void 0, this.queueSync()
        })), this._register(this._bufferService.onScroll(() => this._sync())), this._register(this._scrollableElement.onScroll(h => this._handleScroll(h)))
    }
    scrollLines(e) {
        let t = this._scrollableElement.getScrollPosition();
        this._scrollableElement.setScrollPosition({
            reuseAnimation: !0,
            scrollTop: t.scrollTop + e * this._renderService.dimensions.css.cell.height
        })
    }
    scrollToLine(e, t) {
        t && (this._latestYDisp = e), this._scrollableElement.setScrollPosition({
            reuseAnimation: !t,
            scrollTop: e * this._renderService.dimensions.css.cell.height
        })
    }
    _getChangeOptions() {
        var e;
        return {
            mouseWheelScrollSensitivity: this._optionsService.rawOptions.scrollSensitivity,
            fastScrollSensitivity: this._optionsService.rawOptions.fastScrollSensitivity,
            verticalScrollbarSize: ((e = this._optionsService.rawOptions.overviewRuler) == null ? void 0 : e.width) || 14
        }
    }
    queueSync(e) {
        e !== void 0 && (this._latestYDisp = e), this._queuedAnimationFrame === void 0 && (this._queuedAnimationFrame = this._renderService.addRefreshCallback(() => {
            this._queuedAnimationFrame = void 0, this._sync(this._latestYDisp)
        }))
    }
    _sync(e = this._bufferService.buffer.ydisp) {
        !this._renderService || this._isSyncing || (this._isSyncing = !0, this._suppressOnScrollHandler = !0, this._scrollableElement.setScrollDimensions({
            height: this._renderService.dimensions.css.canvas.height,
            scrollHeight: this._renderService.dimensions.css.cell.height * this._bufferService.buffer.lines.length
        }), this._suppressOnScrollHandler = !1, e !== this._latestYDisp && this._scrollableElement.setScrollPosition({
            scrollTop: e * this._renderService.dimensions.css.cell.height
        }), this._isSyncing = !1)
    }
    _handleScroll(e) {
        if (!this._renderService || this._isHandlingScroll || this._suppressOnScrollHandler) return;
        this._isHandlingScroll = !0;
        let t = Math.round(e.scrollTop / this._renderService.dimensions.css.cell.height),
            r = t - this._bufferService.buffer.ydisp;
        r !== 0 && (this._latestYDisp = t, this._onRequestScrollLines.fire(r)), this._isHandlingScroll = !1
    }
};
Pj = ls([ft(2, Yi), ft(3, pc), ft(4, cF), ft(5, Mf), ft(6, Xi), ft(7, xc)], Pj);
