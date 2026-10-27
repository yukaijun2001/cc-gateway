var Xj = class extends yr {
    constructor(e, t, r, s, i) {
        super(), this._element = e, this._mouseService = t, this._renderService = r, this._bufferService = s, this._linkProviderService = i, this._linkCacheDisposables = [], this._isMouseOut = !0, this._wasResized = !1, this._activeLine = -1, this._onShowLinkUnderline = this._register(new tt), this.onShowLinkUnderline = this._onShowLinkUnderline.event, this._onHideLinkUnderline = this._register(new tt), this.onHideLinkUnderline = this._onHideLinkUnderline.event, this._register(Kn(() => {
            var a;
            Od(this._linkCacheDisposables), this._linkCacheDisposables.length = 0, this._lastMouseEvent = void 0, (a = this._activeProviderReplies) == null || a.clear()
        })), this._register(this._bufferService.onResize(() => {
            this._clearCurrentLink(), this._wasResized = !0
        })), this._register(nr(this._element, "mouseleave", () => {
            this._isMouseOut = !0, this._clearCurrentLink()
        })), this._register(nr(this._element, "mousemove", this._handleMouseMove.bind(this))), this._register(nr(this._element, "mousedown", this._handleMouseDown.bind(this))), this._register(nr(this._element, "mouseup", this._handleMouseUp.bind(this)))
    }
    get currentLink() {
        return this._currentLink
    }
    _handleMouseMove(e) {
        this._lastMouseEvent = e;
        let t = this._positionFromMouseEvent(e, this._element, this._mouseService);
        if (!t) return;
        this._isMouseOut = !1;
        let r = e.composedPath();
        for (let s = 0; s < r.length; s++) {
            let i = r[s];
            if (i.classList.contains("xterm")) break;
            if (i.classList.contains("xterm-hover")) return
        }(!this._lastBufferCell || t.x !== this._lastBufferCell.x || t.y !== this._lastBufferCell.y) && (this._handleHover(t), this._lastBufferCell = t)
    }
    _handleHover(e) {
        if (this._activeLine !== e.y || this._wasResized) {
            this._clearCurrentLink(), this._askForLink(e, !1), this._wasResized = !1;
            return
        }
        this._currentLink && this._linkAtPosition(this._currentLink.link, e) || (this._clearCurrentLink(), this._askForLink(e, !0))
    }
    _askForLink(e, t) {
        var s, i;
        (!this._activeProviderReplies || !t) && ((s = this._activeProviderReplies) == null || s.forEach(a => {
            a == null || a.forEach(o => {
                o.link.dispose && o.link.dispose()
            })
        }), this._activeProviderReplies = new Map, this._activeLine = e.y);
        let r = !1;
        for (let [a, o] of this._linkProviderService.linkProviders.entries()) t ? (i = this._activeProviderReplies) != null && i.get(a) && (r = this._checkLinkProviderResult(a, e, r)) : o.provideLinks(e.y, u => {
            var h, m;
            if (this._isMouseOut) return;
            let d = u == null ? void 0 : u.map(x => ({
                link: x
            }));
            (h = this._activeProviderReplies) == null || h.set(a, d), r = this._checkLinkProviderResult(a, e, r), ((m = this._activeProviderReplies) == null ? void 0 : m.size) === this._linkProviderService.linkProviders.length && this._removeIntersectingLinks(e.y, this._activeProviderReplies)
        })
    }
    _removeIntersectingLinks(e, t) {
        let r = new Set;
        for (let s = 0; s < t.size; s++) {
            let i = t.get(s);
            if (i)
                for (let a = 0; a < i.length; a++) {
                    let o = i[a],
                        u = o.link.range.start.y < e ? 0 : o.link.range.start.x,
                        d = o.link.range.end.y > e ? this._bufferService.cols : o.link.range.end.x;
                    for (let h = u; h <= d; h++) {
                        if (r.has(h)) {
                            i.splice(a--, 1);
                            break
                        }
                        r.add(h)
                    }
                }
        }
    }
    _checkLinkProviderResult(e, t, r) {
        var a;
        if (!this._activeProviderReplies) return r;
        let s = this._activeProviderReplies.get(e),
            i = !1;
        for (let o = 0; o < e; o++)(!this._activeProviderReplies.has(o) || this._activeProviderReplies.get(o)) && (i = !0);
        if (!i && s) {
            let o = s.find(u => this._linkAtPosition(u.link, t));
            o && (r = !0, this._handleNewLink(o))
        }
        if (this._activeProviderReplies.size === this._linkProviderService.linkProviders.length && !r)
            for (let o = 0; o < this._activeProviderReplies.size; o++) {
                let u = (a = this._activeProviderReplies.get(o)) == null ? void 0 : a.find(d => this._linkAtPosition(d.link, t));
                if (u) {
                    r = !0, this._handleNewLink(u);
                    break
                }
            }
        return r
    }
    _handleMouseDown() {
        this._mouseDownLink = this._currentLink
    }
    _handleMouseUp(e) {
        if (!this._currentLink) return;
        let t = this._positionFromMouseEvent(e, this._element, this._mouseService);
        t && this._mouseDownLink && hZ(this._mouseDownLink.link, this._currentLink.link) && this._linkAtPosition(this._currentLink.link, t) && this._currentLink.link.activate(e, this._currentLink.link.text)
    }
    _clearCurrentLink(e, t) {
        !this._currentLink || !this._lastMouseEvent || (!e || !t || this._currentLink.link.range.start.y >= e && this._currentLink.link.range.end.y <= t) && (this._linkLeave(this._element, this._currentLink.link, this._lastMouseEvent), this._currentLink = void 0, Od(this._linkCacheDisposables), this._linkCacheDisposables.length = 0)
    }
    _handleNewLink(e) {
        if (!this._lastMouseEvent) return;
        let t = this._positionFromMouseEvent(this._lastMouseEvent, this._element, this._mouseService);
        t && this._linkAtPosition(e.link, t) && (this._currentLink = e, this._currentLink.state = {
            decorations: {
                underline: e.link.decorations === void 0 ? !0 : e.link.decorations.underline,
                pointerCursor: e.link.decorations === void 0 ? !0 : e.link.decorations.pointerCursor
            },
            isHovered: !0
        }, this._linkHover(this._element, e.link, this._lastMouseEvent), e.link.decorations = {}, Object.defineProperties(e.link.decorations, {
            pointerCursor: {
                get: () => {
                    var r, s;
                    return (s = (r = this._currentLink) == null ? void 0 : r.state) == null ? void 0 : s.decorations.pointerCursor
                },
                set: r => {
                    var s;
                    (s = this._currentLink) != null && s.state && this._currentLink.state.decorations.pointerCursor !== r && (this._currentLink.state.decorations.pointerCursor = r, this._currentLink.state.isHovered && this._element.classList.toggle("xterm-cursor-pointer", r))
                }
            },
            underline: {
                get: () => {
                    var r, s;
                    return (s = (r = this._currentLink) == null ? void 0 : r.state) == null ? void 0 : s.decorations.underline
                },
                set: r => {
                    var s, i, a;
                    (s = this._currentLink) != null && s.state && ((a = (i = this._currentLink) == null ? void 0 : i.state) == null ? void 0 : a.decorations.underline) !== r && (this._currentLink.state.decorations.underline = r, this._currentLink.state.isHovered && this._fireUnderlineEvent(e.link, r))
                }
            }
        }), this._linkCacheDisposables.push(this._renderService.onRenderedViewportChange(r => {
            if (!this._currentLink) return;
            let s = r.start === 0 ? 0 : r.start + 1 + this._bufferService.buffer.ydisp,
                i = this._bufferService.buffer.ydisp + 1 + r.end;
            if (this._currentLink.link.range.start.y >= s && this._currentLink.link.range.end.y <= i && (this._clearCurrentLink(s, i), this._lastMouseEvent)) {
                let a = this._positionFromMouseEvent(this._lastMouseEvent, this._element, this._mouseService);
                a && this._askForLink(a, !1)
            }
        })))
    }
    _linkHover(e, t, r) {
        var s;
        (s = this._currentLink) != null && s.state && (this._currentLink.state.isHovered = !0, this._currentLink.state.decorations.underline && this._fireUnderlineEvent(t, !0), this._currentLink.state.decorations.pointerCursor && e.classList.add("xterm-cursor-pointer")), t.hover && t.hover(r, t.text)
    }
    _fireUnderlineEvent(e, t) {
        let r = e.range,
            s = this._bufferService.buffer.ydisp,
            i = this._createLinkUnderlineEvent(r.start.x - 1, r.start.y - s - 1, r.end.x, r.end.y - s - 1, void 0);
        (t ? this._onShowLinkUnderline : this._onHideLinkUnderline).fire(i)
    }
    _linkLeave(e, t, r) {
        var s;
        (s = this._currentLink) != null && s.state && (this._currentLink.state.isHovered = !1, this._currentLink.state.decorations.underline && this._fireUnderlineEvent(t, !1), this._currentLink.state.decorations.pointerCursor && e.classList.remove("xterm-cursor-pointer")), t.leave && t.leave(r, t.text)
    }
    _linkAtPosition(e, t) {
        let r = e.range.start.y * this._bufferService.cols + e.range.start.x,
            s = e.range.end.y * this._bufferService.cols + e.range.end.x,
            i = t.y * this._bufferService.cols + t.x;
        return r <= i && i <= s
    }
    _positionFromMouseEvent(e, t, r) {
        let s = r.getCoords(e, t, this._bufferService.cols, this._bufferService.rows);
        if (s) return {
            x: s[0],
            y: s[1] + this._bufferService.buffer.ydisp
        }
    }
    _createLinkUnderlineEvent(e, t, r, s, i) {
        return {
            x1: e,
            y1: t,
            x2: r,
            y2: s,
            cols: this._bufferService.cols,
            fg: i
        }
    }
};
Xj = ls([ft(1, Fk), ft(2, xc), ft(3, Yi), ft(4, fF)], Xj);

function hZ(e, t) {
    return e.text === t.text && e.range.start.x === t.range.start.x && e.range.start.y === t.range.start.y && e.range.end.x === t.range.end.x && e.range.end.y === t.range.end.y
}
