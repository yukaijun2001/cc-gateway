var UX = class {
        constructor() {
            this._zones = [], this._zonePool = [], this._zonePoolIndex = 0, this._linePadding = {
                full: 0,
                left: 0,
                center: 0,
                right: 0
            }
        }
        get zones() {
            return this._zonePool.length = Math.min(this._zonePool.length, this._zones.length), this._zones
        }
        clear() {
            this._zones.length = 0, this._zonePoolIndex = 0
        }
        addDecoration(e) {
            if (e.options.overviewRulerOptions) {
                for (let t of this._zones)
                    if (t.color === e.options.overviewRulerOptions.color && t.position === e.options.overviewRulerOptions.position) {
                        if (this._lineIntersectsZone(t, e.marker.line)) return;
                        if (this._lineAdjacentToZone(t, e.marker.line, e.options.overviewRulerOptions.position)) {
                            this._addLineToZone(t, e.marker.line);
                            return
                        }
                    } if (this._zonePoolIndex < this._zonePool.length) {
                    this._zonePool[this._zonePoolIndex].color = e.options.overviewRulerOptions.color, this._zonePool[this._zonePoolIndex].position = e.options.overviewRulerOptions.position, this._zonePool[this._zonePoolIndex].startBufferLine = e.marker.line, this._zonePool[this._zonePoolIndex].endBufferLine = e.marker.line, this._zones.push(this._zonePool[this._zonePoolIndex++]);
                    return
                }
                this._zones.push({
                    color: e.options.overviewRulerOptions.color,
                    position: e.options.overviewRulerOptions.position,
                    startBufferLine: e.marker.line,
                    endBufferLine: e.marker.line
                }), this._zonePool.push(this._zones[this._zones.length - 1]), this._zonePoolIndex++
            }
        }
        setPadding(e) {
            this._linePadding = e
        }
        _lineIntersectsZone(e, t) {
            return t >= e.startBufferLine && t <= e.endBufferLine
        }
        _lineAdjacentToZone(e, t, r) {
            return t >= e.startBufferLine - this._linePadding[r || "full"] && t <= e.endBufferLine + this._linePadding[r || "full"]
        }
        _addLineToZone(e, t) {
            e.startBufferLine = Math.min(e.startBufferLine, t), e.endBufferLine = Math.max(e.endBufferLine, t)
        }
    },
    Yl = {
        full: 0,
        left: 0,
        center: 0,
        right: 0
    },
    su = {
        full: 0,
        left: 0,
        center: 0,
        right: 0
    },
    Wm = {
        full: 0,
        left: 0,
        center: 0,
        right: 0
    },
    ZB = class extends yr {
        constructor(e, t, r, s, i, a, o, u) {
            var h;
            super(), this._viewportElement = e, this._screenElement = t, this._bufferService = r, this._decorationService = s, this._renderService = i, this._optionsService = a, this._themeService = o, this._coreBrowserService = u, this._colorZoneStore = new UX, this._shouldUpdateDimensions = !0, this._shouldUpdateAnchor = !0, this._lastKnownBufferLength = 0, this._canvas = this._coreBrowserService.mainDocument.createElement("canvas"), this._canvas.classList.add("xterm-decoration-overview-ruler"), this._refreshCanvasDimensions(), (h = this._viewportElement.parentElement) == null || h.insertBefore(this._canvas, this._viewportElement), this._register(Kn(() => {
                var m;
                return (m = this._canvas) == null ? void 0 : m.remove()
            }));
            let d = this._canvas.getContext("2d");
            if (d) this._ctx = d;
            else throw new Error("Ctx cannot be null");
            this._register(this._decorationService.onDecorationRegistered(() => this._queueRefresh(void 0, !0))), this._register(this._decorationService.onDecorationRemoved(() => this._queueRefresh(void 0, !0))), this._register(this._renderService.onRenderedViewportChange(() => this._queueRefresh())), this._register(this._bufferService.buffers.onBufferActivate(() => {
                this._canvas.style.display = this._bufferService.buffer === this._bufferService.buffers.alt ? "none" : "block"
            })), this._register(this._bufferService.onScroll(() => {
                this._lastKnownBufferLength !== this._bufferService.buffers.normal.lines.length && (this._refreshDrawHeightConstants(), this._refreshColorZonePadding())
            })), this._register(this._renderService.onRender(() => {
                (!this._containerHeight || this._containerHeight !== this._screenElement.clientHeight) && (this._queueRefresh(!0), this._containerHeight = this._screenElement.clientHeight)
            })), this._register(this._coreBrowserService.onDprChange(() => this._queueRefresh(!0))), this._register(this._optionsService.onSpecificOptionChange("overviewRuler", () => this._queueRefresh(!0))), this._register(this._themeService.onChangeColors(() => this._queueRefresh())), this._queueRefresh(!0)
        }
        get _width() {
            var e;
            return ((e = this._optionsService.options.overviewRuler) == null ? void 0 : e.width) || 0
        }
        _refreshDrawConstants() {
            let e = Math.floor((this._canvas.width - 1) / 3),
                t = Math.ceil((this._canvas.width - 1) / 3);
            su.full = this._canvas.width, su.left = e, su.center = t, su.right = e, this._refreshDrawHeightConstants(), Wm.full = 1, Wm.left = 1, Wm.center = 1 + su.left, Wm.right = 1 + su.left + su.center
        }
        _refreshDrawHeightConstants() {
            Yl.full = Math.round(2 * this._coreBrowserService.dpr);
            let e = this._canvas.height / this._bufferService.buffer.lines.length,
                t = Math.round(Math.max(Math.min(e, 12), 6) * this._coreBrowserService.dpr);
            Yl.left = t, Yl.center = t, Yl.right = t
        }
        _refreshColorZonePadding() {
            this._colorZoneStore.setPadding({
                full: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * Yl.full),
                left: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * Yl.left),
                center: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * Yl.center),
                right: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * Yl.right)
            }), this._lastKnownBufferLength = this._bufferService.buffers.normal.lines.length
        }
        _refreshCanvasDimensions() {
            this._canvas.style.width = `${this._width}px`, this._canvas.width = Math.round(this._width * this._coreBrowserService.dpr), this._canvas.style.height = `${this._screenElement.clientHeight}px`, this._canvas.height = Math.round(this._screenElement.clientHeight * this._coreBrowserService.dpr), this._refreshDrawConstants(), this._refreshColorZonePadding()
        }
        _refreshDecorations() {
            this._shouldUpdateDimensions && this._refreshCanvasDimensions(), this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height), this._colorZoneStore.clear();
            for (let t of this._decorationService.decorations) this._colorZoneStore.addDecoration(t);
            this._ctx.lineWidth = 1, this._renderRulerOutline();
            let e = this._colorZoneStore.zones;
            for (let t of e) t.position !== "full" && this._renderColorZone(t);
            for (let t of e) t.position === "full" && this._renderColorZone(t);
            this._shouldUpdateDimensions = !1, this._shouldUpdateAnchor = !1
        }
        _renderRulerOutline() {
            this._ctx.fillStyle = this._themeService.colors.overviewRulerBorder.css, this._ctx.fillRect(0, 0, 1, this._canvas.height), this._optionsService.rawOptions.overviewRuler.showTopBorder && this._ctx.fillRect(1, 0, this._canvas.width - 1, 1), this._optionsService.rawOptions.overviewRuler.showBottomBorder && this._ctx.fillRect(1, this._canvas.height - 1, this._canvas.width - 1, this._canvas.height)
        }
        _renderColorZone(e) {
            this._ctx.fillStyle = e.color, this._ctx.fillRect(Wm[e.position || "full"], Math.round((this._canvas.height - 1) * (e.startBufferLine / this._bufferService.buffers.active.lines.length) - Yl[e.position || "full"] / 2), su[e.position || "full"], Math.round((this._canvas.height - 1) * ((e.endBufferLine - e.startBufferLine) / this._bufferService.buffers.active.lines.length) + Yl[e.position || "full"]))
        }
        _queueRefresh(e, t) {
            this._shouldUpdateDimensions = e || this._shouldUpdateDimensions, this._shouldUpdateAnchor = t || this._shouldUpdateAnchor, this._animationFrame === void 0 && (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => {
                this._refreshDecorations(), this._animationFrame = void 0
            }))
        }
    };
