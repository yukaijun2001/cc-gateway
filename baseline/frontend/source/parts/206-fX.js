var fX = class {
        static getSameOriginWindowChain(e) {
            let t = j3.get(e);
            if (!t) {
                t = [], j3.set(e, t);
                let r = e,
                    s;
                do s = hX(r), s ? t.push({
                    window: new WeakRef(r),
                    iframeElement: r.frameElement || null
                }) : t.push({
                    window: new WeakRef(r),
                    iframeElement: null
                }), r = s; while (r)
            }
            return t.slice(0)
        }
        static getPositionOfChildWindowRelativeToAncestorWindow(e, t) {
            if (!t || e === t) return {
                top: 0,
                left: 0
            };
            let r = 0,
                s = 0,
                i = this.getSameOriginWindowChain(e);
            for (let a of i) {
                let o = a.window.deref();
                if (r += (o == null ? void 0 : o.scrollY) ?? 0, s += (o == null ? void 0 : o.scrollX) ?? 0, o === t || !a.iframeElement) break;
                let u = a.iframeElement.getBoundingClientRect();
                r += u.top, s += u.left
            }
            return {
                top: r,
                left: s
            }
        }
    },
    Tv = class {
        constructor(e, t) {
            this.timestamp = Date.now(), this.browserEvent = t, this.leftButton = t.button === 0, this.middleButton = t.button === 1, this.rightButton = t.button === 2, this.buttons = t.buttons, this.target = t.target, this.detail = t.detail || 1, t.type === "dblclick" && (this.detail = 2), this.ctrlKey = t.ctrlKey, this.shiftKey = t.shiftKey, this.altKey = t.altKey, this.metaKey = t.metaKey, typeof t.pageX == "number" ? (this.posx = t.pageX, this.posy = t.pageY) : (this.posx = t.clientX + this.target.ownerDocument.body.scrollLeft + this.target.ownerDocument.documentElement.scrollLeft, this.posy = t.clientY + this.target.ownerDocument.body.scrollTop + this.target.ownerDocument.documentElement.scrollTop);
            let r = fX.getPositionOfChildWindowRelativeToAncestorWindow(e, t.view);
            this.posx -= r.left, this.posy -= r.top
        }
        preventDefault() {
            this.browserEvent.preventDefault()
        }
        stopPropagation() {
            this.browserEvent.stopPropagation()
        }
    },
    S3 = class {
        constructor(e, t = 0, r = 0) {
            var i;
            this.browserEvent = e || null, this.target = e ? e.target || e.targetNode || e.srcElement : null, this.deltaY = r, this.deltaX = t;
            let s = !1;
            if (Hk) {
                let a = navigator.userAgent.match(/Chrome\/(\d+)/);
                s = (a ? parseInt(a[1]) : 123) <= 122
            }
            if (e) {
                let a = e,
                    o = e,
                    u = ((i = e.view) == null ? void 0 : i.devicePixelRatio) || 1;
                if (typeof a.wheelDeltaY < "u") s ? this.deltaY = a.wheelDeltaY / (120 * u) : this.deltaY = a.wheelDeltaY / 120;
                else if (typeof o.VERTICAL_AXIS < "u" && o.axis === o.VERTICAL_AXIS) this.deltaY = -o.detail / 3;
                else if (e.type === "wheel") {
                    let d = e;
                    d.deltaMode === d.DOM_DELTA_LINE ? kj && !mo ? this.deltaY = -e.deltaY / 3 : this.deltaY = -e.deltaY : this.deltaY = -e.deltaY / 40
                }
                if (typeof a.wheelDeltaX < "u") YY && CF ? this.deltaX = -(a.wheelDeltaX / 120) : s ? this.deltaX = a.wheelDeltaX / (120 * u) : this.deltaX = a.wheelDeltaX / 120;
                else if (typeof o.HORIZONTAL_AXIS < "u" && o.axis === o.HORIZONTAL_AXIS) this.deltaX = -e.detail / 3;
                else if (e.type === "wheel") {
                    let d = e;
                    d.deltaMode === d.DOM_DELTA_LINE ? kj && !mo ? this.deltaX = -e.deltaX / 3 : this.deltaX = -e.deltaX : this.deltaX = -e.deltaX / 40
                }
                this.deltaY === 0 && this.deltaX === 0 && e.wheelDelta && (s ? this.deltaY = e.wheelDelta / (120 * u) : this.deltaY = e.wheelDelta / 120)
            }
        }
        preventDefault() {
            var e;
            (e = this.browserEvent) == null || e.preventDefault()
        }
        stopPropagation() {
            var e;
            (e = this.browserEvent) == null || e.stopPropagation()
        }
    },
    SF = Object.freeze(function(e, t) {
        let r = setTimeout(e.bind(t), 0);
        return {
            dispose() {
                clearTimeout(r)
            }
        }
    }),
    mX;
(e => {
    function t(r) {
        return r === e.None || r === e.Cancelled || r instanceof pX ? !0 : !r || typeof r != "object" ? !1 : typeof r.isCancellationRequested == "boolean" && typeof r.onCancellationRequested == "function"
    }
    e.isCancellationToken = t, e.None = Object.freeze({
        isCancellationRequested: !1,
        onCancellationRequested: Ci.None
    }), e.Cancelled = Object.freeze({
        isCancellationRequested: !0,
        onCancellationRequested: SF
    })
})(mX || (mX = {}));
