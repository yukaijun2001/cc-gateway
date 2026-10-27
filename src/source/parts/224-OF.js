var OF = class extends yr {
        constructor() {
            super(...arguments), this._result = {
                width: 0,
                height: 0
            }
        }
        _validateAndSet(e, t) {
            e !== void 0 && e > 0 && t !== void 0 && t > 0 && (this._result.width = e, this._result.height = t)
        }
    },
    QX = class extends OF {
        constructor(e, t, r) {
            super(), this._document = e, this._parentElement = t, this._optionsService = r, this._measureElement = this._document.createElement("span"), this._measureElement.classList.add("xterm-char-measure-element"), this._measureElement.textContent = "W".repeat(32), this._measureElement.setAttribute("aria-hidden", "true"), this._measureElement.style.whiteSpace = "pre", this._measureElement.style.fontKerning = "none", this._parentElement.appendChild(this._measureElement)
        }
        measure() {
            return this._measureElement.style.fontFamily = this._optionsService.rawOptions.fontFamily, this._measureElement.style.fontSize = `${this._optionsService.rawOptions.fontSize}px`, this._validateAndSet(Number(this._measureElement.offsetWidth) / 32, Number(this._measureElement.offsetHeight)), this._result
        }
    },
    ZX = class extends OF {
        constructor(e) {
            super(), this._optionsService = e, this._canvas = new OffscreenCanvas(100, 100), this._ctx = this._canvas.getContext("2d");
            let t = this._ctx.measureText("W");
            if (!("width" in t && "fontBoundingBoxAscent" in t && "fontBoundingBoxDescent" in t)) throw new Error("Required font metrics not supported")
        }
        measure() {
            this._ctx.font = `${this._optionsService.rawOptions.fontSize}px ${this._optionsService.rawOptions.fontFamily}`;
            let e = this._ctx.measureText("W");
            return this._validateAndSet(e.width, e.fontBoundingBoxAscent + e.fontBoundingBoxDescent), this._result
        }
    },
    eQ = class extends yr {
        constructor(e, t, r) {
            super(), this._textarea = e, this._window = t, this.mainDocument = r, this._isFocused = !1, this._cachedIsFocused = void 0, this._screenDprMonitor = this._register(new tQ(this._window)), this._onDprChange = this._register(new tt), this.onDprChange = this._onDprChange.event, this._onWindowChange = this._register(new tt), this.onWindowChange = this._onWindowChange.event, this._register(this.onWindowChange(s => this._screenDprMonitor.setWindow(s))), this._register(Ci.forward(this._screenDprMonitor.onDprChange, this._onDprChange)), this._register(nr(this._textarea, "focus", () => this._isFocused = !0)), this._register(nr(this._textarea, "blur", () => this._isFocused = !1))
        }
        get window() {
            return this._window
        }
        set window(e) {
            this._window !== e && (this._window = e, this._onWindowChange.fire(this._window))
        }
        get dpr() {
            return this.window.devicePixelRatio
        }
        get isFocused() {
            return this._cachedIsFocused === void 0 && (this._cachedIsFocused = this._isFocused && this._textarea.ownerDocument.hasFocus(), queueMicrotask(() => this._cachedIsFocused = void 0)), this._cachedIsFocused
        }
    },
    tQ = class extends yr {
        constructor(e) {
            super(), this._parentWindow = e, this._windowResizeListener = this._register(new yf), this._onDprChange = this._register(new tt), this.onDprChange = this._onDprChange.event, this._outerListener = () => this._setDprAndFireIfDiffers(), this._currentDevicePixelRatio = this._parentWindow.devicePixelRatio, this._updateDpr(), this._setWindowResizeListener(), this._register(Kn(() => this.clearListener()))
        }
        setWindow(e) {
            this._parentWindow = e, this._setWindowResizeListener(), this._setDprAndFireIfDiffers()
        }
        _setWindowResizeListener() {
            this._windowResizeListener.value = nr(this._parentWindow, "resize", () => this._setDprAndFireIfDiffers())
        }
        _setDprAndFireIfDiffers() {
            this._parentWindow.devicePixelRatio !== this._currentDevicePixelRatio && this._onDprChange.fire(this._parentWindow.devicePixelRatio), this._updateDpr()
        }
        _updateDpr() {
            var e;
            this._outerListener && ((e = this._resolutionMediaMatchList) == null || e.removeListener(this._outerListener), this._currentDevicePixelRatio = this._parentWindow.devicePixelRatio, this._resolutionMediaMatchList = this._parentWindow.matchMedia(`screen and (resolution: ${this._parentWindow.devicePixelRatio}dppx)`), this._resolutionMediaMatchList.addListener(this._outerListener))
        }
        clearListener() {
            !this._resolutionMediaMatchList || !this._outerListener || (this._resolutionMediaMatchList.removeListener(this._outerListener), this._resolutionMediaMatchList = void 0, this._outerListener = void 0)
        }
    },
    rQ = class extends yr {
        constructor() {
            super(), this.linkProviders = [], this._register(Kn(() => this.linkProviders.length = 0))
        }
        registerLinkProvider(e) {
            return this.linkProviders.push(e), {
                dispose: () => {
                    let t = this.linkProviders.indexOf(e);
                    t !== -1 && this.linkProviders.splice(t, 1)
                }
            }
        }
    };

function Kk(e, t, r) {
    let s = r.getBoundingClientRect(),
        i = e.getComputedStyle(r),
        a = parseInt(i.getPropertyValue("padding-left")),
        o = parseInt(i.getPropertyValue("padding-top"));
    return [t.clientX - s.left - a, t.clientY - s.top - o]
}

function nQ(e, t, r, s, i, a, o, u, d) {
    if (!a) return;
    let h = Kk(e, t, r);
    if (h) return h[0] = Math.ceil((h[0] + (d ? o / 2 : 0)) / o), h[1] = Math.ceil(h[1] / u), h[0] = Math.min(Math.max(h[0], 1), s + (d ? 1 : 0)), h[1] = Math.min(Math.max(h[1], 1), i), h
}