ZB = ls([ft(2, Yi), ft(3, qx), ft(4, xc), ft(5, Xi), ft(6, Mf), ft(7, pc)], ZB);
var ze;
(e => (e.NUL = "\0", e.SOH = "", e.STX = "", e.ETX = "", e.EOT = "", e.ENQ = "", e.ACK = "", e.BEL = "\x07", e.BS = "\b", e.HT = "	", e.LF = `
`, e.VT = "\v", e.FF = "\f", e.CR = "\r", e.SO = "", e.SI = "", e.DLE = "", e.DC1 = "", e.DC2 = "", e.DC3 = "", e.DC4 = "", e.NAK = "", e.SYN = "", e.ETB = "", e.CAN = "", e.EM = "", e.SUB = "", e.ESC = "\x1B", e.FS = "", e.GS = "", e.RS = "", e.US = "", e.SP = " ", e.DEL = ""))(ze || (ze = {}));
var NB;
(e => (e.PAD = "", e.HOP = "", e.BPH = "", e.NBH = "", e.IND = "", e.NEL = "", e.SSA = "", e.ESA = "", e.HTS = "", e.HTJ = "", e.VTS = "", e.PLD = "", e.PLU = "", e.RI = "", e.SS2 = "", e.SS3 = "", e.DCS = "", e.PU1 = "", e.PU2 = "", e.STS = "", e.CCH = "", e.MW = "", e.SPA = "", e.EPA = "", e.SOS = "", e.SGCI = "", e.SCI = "", e.CSI = "", e.ST = "", e.OSC = "", e.PM = "", e.APC = ""))(NB || (NB = {}));
var DF;
(e => e.ST = `${ze.ESC}\\`)(DF || (DF = {}));
