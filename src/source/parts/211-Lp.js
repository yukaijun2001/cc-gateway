var Lp = class Oi extends yr {
    constructor() {
        super(), this.dispatched = !1, this.targets = new B3, this.ignoreTargets = new B3, this.activeTouches = {}, this.handle = null, this._lastSetTapCountTime = 0, this._register(Ci.runAndSubscribe(BX, ({
            window: t,
            disposables: r
        }) => {
            r.add(nr(t.document, "touchstart", s => this.onTouchStart(s), {
                passive: !1
            })), r.add(nr(t.document, "touchend", s => this.onTouchEnd(t, s))), r.add(nr(t.document, "touchmove", s => this.onTouchMove(s), {
                passive: !1
            }))
        }, {
            window: rc,
            disposables: this._store
        }))
    }
    static addTarget(t) {
        if (!Oi.isTouchDevice()) return yr.None;
        Oi.INSTANCE || (Oi.INSTANCE = new Oi);
        let r = Oi.INSTANCE.targets.push(t);
        return Kn(r)
    }
    static ignoreTarget(t) {
        if (!Oi.isTouchDevice()) return yr.None;
        Oi.INSTANCE || (Oi.INSTANCE = new Oi);
        let r = Oi.INSTANCE.ignoreTargets.push(t);
        return Kn(r)
    }
    static isTouchDevice() {
        return "ontouchstart" in rc || navigator.maxTouchPoints > 0
    }
    dispose() {
        this.handle && (this.handle.dispose(), this.handle = null), super.dispose()
    }
    onTouchStart(t) {
        let r = Date.now();
        this.handle && (this.handle.dispose(), this.handle = null);
        for (let s = 0, i = t.targetTouches.length; s < i; s++) {
            let a = t.targetTouches.item(s);
            this.activeTouches[a.identifier] = {
                id: a.identifier,
                initialTarget: a.target,
                initialTimeStamp: r,
                initialPageX: a.pageX,
                initialPageY: a.pageY,
                rollingTimestamps: [r],
                rollingPageX: [a.pageX],
                rollingPageY: [a.pageY]
            };
            let o = this.newGestureEvent(no.Start, a.target);
            o.pageX = a.pageX, o.pageY = a.pageY, this.dispatchEvent(o)
        }
        this.dispatched && (t.preventDefault(), t.stopPropagation(), this.dispatched = !1)
    }
    onTouchEnd(t, r) {
        let s = Date.now(),
            i = Object.keys(this.activeTouches).length;
        for (let a = 0, o = r.changedTouches.length; a < o; a++) {
            let u = r.changedTouches.item(a);
            if (!this.activeTouches.hasOwnProperty(String(u.identifier))) {
                console.warn("move of an UNKNOWN touch", u);
                continue
            }
            let d = this.activeTouches[u.identifier],
                h = Date.now() - d.initialTimeStamp;
            if (h < Oi.HOLD_DELAY && Math.abs(d.initialPageX - Oa(d.rollingPageX)) < 30 && Math.abs(d.initialPageY - Oa(d.rollingPageY)) < 30) {
                let m = this.newGestureEvent(no.Tap, d.initialTarget);
                m.pageX = Oa(d.rollingPageX), m.pageY = Oa(d.rollingPageY), this.dispatchEvent(m)
            } else if (h >= Oi.HOLD_DELAY && Math.abs(d.initialPageX - Oa(d.rollingPageX)) < 30 && Math.abs(d.initialPageY - Oa(d.rollingPageY)) < 30) {
                let m = this.newGestureEvent(no.Contextmenu, d.initialTarget);
                m.pageX = Oa(d.rollingPageX), m.pageY = Oa(d.rollingPageY), this.dispatchEvent(m)
            } else if (i === 1) {
                let m = Oa(d.rollingPageX),
                    x = Oa(d.rollingPageY),
                    g = Oa(d.rollingTimestamps) - d.rollingTimestamps[0],
                    B = m - d.rollingPageX[0],
                    _ = x - d.rollingPageY[0],
                    b = [...this.targets].filter(y => d.initialTarget instanceof Node && y.contains(d.initialTarget));
                this.inertia(t, b, s, Math.abs(B) / g, B > 0 ? 1 : -1, m, Math.abs(_) / g, _ > 0 ? 1 : -1, x)
            }
            this.dispatchEvent(this.newGestureEvent(no.End, d.initialTarget)), delete this.activeTouches[u.identifier]
        }
        this.dispatched && (r.preventDefault(), r.stopPropagation(), this.dispatched = !1)
    }
    newGestureEvent(t, r) {
        let s = document.createEvent("CustomEvent");
        return s.initEvent(t, !1, !0), s.initialTarget = r, s.tapCount = 0, s
    }
    dispatchEvent(t) {
        if (t.type === no.Tap) {
            let r = new Date().getTime(),
                s = 0;
            r - this._lastSetTapCountTime > Oi.CLEAR_TAP_COUNT_TIME ? s = 1 : s = 2, this._lastSetTapCountTime = r, t.tapCount = s
        } else(t.type === no.Change || t.type === no.Contextmenu) && (this._lastSetTapCountTime = 0);
        if (t.initialTarget instanceof Node) {
            for (let s of this.ignoreTargets)
                if (s.contains(t.initialTarget)) return;
            let r = [];
            for (let s of this.targets)
                if (s.contains(t.initialTarget)) {
                    let i = 0,
                        a = t.initialTarget;
                    for (; a && a !== s;) i++, a = a.parentElement;
                    r.push([i, s])
                } r.sort((s, i) => s[0] - i[0]);
            for (let [s, i] of r) i.dispatchEvent(t), this.dispatched = !0
        }
    }
    inertia(t, r, s, i, a, o, u, d, h) {
        this.handle = Gk(t, () => {
            let m = Date.now(),
                x = m - s,
                g = 0,
                B = 0,
                _ = !0;
            i += Oi.SCROLL_FRICTION * x, u += Oi.SCROLL_FRICTION * x, i > 0 && (_ = !1, g = a * i * x), u > 0 && (_ = !1, B = d * u * x);
            let b = this.newGestureEvent(no.Change);
            b.translationX = g, b.translationY = B, r.forEach(y => y.dispatchEvent(b)), _ || this.inertia(t, r, m, i, a, o + g, u, d, h + B)
        })
    }
    onTouchMove(t) {
        let r = Date.now();
        for (let s = 0, i = t.changedTouches.length; s < i; s++) {
            let a = t.changedTouches.item(s);
            if (!this.activeTouches.hasOwnProperty(String(a.identifier))) {
                console.warn("end of an UNKNOWN touch", a);
                continue
            }
            let o = this.activeTouches[a.identifier],
                u = this.newGestureEvent(no.Change, o.initialTarget);
            u.translationX = a.pageX - Oa(o.rollingPageX), u.translationY = a.pageY - Oa(o.rollingPageY), u.pageX = a.pageX, u.pageY = a.pageY, this.dispatchEvent(u), o.rollingPageX.length > 3 && (o.rollingPageX.shift(), o.rollingPageY.shift(), o.rollingTimestamps.shift()), o.rollingPageX.push(a.pageX), o.rollingPageY.push(a.pageY), o.rollingTimestamps.push(r)
        }
        this.dispatched && (t.preventDefault(), t.stopPropagation(), this.dispatched = !1)
    }
};
Lp.SCROLL_FRICTION = -.005, Lp.HOLD_DELAY = 700, Lp.CLEAR_TAP_COUNT_TIME = 400, ls([wX], Lp, "isTouchDevice", 1);
var jX = Lp,
    qk = class extends yr {
        onclick(e, t) {
            this._register(nr(e, Qs.CLICK, r => t(new Tv(lo(e), r))))
        }
        onmousedown(e, t) {
            this._register(nr(e, Qs.MOUSE_DOWN, r => t(new Tv(lo(e), r))))
        }
        onmouseover(e, t) {
            this._register(nr(e, Qs.MOUSE_OVER, r => t(new Tv(lo(e), r))))
        }
        onmouseleave(e, t) {
            this._register(nr(e, Qs.MOUSE_LEAVE, r => t(new Tv(lo(e), r))))
        }
        onkeydown(e, t) {
            this._register(nr(e, Qs.KEY_DOWN, r => t(new w3(r))))
        }
        onkeyup(e, t) {
            this._register(nr(e, Qs.KEY_UP, r => t(new w3(r))))
        }
        oninput(e, t) {
            this._register(nr(e, Qs.INPUT, t))
        }
        onblur(e, t) {
            this._register(nr(e, Qs.BLUR, t))
        }
        onfocus(e, t) {
            this._register(nr(e, Qs.FOCUS, t))
        }
        onchange(e, t) {
            this._register(nr(e, Qs.CHANGE, t))
        }
        ignoreGesture(e) {
            return jX.ignoreTarget(e)
        }
    },
    D3 = 11,
    SX = class extends qk {
        constructor(e) {
            super(), this._onActivate = e.onActivate, this.bgDomNode = document.createElement("div"), this.bgDomNode.className = "arrow-background", this.bgDomNode.style.position = "absolute", this.bgDomNode.style.width = e.bgWidth + "px", this.bgDomNode.style.height = e.bgHeight + "px", typeof e.top < "u" && (this.bgDomNode.style.top = "0px"), typeof e.left < "u" && (this.bgDomNode.style.left = "0px"), typeof e.bottom < "u" && (this.bgDomNode.style.bottom = "0px"), typeof e.right < "u" && (this.bgDomNode.style.right = "0px"), this.domNode = document.createElement("div"), this.domNode.className = e.className, this.domNode.style.position = "absolute", this.domNode.style.width = D3 + "px", this.domNode.style.height = D3 + "px", typeof e.top < "u" && (this.domNode.style.top = e.top + "px"), typeof e.left < "u" && (this.domNode.style.left = e.left + "px"), typeof e.bottom < "u" && (this.domNode.style.bottom = e.bottom + "px"), typeof e.right < "u" && (this.domNode.style.right = e.right + "px"), this._pointerMoveMonitor = this._register(new kF), this._register(N3(this.bgDomNode, Qs.POINTER_DOWN, t => this._arrowPointerDown(t))), this._register(N3(this.domNode, Qs.POINTER_DOWN, t => this._arrowPointerDown(t))), this._pointerdownRepeatTimer = this._register(new yX), this._pointerdownScheduleRepeatTimer = this._register(new zk)
        }
        _arrowPointerDown(e) {
            if (!e.target || !(e.target instanceof Element)) return;
            let t = () => {
                this._pointerdownRepeatTimer.cancelAndSet(() => this._onActivate(), 1e3 / 24, lo(e))
            };
            this._onActivate(), this._pointerdownRepeatTimer.cancel(), this._pointerdownScheduleRepeatTimer.cancelAndSet(t, 200), this._pointerMoveMonitor.startMonitoring(e.target, e.pointerId, e.buttons, r => {}, () => {
                this._pointerdownRepeatTimer.cancel(), this._pointerdownScheduleRepeatTimer.cancel()
            }), e.preventDefault()
        }
    },
    kX = class Dj {
        constructor(t, r, s, i, a, o, u) {
            this._forceIntegerValues = t, this._scrollStateBrand = void 0, this._forceIntegerValues && (r = r | 0, s = s | 0, i = i | 0, a = a | 0, o = o | 0, u = u | 0), this.rawScrollLeft = i, this.rawScrollTop = u, r < 0 && (r = 0), i + r > s && (i = s - r), i < 0 && (i = 0), a < 0 && (a = 0), u + a > o && (u = o - a), u < 0 && (u = 0), this.width = r, this.scrollWidth = s, this.scrollLeft = i, this.height = a, this.scrollHeight = o, this.scrollTop = u
        }
        equals(t) {
            return this.rawScrollLeft === t.rawScrollLeft && this.rawScrollTop === t.rawScrollTop && this.width === t.width && this.scrollWidth === t.scrollWidth && this.scrollLeft === t.scrollLeft && this.height === t.height && this.scrollHeight === t.scrollHeight && this.scrollTop === t.scrollTop
        }
        withScrollDimensions(t, r) {
            return new Dj(this._forceIntegerValues, typeof t.width < "u" ? t.width : this.width, typeof t.scrollWidth < "u" ? t.scrollWidth : this.scrollWidth, r ? this.rawScrollLeft : this.scrollLeft, typeof t.height < "u" ? t.height : this.height, typeof t.scrollHeight < "u" ? t.scrollHeight : this.scrollHeight, r ? this.rawScrollTop : this.scrollTop)
        }
        withScrollPosition(t) {
            return new Dj(this._forceIntegerValues, this.width, this.scrollWidth, typeof t.scrollLeft < "u" ? t.scrollLeft : this.rawScrollLeft, this.height, this.scrollHeight, typeof t.scrollTop < "u" ? t.scrollTop : this.rawScrollTop)
        }
        createScrollEvent(t, r) {
            let s = this.width !== t.width,
                i = this.scrollWidth !== t.scrollWidth,
                a = this.scrollLeft !== t.scrollLeft,
                o = this.height !== t.height,
                u = this.scrollHeight !== t.scrollHeight,
                d = this.scrollTop !== t.scrollTop;
            return {
                inSmoothScrolling: r,
                oldWidth: t.width,
                oldScrollWidth: t.scrollWidth,
                oldScrollLeft: t.scrollLeft,
                width: this.width,
                scrollWidth: this.scrollWidth,
                scrollLeft: this.scrollLeft,
                oldHeight: t.height,
                oldScrollHeight: t.scrollHeight,
                oldScrollTop: t.scrollTop,
                height: this.height,
                scrollHeight: this.scrollHeight,
                scrollTop: this.scrollTop,
                widthChanged: s,
                scrollWidthChanged: i,
                scrollLeftChanged: a,
                heightChanged: o,
                scrollHeightChanged: u,
                scrollTopChanged: d
            }
        }
    },
    NX = class extends yr {
        constructor(e) {
            super(), this._scrollableBrand = void 0, this._onScroll = this._register(new tt), this.onScroll = this._onScroll.event, this._smoothScrollDuration = e.smoothScrollDuration, this._scheduleAtNextAnimationFrame = e.scheduleAtNextAnimationFrame, this._state = new kX(e.forceIntegerValues, 0, 0, 0, 0, 0, 0), this._smoothScrolling = null
        }
        dispose() {
            this._smoothScrolling && (this._smoothScrolling.dispose(), this._smoothScrolling = null), super.dispose()
        }
        setSmoothScrollDuration(e) {
            this._smoothScrollDuration = e
        }
        validateScrollPosition(e) {
            return this._state.withScrollPosition(e)
        }
        getScrollDimensions() {
            return this._state
        }
        setScrollDimensions(e, t) {
            var s;
            let r = this._state.withScrollDimensions(e, t);
            this._setState(r, !!this._smoothScrolling), (s = this._smoothScrolling) == null || s.acceptScrollDimensions(this._state)
        }
        getFutureScrollPosition() {
            return this._smoothScrolling ? this._smoothScrolling.to : this._state
        }
        getCurrentScrollPosition() {
            return this._state
        }
        setScrollPositionNow(e) {
            let t = this._state.withScrollPosition(e);
            this._smoothScrolling && (this._smoothScrolling.dispose(), this._smoothScrolling = null), this._setState(t, !1)
        }
        setScrollPositionSmooth(e, t) {
            if (this._smoothScrollDuration === 0) return this.setScrollPositionNow(e);
            if (this._smoothScrolling) {
                e = {
                    scrollLeft: typeof e.scrollLeft > "u" ? this._smoothScrolling.to.scrollLeft : e.scrollLeft,
                    scrollTop: typeof e.scrollTop > "u" ? this._smoothScrolling.to.scrollTop : e.scrollTop
                };
                let r = this._state.withScrollPosition(e);
                if (this._smoothScrolling.to.scrollLeft === r.scrollLeft && this._smoothScrolling.to.scrollTop === r.scrollTop) return;
                let s;
                t ? s = new A3(this._smoothScrolling.from, r, this._smoothScrolling.startTime, this._smoothScrolling.duration) : s = this._smoothScrolling.combine(this._state, r, this._smoothScrollDuration), this._smoothScrolling.dispose(), this._smoothScrolling = s
            } else {
                let r = this._state.withScrollPosition(e);
                this._smoothScrolling = A3.start(this._state, r, this._smoothScrollDuration)
            }
            this._smoothScrolling.animationFrameDisposable = this._scheduleAtNextAnimationFrame(() => {
                this._smoothScrolling && (this._smoothScrolling.animationFrameDisposable = null, this._performSmoothScrolling())
            })
        }
        hasPendingScrollAnimation() {
            return !!this._smoothScrolling
        }
        _performSmoothScrolling() {
            if (!this._smoothScrolling) return;
            let e = this._smoothScrolling.tick(),
                t = this._state.withScrollPosition(e);
            if (this._setState(t, !0), !!this._smoothScrolling) {
                if (e.isDone) {
                    this._smoothScrolling.dispose(), this._smoothScrolling = null;
                    return
                }
                this._smoothScrolling.animationFrameDisposable = this._scheduleAtNextAnimationFrame(() => {
                    this._smoothScrolling && (this._smoothScrolling.animationFrameDisposable = null, this._performSmoothScrolling())
                })
            }
        }
        _setState(e, t) {
            let r = this._state;
            r.equals(e) || (this._state = e, this._onScroll.fire(this._state.createScrollEvent(r, t)))
        }
    },
    O3 = class {
        constructor(e, t, r) {
            this.scrollLeft = e, this.scrollTop = t, this.isDone = r
        }
    };

function k0(e, t) {
    let r = t - e;
    return function(s) {
        return e + r * OX(s)
    }
}

function EX(e, t, r) {
    return function(s) {
        return s < r ? e(s / r) : t((s - r) / (1 - r))
    }
}
