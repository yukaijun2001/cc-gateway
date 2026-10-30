var pZ = class {
        constructor() {
            this._addons = []
        }
        dispose() {
            for (let e = this._addons.length - 1; e >= 0; e--) this._addons[e].instance.dispose()
        }
        loadAddon(e, t) {
            let r = {
                instance: t,
                dispose: t.dispose,
                isDisposed: !1
            };
            this._addons.push(r), t.dispose = () => this._wrappedAddonDispose(r), t.activate(e)
        }
        _wrappedAddonDispose(e) {
            if (e.isDisposed) return;
            let t = -1;
            for (let r = 0; r < this._addons.length; r++)
                if (this._addons[r] === e) {
                    t = r;
                    break
                } if (t === -1) throw new Error("Could not dispose an addon that has not been loaded");
            e.isDisposed = !0, e.dispose.apply(e.instance), this._addons.splice(t, 1)
        }
    },
    xZ = class {
        constructor(e) {
            this._line = e
        }
        get isWrapped() {
            return this._line.isWrapped
        }
        get length() {
            return this._line.length
        }
        getCell(e, t) {
            if (!(e < 0 || e >= this._line.length)) return t ? (this._line.loadCell(e, t), t) : this._line.loadCell(e, new Bl)
        }
        translateToString(e, t, r) {
            return this._line.translateToString(e, t, r)
        }
    },
    lT = class {
        constructor(e, t) {
            this._buffer = e, this.type = t
        }
        init(e) {
            return this._buffer = e, this
        }
        get cursorY() {
            return this._buffer.y
        }
        get cursorX() {
            return this._buffer.x
        }
        get viewportY() {
            return this._buffer.ydisp
        }
        get baseY() {
            return this._buffer.ybase
        }
        get length() {
            return this._buffer.lines.length
        }
        getLine(e) {
            let t = this._buffer.lines.get(e);
            if (t) return new xZ(t)
        }
        getNullCell() {
            return new Bl
        }
    },
    gZ = class extends yr {
        constructor(e) {
            super(), this._core = e, this._onBufferChange = this._register(new tt), this.onBufferChange = this._onBufferChange.event, this._normal = new lT(this._core.buffers.normal, "normal"), this._alternate = new lT(this._core.buffers.alt, "alternate"), this._core.buffers.onBufferActivate(() => this._onBufferChange.fire(this.active))
        }
        get active() {
            if (this._core.buffers.active === this._core.buffers.normal) return this.normal;
            if (this._core.buffers.active === this._core.buffers.alt) return this.alternate;
            throw new Error("Active buffer is neither normal nor alternate")
        }
        get normal() {
            return this._normal.init(this._core.buffers.normal)
        }
        get alternate() {
            return this._alternate.init(this._core.buffers.alt)
        }
    },
    vZ = class {
        constructor(e) {
            this._core = e
        }
        registerCsiHandler(e, t) {
            return this._core.registerCsiHandler(e, r => t(r.toArray()))
        }
        addCsiHandler(e, t) {
            return this.registerCsiHandler(e, t)
        }
        registerDcsHandler(e, t) {
            return this._core.registerDcsHandler(e, (r, s) => t(r, s.toArray()))
        }
        addDcsHandler(e, t) {
            return this.registerDcsHandler(e, t)
        }
        registerEscHandler(e, t) {
            return this._core.registerEscHandler(e, t)
        }
        addEscHandler(e, t) {
            return this.registerEscHandler(e, t)
        }
        registerOscHandler(e, t) {
            return this._core.registerOscHandler(e, t)
        }
        addOscHandler(e, t) {
            return this.registerOscHandler(e, t)
        }
    },
    BZ = class {
        constructor(e) {
            this._core = e
        }
        register(e) {
            this._core.unicodeService.register(e)
        }
        get versions() {
            return this._core.unicodeService.versions
        }
        get activeVersion() {
            return this._core.unicodeService.activeVersion
        }
        set activeVersion(e) {
            this._core.unicodeService.activeVersion = e
        }
    },
    _Z = ["cols", "rows"],
    Xl = 0,
    yZ = class extends yr {
        constructor(e) {
            super(), this._core = this._register(new fZ(e)), this._addonManager = this._register(new pZ), this._publicOptions = {
                ...this._core.options
            };
            let t = s => this._core.options[s],
                r = (s, i) => {
                    this._checkReadonlyOptions(s), this._core.options[s] = i
                };
            for (let s in this._core.options) {
                let i = {
                    get: t.bind(this, s),
                    set: r.bind(this, s)
                };
                Object.defineProperty(this._publicOptions, s, i)
            }
        }
        _checkReadonlyOptions(e) {
            if (_Z.includes(e)) throw new Error(`Option "${e}" can only be set in the constructor`)
        }
        _checkProposedApi() {
            if (!this._core.optionsService.rawOptions.allowProposedApi) throw new Error("You must set the allowProposedApi option to true to use proposed API")
        }
        get onBell() {
            return this._core.onBell
        }
        get onBinary() {
            return this._core.onBinary
        }
        get onCursorMove() {
            return this._core.onCursorMove
        }
        get onData() {
            return this._core.onData
        }
        get onKey() {
            return this._core.onKey
        }
        get onLineFeed() {
            return this._core.onLineFeed
        }
        get onRender() {
            return this._core.onRender
        }
        get onResize() {
            return this._core.onResize
        }
        get onScroll() {
            return this._core.onScroll
        }
        get onSelectionChange() {
            return this._core.onSelectionChange
        }
        get onTitleChange() {
            return this._core.onTitleChange
        }
        get onWriteParsed() {
            return this._core.onWriteParsed
        }
        get element() {
            return this._core.element
        }
        get parser() {
            return this._parser || (this._parser = new vZ(this._core)), this._parser
        }
        get unicode() {
            return this._checkProposedApi(), new BZ(this._core)
        }
        get textarea() {
            return this._core.textarea
        }
        get rows() {
            return this._core.rows
        }
        get cols() {
            return this._core.cols
        }
        get buffer() {
            return this._buffer || (this._buffer = this._register(new gZ(this._core))), this._buffer
        }
        get markers() {
            return this._checkProposedApi(), this._core.markers
        }
        get modes() {
            let e = this._core.coreService.decPrivateModes,
                t = "none";
            switch (this._core.coreMouseService.activeProtocol) {
                case "X10":
                    t = "x10";
                    break;
                case "VT200":
                    t = "vt200";
                    break;
                case "DRAG":
                    t = "drag";
                    break;
                case "ANY":
                    t = "any";
                    break
            }
            return {
                applicationCursorKeysMode: e.applicationCursorKeys,
                applicationKeypadMode: e.applicationKeypad,
                bracketedPasteMode: e.bracketedPasteMode,
                insertMode: this._core.coreService.modes.insertMode,
                mouseTrackingMode: t,
                originMode: e.origin,
                reverseWraparoundMode: e.reverseWraparound,
                sendFocusMode: e.sendFocus,
                synchronizedOutputMode: e.synchronizedOutput,
                wraparoundMode: e.wraparound
            }
        }
        get options() {
            return this._publicOptions
        }
        set options(e) {
            for (let t in e) this._publicOptions[t] = e[t]
        }
        blur() {
            this._core.blur()
        }
        focus() {
            this._core.focus()
        }
        input(e, t = !0) {
            this._core.input(e, t)
        }
        resize(e, t) {
            this._verifyIntegers(e, t), this._core.resize(e, t)
        }
        open(e) {
            this._core.open(e)
        }
        attachCustomKeyEventHandler(e) {
            this._core.attachCustomKeyEventHandler(e)
        }
        attachCustomWheelEventHandler(e) {
            this._core.attachCustomWheelEventHandler(e)
        }
        registerLinkProvider(e) {
            return this._core.registerLinkProvider(e)
        }
        registerCharacterJoiner(e) {
            return this._checkProposedApi(), this._core.registerCharacterJoiner(e)
        }
        deregisterCharacterJoiner(e) {
            this._checkProposedApi(), this._core.deregisterCharacterJoiner(e)
        }
        registerMarker(e = 0) {
            return this._verifyIntegers(e), this._core.registerMarker(e)
        }
        registerDecoration(e) {
            return this._checkProposedApi(), this._verifyPositiveIntegers(e.x ?? 0, e.width ?? 0, e.height ?? 0), this._core.registerDecoration(e)
        }
        hasSelection() {
            return this._core.hasSelection()
        }
        select(e, t, r) {
            this._verifyIntegers(e, t, r), this._core.select(e, t, r)
        }
        getSelection() {
            return this._core.getSelection()
        }
        getSelectionPosition() {
            return this._core.getSelectionPosition()
        }
        clearSelection() {
            this._core.clearSelection()
        }
        selectAll() {
            this._core.selectAll()
        }
        selectLines(e, t) {
            this._verifyIntegers(e, t), this._core.selectLines(e, t)
        }
        dispose() {
            super.dispose()
        }
        scrollLines(e) {
            this._verifyIntegers(e), this._core.scrollLines(e)
        }
        scrollPages(e) {
            this._verifyIntegers(e), this._core.scrollPages(e)
        }
        scrollToTop() {
            this._core.scrollToTop()
        }
        scrollToBottom() {
            this._core.scrollToBottom()
        }
        scrollToLine(e) {
            this._verifyIntegers(e), this._core.scrollToLine(e)
        }
        clear() {
            this._core.clear()
        }
        write(e, t) {
            this._core.write(e, t)
        }
        writeln(e, t) {
            this._core.write(e), this._core.write(`\r
`, t)
        }
        paste(e) {
            this._core.paste(e)
        }
        refresh(e, t) {
            this._verifyIntegers(e, t), this._core.refresh(e, t)
        }
        reset() {
            this._core.reset()
        }
        clearTextureAtlas() {
            this._core.clearTextureAtlas()
        }
        loadAddon(e) {
            this._addonManager.loadAddon(this, e)
        }
        static get strings() {
            return {
                get promptLabel() {
                    return pj.get()
                },
                set promptLabel(e) {
                    pj.set(e)
                },
                get tooMuchOutput() {
                    return xj.get()
                },
                set tooMuchOutput(e) {
                    xj.set(e)
                }
            }
        }
        _verifyIntegers(...e) {
            for (Xl of e)
                if (Xl === 1 / 0 || isNaN(Xl) || Xl % 1 !== 0) throw new Error("This API only accepts integers")
        }
        _verifyPositiveIntegers(...e) {
            for (Xl of e)
                if (Xl && (Xl === 1 / 0 || isNaN(Xl) || Xl % 1 !== 0 || Xl < 0)) throw new Error("This API only accepts positive integers")
        }
    };
const bZ = {
    connecting: "连接中…",
    open: "已连接",
    closed: "已断开",
    error: "连接失败"
};

