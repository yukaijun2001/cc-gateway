var Mj = class extends yr {
    constructor(e, t, r, s, i) {
        super(), this._screenElement = e, this._bufferService = t, this._coreBrowserService = r, this._decorationService = s, this._renderService = i, this._decorationElements = new Map, this._altBufferIsActive = !1, this._dimensionsChanged = !1, this._container = document.createElement("div"), this._container.classList.add("xterm-decoration-container"), this._screenElement.appendChild(this._container), this._register(this._renderService.onRenderedViewportChange(() => this._doRefreshDecorations())), this._register(this._renderService.onDimensionsChange(() => {
            this._dimensionsChanged = !0, this._queueRefresh()
        })), this._register(this._coreBrowserService.onDprChange(() => this._queueRefresh())), this._register(this._bufferService.buffers.onBufferActivate(() => {
            this._altBufferIsActive = this._bufferService.buffer === this._bufferService.buffers.alt
        })), this._register(this._decorationService.onDecorationRegistered(() => this._queueRefresh())), this._register(this._decorationService.onDecorationRemoved(a => this._removeDecoration(a))), this._register(Kn(() => {
            this._container.remove(), this._decorationElements.clear()
        }))
    }
    _queueRefresh() {
        this._animationFrame === void 0 && (this._animationFrame = this._renderService.addRefreshCallback(() => {
            this._doRefreshDecorations(), this._animationFrame = void 0
        }))
    }
    _doRefreshDecorations() {
        for (let e of this._decorationService.decorations) this._renderDecoration(e);
        this._dimensionsChanged = !1
    }
    _renderDecoration(e) {
        this._refreshStyle(e), this._dimensionsChanged && this._refreshXPosition(e)
    }
    _createElement(e) {
        var s;
        let t = this._coreBrowserService.mainDocument.createElement("div");
        t.classList.add("xterm-decoration"), t.classList.toggle("xterm-decoration-top-layer", ((s = e == null ? void 0 : e.options) == null ? void 0 : s.layer) === "top"), t.style.width = `${Math.round((e.options.width||1)*this._renderService.dimensions.css.cell.width)}px`, t.style.height = `${(e.options.height||1)*this._renderService.dimensions.css.cell.height}px`, t.style.top = `${(e.marker.line-this._bufferService.buffers.active.ydisp)*this._renderService.dimensions.css.cell.height}px`, t.style.lineHeight = `${this._renderService.dimensions.css.cell.height}px`;
        let r = e.options.x ?? 0;
        return r && r > this._bufferService.cols && (t.style.display = "none"), this._refreshXPosition(e, t), t
    }
    _refreshStyle(e) {
        let t = e.marker.line - this._bufferService.buffers.active.ydisp;
        if (t < 0 || t >= this._bufferService.rows) e.element && (e.element.style.display = "none", e.onRenderEmitter.fire(e.element));
        else {
            let r = this._decorationElements.get(e);
            r || (r = this._createElement(e), e.element = r, this._decorationElements.set(e, r), this._container.appendChild(r), e.onDispose(() => {
                this._decorationElements.delete(e), r.remove()
            })), r.style.display = this._altBufferIsActive ? "none" : "block", this._altBufferIsActive || (r.style.width = `${Math.round((e.options.width||1)*this._renderService.dimensions.css.cell.width)}px`, r.style.height = `${(e.options.height||1)*this._renderService.dimensions.css.cell.height}px`, r.style.top = `${t*this._renderService.dimensions.css.cell.height}px`, r.style.lineHeight = `${this._renderService.dimensions.css.cell.height}px`), e.onRenderEmitter.fire(r)
        }
    }
    _refreshXPosition(e, t = e.element) {
        if (!t) return;
        let r = e.options.x ?? 0;
        (e.options.anchor || "left") === "right" ? t.style.right = r ? `${r*this._renderService.dimensions.css.cell.width}px` : "": t.style.left = r ? `${r*this._renderService.dimensions.css.cell.width}px` : ""
    }
    _removeDecoration(e) {
        var t;
        (t = this._decorationElements.get(e)) == null || t.remove(), this._decorationElements.delete(e), e.dispose()
    }
};
Mj = ls([ft(1, Yi), ft(2, pc), ft(3, qx), ft(4, xc)], Mj);
