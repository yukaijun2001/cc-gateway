var fZ = class extends sZ {
    constructor(e = {}) {
        super(e), this._linkifier = this._register(new yf), this.browser = AF, this._keyDownHandled = !1, this._keyDownSeen = !1, this._keyPressHandled = !1, this._unprocessedDeadKey = !1, this._accessibilityManager = this._register(new yf), this._onCursorMove = this._register(new tt), this.onCursorMove = this._onCursorMove.event, this._onKey = this._register(new tt), this.onKey = this._onKey.event, this._onRender = this._register(new tt), this.onRender = this._onRender.event, this._onSelectionChange = this._register(new tt), this.onSelectionChange = this._onSelectionChange.event, this._onTitleChange = this._register(new tt), this.onTitleChange = this._onTitleChange.event, this._onBell = this._register(new tt), this.onBell = this._onBell.event, this._onFocus = this._register(new tt), this._onBlur = this._register(new tt), this._onA11yCharEmitter = this._register(new tt), this._onA11yTabEmitter = this._register(new tt), this._onWillOpen = this._register(new tt), this._setup(), this._decorationService = this._instantiationService.createInstance(oZ), this._instantiationService.setService(qx, this._decorationService), this._linkProviderService = this._instantiationService.createInstance(rQ), this._instantiationService.setService(fF, this._linkProviderService), this._linkProviderService.registerLinkProvider(this._instantiationService.createInstance(vj)), this._register(this._inputHandler.onRequestBell(() => this._onBell.fire())), this._register(this._inputHandler.onRequestRefreshRows(t => this.refresh((t == null ? void 0 : t.start) ?? 0, (t == null ? void 0 : t.end) ?? this.rows - 1))), this._register(this._inputHandler.onRequestSendFocus(() => this._reportFocus())), this._register(this._inputHandler.onRequestReset(() => this.reset())), this._register(this._inputHandler.onRequestWindowsOptionsReport(t => this._reportWindowsOptions(t))), this._register(this._inputHandler.onColor(t => this._handleColorEvent(t))), this._register(Ci.forward(this._inputHandler.onCursorMove, this._onCursorMove)), this._register(Ci.forward(this._inputHandler.onTitleChange, this._onTitleChange)), this._register(Ci.forward(this._inputHandler.onA11yChar, this._onA11yCharEmitter)), this._register(Ci.forward(this._inputHandler.onA11yTab, this._onA11yTabEmitter)), this._register(this._bufferService.onResize(t => this._afterResize(t.cols, t.rows))), this._register(Kn(() => {
            var t, r;
            this._customKeyEventHandler = void 0, (r = (t = this.element) == null ? void 0 : t.parentNode) == null || r.removeChild(this.element)
        }))
    }
    get linkifier() {
        return this._linkifier.value
    }
    get onFocus() {
        return this._onFocus.event
    }
    get onBlur() {
        return this._onBlur.event
    }
    get onA11yChar() {
        return this._onA11yCharEmitter.event
    }
    get onA11yTab() {
        return this._onA11yTabEmitter.event
    }
    get onWillOpen() {
        return this._onWillOpen.event
    }
    _handleColorEvent(e) {
        if (this._themeService)
            for (let t of e) {
                let r, s = "";
                switch (t.index) {
                    case 256:
                        r = "foreground", s = "10";
                        break;
                    case 257:
                        r = "background", s = "11";
                        break;
                    case 258:
                        r = "cursor", s = "12";
                        break;
                    default:
                        r = "ansi", s = "4;" + t.index
                }
                switch (t.type) {
                    case 0:
                        let i = Pn.toColorRGB(r === "ansi" ? this._themeService.colors.ansi[t.index] : this._themeService.colors[r]);
                        this.coreService.triggerDataEvent(`${ze.ESC}]${s};${QQ(i)}${DF.ST}`);
                        break;
                    case 1:
                        if (r === "ansi") this._themeService.modifyColors(a => a.ansi[t.index] = Es.toColor(...t.color));
                        else {
                            let a = r;
                            this._themeService.modifyColors(o => o[a] = Es.toColor(...t.color))
                        }
                        break;
                    case 2:
                        this._themeService.restoreColor(t.index);
                        break
                }
            }
    }
    _setup() {
        super._setup(), this._customKeyEventHandler = void 0
    }
    get buffer() {
        return this.buffers.active
    }
    focus() {
        this.textarea && this.textarea.focus({
            preventScroll: !0
        })
    }
    _handleScreenReaderModeOptionChange(e) {
        e ? !this._accessibilityManager.value && this._renderService && (this._accessibilityManager.value = this._instantiationService.createInstance(n_, this)) : this._accessibilityManager.clear()
    }
    _handleTextAreaFocus(e) {
        this.coreService.decPrivateModes.sendFocus && this.coreService.triggerDataEvent(ze.ESC + "[I"), this.element.classList.add("focus"), this._showCursor(), this._onFocus.fire()
    }
    blur() {
        var e;
        return (e = this.textarea) == null ? void 0 : e.blur()
    }
    _handleTextAreaBlur() {
        this.textarea.value = "", this.refresh(this.buffer.y, this.buffer.y), this.coreService.decPrivateModes.sendFocus && this.coreService.triggerDataEvent(ze.ESC + "[O"), this.element.classList.remove("focus"), this._onBlur.fire()
    }
    _syncTextArea() {
        if (!this.textarea || !this.buffer.isCursorInViewport || this._compositionHelper.isComposing || !this._renderService) return;
        let e = this.buffer.ybase + this.buffer.y,
            t = this.buffer.lines.get(e);
        if (!t) return;
        let r = Math.min(this.buffer.x, this.cols - 1),
            s = this._renderService.dimensions.css.cell.height,
            i = t.getWidth(r),
            a = this._renderService.dimensions.css.cell.width * i,
            o = this.buffer.y * this._renderService.dimensions.css.cell.height,
            u = r * this._renderService.dimensions.css.cell.width;
        this.textarea.style.left = u + "px", this.textarea.style.top = o + "px", this.textarea.style.width = a + "px", this.textarea.style.height = s + "px", this.textarea.style.lineHeight = s + "px", this.textarea.style.zIndex = "-5"
    }
    _initGlobal() {
        this._bindKeys(), this._register(nr(this.element, "copy", t => {
            this.hasSelection() && gY(t, this._selectionService)
        }));
        let e = t => vY(t, this.textarea, this.coreService, this.optionsService);
        this._register(nr(this.textarea, "paste", e)), this._register(nr(this.element, "paste", e)), TF ? this._register(nr(this.element, "mousedown", t => {
            t.button === 2 && x3(t, this.textarea, this.screenElement, this._selectionService, this.options.rightClickSelectsWord)
        })) : this._register(nr(this.element, "contextmenu", t => {
            x3(t, this.textarea, this.screenElement, this._selectionService, this.options.rightClickSelectsWord)
        })), Wk && this._register(nr(this.element, "auxclick", t => {
            t.button === 1 && sF(t, this.textarea, this.screenElement)
        }))
    }
    _bindKeys() {
        this._register(nr(this.textarea, "keyup", e => this._keyUp(e), !0)), this._register(nr(this.textarea, "keydown", e => this._keyDown(e), !0)), this._register(nr(this.textarea, "keypress", e => this._keyPress(e), !0)), this._register(nr(this.textarea, "compositionstart", () => this._compositionHelper.compositionstart())), this._register(nr(this.textarea, "compositionupdate", e => this._compositionHelper.compositionupdate(e))), this._register(nr(this.textarea, "compositionend", () => this._compositionHelper.compositionend())), this._register(nr(this.textarea, "input", e => this._inputEvent(e), !0)), this._register(this.onRender(() => this._compositionHelper.updateCompositionElements()))
    }
    open(e) {
        var i;
        if (!e) throw new Error("Terminal requires a parent element.");
        if (e.isConnected || this._logService.debug("Terminal.open was called on an element that was not attached to the DOM"), ((i = this.element) == null ? void 0 : i.ownerDocument.defaultView) && this._coreBrowserService) {
            this.element.ownerDocument.defaultView !== this._coreBrowserService.window && (this._coreBrowserService.window = this.element.ownerDocument.defaultView);
            return
        }
        this._document = e.ownerDocument, this.options.documentOverride && this.options.documentOverride instanceof Document && (this._document = this.optionsService.rawOptions.documentOverride), this.element = this._document.createElement("div"), this.element.dir = "ltr", this.element.classList.add("terminal"), this.element.classList.add("xterm"), e.appendChild(this.element);
        let t = this._document.createDocumentFragment();
        this._viewportElement = this._document.createElement("div"), this._viewportElement.classList.add("xterm-viewport"), t.appendChild(this._viewportElement), this.screenElement = this._document.createElement("div"), this.screenElement.classList.add("xterm-screen"), this._register(nr(this.screenElement, "mousemove", a => this.updateCursorStyle(a))), this._helperContainer = this._document.createElement("div"), this._helperContainer.classList.add("xterm-helpers"), this.screenElement.appendChild(this._helperContainer), t.appendChild(this.screenElement);
        let r = this.textarea = this._document.createElement("textarea");
        this.textarea.classList.add("xterm-helper-textarea"), this.textarea.setAttribute("aria-label", pj.get()), LF || this.textarea.setAttribute("aria-multiline", "false"), this.textarea.setAttribute("autocorrect", "off"), this.textarea.setAttribute("autocapitalize", "off"), this.textarea.setAttribute("spellcheck", "false"), this.textarea.tabIndex = 0, this._register(this.optionsService.onSpecificOptionChange("disableStdin", () => r.readOnly = this.optionsService.rawOptions.disableStdin)), this.textarea.readOnly = this.optionsService.rawOptions.disableStdin, this._coreBrowserService = this._register(this._instantiationService.createInstance(eQ, this.textarea, e.ownerDocument.defaultView ?? window, this._document ?? typeof window < "u" ? window.document : null)), this._instantiationService.setService(pc, this._coreBrowserService), this._register(nr(this.textarea, "focus", a => this._handleTextAreaFocus(a))), this._register(nr(this.textarea, "blur", () => this._handleTextAreaBlur())), this._helperContainer.appendChild(this.textarea), this._charSizeService = this._instantiationService.createInstance(Fj, this._document, this._helperContainer), this._instantiationService.setService(By, this._charSizeService), this._themeService = this._instantiationService.createInstance(zj), this._instantiationService.setService(Mf, this._themeService), this._characterJoinerService = this._instantiationService.createInstance(e_), this._instantiationService.setService(hF, this._characterJoinerService), this._renderService = this._register(this._instantiationService.createInstance(Hj, this.rows, this.screenElement)), this._instantiationService.setService(xc, this._renderService), this._register(this._renderService.onRenderedViewportChange(a => this._onRender.fire(a))), this.onResize(a => this._renderService.resize(a.cols, a.rows)), this._compositionView = this._document.createElement("div"), this._compositionView.classList.add("composition-view"), this._compositionHelper = this._instantiationService.createInstance(Lj, this.textarea, this._compositionView), this._helperContainer.appendChild(this._compositionView), this._mouseService = this._instantiationService.createInstance($j), this._instantiationService.setService(Fk, this._mouseService);
        let s = this._linkifier.value = this._register(this._instantiationService.createInstance(Xj, this.screenElement));
        this.element.appendChild(t);
        try {
            this._onWillOpen.fire(this.element)
        } catch {}
        this._renderService.hasRenderer() || this._renderService.setRenderer(this._createRenderer()), this._register(this.onCursorMove(() => {
            this._renderService.handleCursorMove(), this._syncTextArea()
        })), this._register(this.onResize(() => this._renderService.handleResize(this.cols, this.rows))), this._register(this.onBlur(() => this._renderService.handleBlur())), this._register(this.onFocus(() => this._renderService.handleFocus())), this._viewport = this._register(this._instantiationService.createInstance(Pj, this.element, this.screenElement)), this._register(this._viewport.onRequestScrollLines(a => {
            super.scrollLines(a, !1), this.refresh(0, this.rows - 1)
        })), this._selectionService = this._register(this._instantiationService.createInstance(Uj, this.element, this.screenElement, s)), this._instantiationService.setService(SY, this._selectionService), this._register(this._selectionService.onRequestScrollLines(a => this.scrollLines(a.amount, a.suppressScrollEvent))), this._register(this._selectionService.onSelectionChange(() => this._onSelectionChange.fire())), this._register(this._selectionService.onRequestRedraw(a => this._renderService.handleSelectionChanged(a.start, a.end, a.columnSelectMode))), this._register(this._selectionService.onLinuxMouseSelection(a => {
            this.textarea.value = a, this.textarea.focus(), this.textarea.select()
        })), this._register(Ci.any(this._onScroll.event, this._inputHandler.onScroll)(() => {
            var a;
            this._selectionService.refresh(), (a = this._viewport) == null || a.queueSync()
        })), this._register(this._instantiationService.createInstance(Mj, this.screenElement)), this._register(nr(this.element, "mousedown", a => this._selectionService.handleMouseDown(a))), this.coreMouseService.areMouseEventsActive ? (this._selectionService.disable(), this.element.classList.add("enable-mouse-events")) : this._selectionService.enable(), this.options.screenReaderMode && (this._accessibilityManager.value = this._instantiationService.createInstance(n_, this)), this._register(this.optionsService.onSpecificOptionChange("screenReaderMode", a => this._handleScreenReaderModeOptionChange(a))), this.options.overviewRuler.width && (this._overviewRulerRenderer = this._register(this._instantiationService.createInstance(ZB, this._viewportElement, this.screenElement))), this.optionsService.onSpecificOptionChange("overviewRuler", a => {
            !this._overviewRulerRenderer && a && this._viewportElement && this.screenElement && (this._overviewRulerRenderer = this._register(this._instantiationService.createInstance(ZB, this._viewportElement, this.screenElement)))
        }), this._charSizeService.measure(), this.refresh(0, this.rows - 1), this._initGlobal(), this.bindMouse()
    }
    _createRenderer() {
        return this._instantiationService.createInstance(Ij, this, this._document, this.element, this.screenElement, this._viewportElement, this._helperContainer, this.linkifier)
    }
    bindMouse() {
        let e = this,
            t = this.element;

        function r(a) {
            var h, m, x, g, B;
            let o = e._mouseService.getMouseReportCoords(a, e.screenElement);
            if (!o) return !1;
            let u, d;
            switch (a.overrideType || a.type) {
                case "mousemove":
                    d = 32, a.buttons === void 0 ? (u = 3, a.button !== void 0 && (u = a.button < 3 ? a.button : 3)) : u = a.buttons & 1 ? 0 : a.buttons & 4 ? 1 : a.buttons & 2 ? 2 : 3;
                    break;
                case "mouseup":
                    d = 0, u = a.button < 3 ? a.button : 3;
                    break;
                case "mousedown":
                    d = 1, u = a.button < 3 ? a.button : 3;
                    break;
                case "wheel":
                    if (e._customWheelEventHandler && e._customWheelEventHandler(a) === !1) return !1;
                    let _ = a.deltaY;
                    if (_ === 0 || e.coreMouseService.consumeWheelEvent(a, (g = (x = (m = (h = e._renderService) == null ? void 0 : h.dimensions) == null ? void 0 : m.device) == null ? void 0 : x.cell) == null ? void 0 : g.height, (B = e._coreBrowserService) == null ? void 0 : B.dpr) === 0) return !1;
                    d = _ < 0 ? 0 : 1, u = 4;
                    break;
                default:
                    return !1
            }
            return d === void 0 || u === void 0 || u > 4 ? !1 : e.coreMouseService.triggerMouseEvent({
                col: o.col,
                row: o.row,
                x: o.x,
                y: o.y,
                button: u,
                action: d,
                ctrl: a.ctrlKey,
                alt: a.altKey,
                shift: a.shiftKey
            })
        }
        let s = {
                mouseup: null,
                wheel: null,
                mousedrag: null,
                mousemove: null
            },
            i = {
                mouseup: a => (r(a), a.buttons || (this._document.removeEventListener("mouseup", s.mouseup), s.mousedrag && this._document.removeEventListener("mousemove", s.mousedrag)), this.cancel(a)),
                wheel: a => (r(a), this.cancel(a, !0)),
                mousedrag: a => {
                    a.buttons && r(a)
                },
                mousemove: a => {
                    a.buttons || r(a)
                }
            };
        this._register(this.coreMouseService.onProtocolChange(a => {
            a ? (this.optionsService.rawOptions.logLevel === "debug" && this._logService.debug("Binding to mouse events:", this.coreMouseService.explainEvents(a)), this.element.classList.add("enable-mouse-events"), this._selectionService.disable()) : (this._logService.debug("Unbinding from mouse events."), this.element.classList.remove("enable-mouse-events"), this._selectionService.enable()), a & 8 ? s.mousemove || (t.addEventListener("mousemove", i.mousemove), s.mousemove = i.mousemove) : (t.removeEventListener("mousemove", s.mousemove), s.mousemove = null), a & 16 ? s.wheel || (t.addEventListener("wheel", i.wheel, {
                passive: !1
            }), s.wheel = i.wheel) : (t.removeEventListener("wheel", s.wheel), s.wheel = null), a & 2 ? s.mouseup || (s.mouseup = i.mouseup) : (this._document.removeEventListener("mouseup", s.mouseup), s.mouseup = null), a & 4 ? s.mousedrag || (s.mousedrag = i.mousedrag) : (this._document.removeEventListener("mousemove", s.mousedrag), s.mousedrag = null)
        })), this.coreMouseService.activeProtocol = this.coreMouseService.activeProtocol, this._register(nr(t, "mousedown", a => {
            if (a.preventDefault(), this.focus(), !(!this.coreMouseService.areMouseEventsActive || this._selectionService.shouldForceSelection(a))) return r(a), s.mouseup && this._document.addEventListener("mouseup", s.mouseup), s.mousedrag && this._document.addEventListener("mousemove", s.mousedrag), this.cancel(a)
        })), this._register(nr(t, "wheel", a => {
            var o, u, d, h, m;
            if (!s.wheel) {
                if (this._customWheelEventHandler && this._customWheelEventHandler(a) === !1) return !1;
                if (!this.buffer.hasScrollback) {
                    if (a.deltaY === 0) return !1;
                    if (e.coreMouseService.consumeWheelEvent(a, (h = (d = (u = (o = e._renderService) == null ? void 0 : o.dimensions) == null ? void 0 : u.device) == null ? void 0 : d.cell) == null ? void 0 : h.height, (m = e._coreBrowserService) == null ? void 0 : m.dpr) === 0) return this.cancel(a, !0);
                    let x = ze.ESC + (this.coreService.decPrivateModes.applicationCursorKeys ? "O" : "[") + (a.deltaY < 0 ? "A" : "B");
                    return this.coreService.triggerDataEvent(x, !0), this.cancel(a, !0)
                }
            }
        }, {
            passive: !1
        }))
    }
    refresh(e, t) {
        var r;
        (r = this._renderService) == null || r.refreshRows(e, t)
    }
    updateCursorStyle(e) {
        var t;
        (t = this._selectionService) != null && t.shouldColumnSelect(e) ? this.element.classList.add("column-select") : this.element.classList.remove("column-select")
    }
    _showCursor() {
        this.coreService.isCursorInitialized || (this.coreService.isCursorInitialized = !0, this.refresh(this.buffer.y, this.buffer.y))
    }
    scrollLines(e, t) {
        this._viewport ? this._viewport.scrollLines(e) : super.scrollLines(e, t), this.refresh(0, this.rows - 1)
    }
    scrollPages(e) {
        this.scrollLines(e * (this.rows - 1))
    }
    scrollToTop() {
        this.scrollLines(-this._bufferService.buffer.ydisp)
    }
    scrollToBottom(e) {
        e && this._viewport ? this._viewport.scrollToLine(this.buffer.ybase, !0) : this.scrollLines(this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp)
    }
    scrollToLine(e) {
        let t = e - this._bufferService.buffer.ydisp;
        t !== 0 && this.scrollLines(t)
    }
    paste(e) {
        nF(e, this.textarea, this.coreService, this.optionsService)
    }
    attachCustomKeyEventHandler(e) {
        this._customKeyEventHandler = e
    }
    attachCustomWheelEventHandler(e) {
        this._customWheelEventHandler = e
    }
    registerLinkProvider(e) {
        return this._linkProviderService.registerLinkProvider(e)
    }
    registerCharacterJoiner(e) {
        if (!this._characterJoinerService) throw new Error("Terminal must be opened first");
        let t = this._characterJoinerService.register(e);
        return this.refresh(0, this.rows - 1), t
    }
    deregisterCharacterJoiner(e) {
        if (!this._characterJoinerService) throw new Error("Terminal must be opened first");
        this._characterJoinerService.deregister(e) && this.refresh(0, this.rows - 1)
    }
    get markers() {
        return this.buffer.markers
    }
    registerMarker(e) {
        return this.buffer.addMarker(this.buffer.ybase + this.buffer.y + e)
    }
    registerDecoration(e) {
        return this._decorationService.registerDecoration(e)
    }
    hasSelection() {
        return this._selectionService ? this._selectionService.hasSelection : !1
    }
    select(e, t, r) {
        this._selectionService.setSelection(e, t, r)
    }
    getSelection() {
        return this._selectionService ? this._selectionService.selectionText : ""
    }
    getSelectionPosition() {
        if (!(!this._selectionService || !this._selectionService.hasSelection)) return {
            start: {
                x: this._selectionService.selectionStart[0],
                y: this._selectionService.selectionStart[1]
            },
            end: {
                x: this._selectionService.selectionEnd[0],
                y: this._selectionService.selectionEnd[1]
            }
        }
    }
    clearSelection() {
        var e;
        (e = this._selectionService) == null || e.clearSelection()
    }
    selectAll() {
        var e;
        (e = this._selectionService) == null || e.selectAll()
    }
    selectLines(e, t) {
        var r;
        (r = this._selectionService) == null || r.selectLines(e, t)
    }
    _keyDown(e) {
        if (this._keyDownHandled = !1, this._keyDownSeen = !0, this._customKeyEventHandler && this._customKeyEventHandler(e) === !1) return !1;
        let t = this.browser.isMac && this.options.macOptionIsMeta && e.altKey;
        if (!t && !this._compositionHelper.keydown(e)) return this.options.scrollOnUserInput && this.buffer.ybase !== this.buffer.ydisp && this.scrollToBottom(!0), !1;
        !t && (e.key === "Dead" || e.key === "AltGraph") && (this._unprocessedDeadKey = !0);
        let r = aZ(e, this.coreService.decPrivateModes.applicationCursorKeys, this.browser.isMac, this.options.macOptionIsMeta);
        if (this.updateCursorStyle(e), r.type === 3 || r.type === 2) {
            let s = this.rows - 1;
            return this.scrollLines(r.type === 2 ? -s : s), this.cancel(e, !0)
        }
        if (r.type === 1 && this.selectAll(), this._isThirdLevelShift(this.browser, e) || (r.cancel && this.cancel(e, !0), !r.key) || e.key && !e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && e.key.charCodeAt(0) >= 65 && e.key.charCodeAt(0) <= 90) return !0;
        if (this._unprocessedDeadKey) return this._unprocessedDeadKey = !1, !0;
        if ((r.key === ze.ETX || r.key === ze.CR) && (this.textarea.value = ""), this._onKey.fire({
                key: r.key,
                domEvent: e
            }), this._showCursor(), this.coreService.triggerDataEvent(r.key, !0), !this.optionsService.rawOptions.screenReaderMode || e.altKey || e.ctrlKey) return this.cancel(e, !0);
        this._keyDownHandled = !0
    }
    _isThirdLevelShift(e, t) {
        let r = e.isMac && !this.options.macOptionIsMeta && t.altKey && !t.ctrlKey && !t.metaKey || e.isWindows && t.altKey && t.ctrlKey && !t.metaKey || e.isWindows && t.getModifierState("AltGraph");
        return t.type === "keypress" ? r : r && (!t.keyCode || t.keyCode > 47)
    }
    _keyUp(e) {
        this._keyDownSeen = !1, !(this._customKeyEventHandler && this._customKeyEventHandler(e) === !1) && (mZ(e) || this.focus(), this.updateCursorStyle(e), this._keyPressHandled = !1)
    }
    _keyPress(e) {
        let t;
        if (this._keyPressHandled = !1, this._keyDownHandled || this._customKeyEventHandler && this._customKeyEventHandler(e) === !1) return !1;
        if (this.cancel(e), e.charCode) t = e.charCode;
        else if (e.which === null || e.which === void 0) t = e.keyCode;
        else if (e.which !== 0 && e.charCode !== 0) t = e.which;
        else return !1;
        return !t || (e.altKey || e.ctrlKey || e.metaKey) && !this._isThirdLevelShift(this.browser, e) ? !1 : (t = String.fromCharCode(t), this._onKey.fire({
            key: t,
            domEvent: e
        }), this._showCursor(), this.coreService.triggerDataEvent(t, !0), this._keyPressHandled = !0, this._unprocessedDeadKey = !1, !0)
    }
    _inputEvent(e) {
        if (e.data && e.inputType === "insertText" && (!e.composed || !this._keyDownSeen) && !this.optionsService.rawOptions.screenReaderMode) {
            if (this._keyPressHandled) return !1;
            this._unprocessedDeadKey = !1;
            let t = e.data;
            return this.coreService.triggerDataEvent(t, !0), this.cancel(e), !0
        }
        return !1
    }
    resize(e, t) {
        if (e === this.cols && t === this.rows) {
            this._charSizeService && !this._charSizeService.hasValidSize && this._charSizeService.measure();
            return
        }
        super.resize(e, t)
    }
    _afterResize(e, t) {
        var r;
        (r = this._charSizeService) == null || r.measure()
    }
    clear() {
        if (!(this.buffer.ybase === 0 && this.buffer.y === 0)) {
            this.buffer.clearAllMarkers(), this.buffer.lines.set(0, this.buffer.lines.get(this.buffer.ybase + this.buffer.y)), this.buffer.lines.length = 1, this.buffer.ydisp = 0, this.buffer.ybase = 0, this.buffer.y = 0;
            for (let e = 1; e < this.rows; e++) this.buffer.lines.push(this.buffer.getBlankLine(Ss));
            this._onScroll.fire({
                position: this.buffer.ydisp
            }), this.refresh(0, this.rows - 1)
        }
    }
    reset() {
        var t;
        this.options.rows = this.rows, this.options.cols = this.cols;
        let e = this._customKeyEventHandler;
        this._setup(), super.reset(), (t = this._selectionService) == null || t.reset(), this._decorationService.reset(), this._customKeyEventHandler = e, this.refresh(0, this.rows - 1)
    }
    clearTextureAtlas() {
        var e;
        (e = this._renderService) == null || e.clearTextureAtlas()
    }
    _reportFocus() {
        var e;
        (e = this.element) != null && e.classList.contains("focus") ? this.coreService.triggerDataEvent(ze.ESC + "[I") : this.coreService.triggerDataEvent(ze.ESC + "[O")
    }
    _reportWindowsOptions(e) {
        if (this._renderService) switch (e) {
            case 0:
                let t = this._renderService.dimensions.css.canvas.width.toFixed(0),
                    r = this._renderService.dimensions.css.canvas.height.toFixed(0);
                this.coreService.triggerDataEvent(`${ze.ESC}[4;${r};${t}t`);
                break;
            case 1:
                let s = this._renderService.dimensions.css.cell.width.toFixed(0),
                    i = this._renderService.dimensions.css.cell.height.toFixed(0);
                this.coreService.triggerDataEvent(`${ze.ESC}[6;${i};${s}t`);
                break
        }
    }
    cancel(e, t) {
        if (!(!this.options.cancelEvents && !t)) return e.preventDefault(), e.stopPropagation(), !1
    }
};

function mZ(e) {
    return e.keyCode === 16 || e.keyCode === 17 || e.keyCode === 18
}
