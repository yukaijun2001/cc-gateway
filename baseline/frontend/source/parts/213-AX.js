var AX = class extends yr {
        constructor(e, t, r) {
            super(), this._visibility = e, this._visibleClassName = t, this._invisibleClassName = r, this._domNode = null, this._isVisible = !1, this._isNeeded = !1, this._rawShouldBeVisible = !1, this._shouldBeVisible = !1, this._revealTimer = this._register(new zk)
        }
        setVisibility(e) {
            this._visibility !== e && (this._visibility = e, this._updateShouldBeVisible())
        }
        setShouldBeVisible(e) {
            this._rawShouldBeVisible = e, this._updateShouldBeVisible()
        }
        _applyVisibilitySetting() {
            return this._visibility === 2 ? !1 : this._visibility === 3 ? !0 : this._rawShouldBeVisible
        }
        _updateShouldBeVisible() {
            let e = this._applyVisibilitySetting();
            this._shouldBeVisible !== e && (this._shouldBeVisible = e, this.ensureVisibility())
        }
        setIsNeeded(e) {
            this._isNeeded !== e && (this._isNeeded = e, this.ensureVisibility())
        }
        setDomNode(e) {
            this._domNode = e, this._domNode.setClassName(this._invisibleClassName), this.setShouldBeVisible(!1)
        }
        ensureVisibility() {
            if (!this._isNeeded) {
                this._hide(!1);
                return
            }
            this._shouldBeVisible ? this._reveal() : this._hide(!0)
        }
        _reveal() {
            this._isVisible || (this._isVisible = !0, this._revealTimer.setIfNotSet(() => {
                var e;
                (e = this._domNode) == null || e.setClassName(this._visibleClassName)
            }, 0))
        }
        _hide(e) {
            var t;
            this._revealTimer.cancel(), this._isVisible && (this._isVisible = !1, (t = this._domNode) == null || t.setClassName(this._invisibleClassName + (e ? " fade" : "")))
        }
    },
    TX = 140,
    NF = class extends qk {
        constructor(e) {
            super(), this._lazyRender = e.lazyRender, this._host = e.host, this._scrollable = e.scrollable, this._scrollByPage = e.scrollByPage, this._scrollbarState = e.scrollbarState, this._visibilityController = this._register(new AX(e.visibility, "visible scrollbar " + e.extraScrollbarClassName, "invisible scrollbar " + e.extraScrollbarClassName)), this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._pointerMoveMonitor = this._register(new kF), this._shouldRender = !0, this.domNode = ex(document.createElement("div")), this.domNode.setAttribute("role", "presentation"), this.domNode.setAttribute("aria-hidden", "true"), this._visibilityController.setDomNode(this.domNode), this.domNode.setPosition("absolute"), this._register(nr(this.domNode.domNode, Qs.POINTER_DOWN, t => this._domNodePointerDown(t)))
        }
        _createArrow(e) {
            let t = this._register(new SX(e));
            this.domNode.domNode.appendChild(t.bgDomNode), this.domNode.domNode.appendChild(t.domNode)
        }
        _createSlider(e, t, r, s) {
            this.slider = ex(document.createElement("div")), this.slider.setClassName("slider"), this.slider.setPosition("absolute"), this.slider.setTop(e), this.slider.setLeft(t), typeof r == "number" && this.slider.setWidth(r), typeof s == "number" && this.slider.setHeight(s), this.slider.setLayerHinting(!0), this.slider.setContain("strict"), this.domNode.domNode.appendChild(this.slider.domNode), this._register(nr(this.slider.domNode, Qs.POINTER_DOWN, i => {
                i.button === 0 && (i.preventDefault(), this._sliderPointerDown(i))
            })), this.onclick(this.slider.domNode, i => {
                i.leftButton && i.stopPropagation()
            })
        }
        _onElementSize(e) {
            return this._scrollbarState.setVisibleSize(e) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = !0, this._lazyRender || this.render()), this._shouldRender
        }
        _onElementScrollSize(e) {
            return this._scrollbarState.setScrollSize(e) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = !0, this._lazyRender || this.render()), this._shouldRender
        }
        _onElementScrollPosition(e) {
            return this._scrollbarState.setScrollPosition(e) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = !0, this._lazyRender || this.render()), this._shouldRender
        }
        beginReveal() {
            this._visibilityController.setShouldBeVisible(!0)
        }
        beginHide() {
            this._visibilityController.setShouldBeVisible(!1)
        }
        render() {
            this._shouldRender && (this._shouldRender = !1, this._renderDomNode(this._scrollbarState.getRectangleLargeSize(), this._scrollbarState.getRectangleSmallSize()), this._updateSlider(this._scrollbarState.getSliderSize(), this._scrollbarState.getArrowSize() + this._scrollbarState.getSliderPosition()))
        }
        _domNodePointerDown(e) {
            e.target === this.domNode.domNode && this._onPointerDown(e)
        }
        delegatePointerDown(e) {
            let t = this.domNode.domNode.getClientRects()[0].top,
                r = t + this._scrollbarState.getSliderPosition(),
                s = t + this._scrollbarState.getSliderPosition() + this._scrollbarState.getSliderSize(),
                i = this._sliderPointerPosition(e);
            r <= i && i <= s ? e.button === 0 && (e.preventDefault(), this._sliderPointerDown(e)) : this._onPointerDown(e)
        }
        _onPointerDown(e) {
            let t, r;
            if (e.target === this.domNode.domNode && typeof e.offsetX == "number" && typeof e.offsetY == "number") t = e.offsetX, r = e.offsetY;
            else {
                let i = bX(this.domNode.domNode);
                t = e.pageX - i.left, r = e.pageY - i.top
            }
            let s = this._pointerDownRelativePosition(t, r);
            this._setDesiredScrollPositionNow(this._scrollByPage ? this._scrollbarState.getDesiredScrollPositionFromOffsetPaged(s) : this._scrollbarState.getDesiredScrollPositionFromOffset(s)), e.button === 0 && (e.preventDefault(), this._sliderPointerDown(e))
        }
        _sliderPointerDown(e) {
            if (!e.target || !(e.target instanceof Element)) return;
            let t = this._sliderPointerPosition(e),
                r = this._sliderOrthogonalPointerPosition(e),
                s = this._scrollbarState.clone();
            this.slider.toggleClassName("active", !0), this._pointerMoveMonitor.startMonitoring(e.target, e.pointerId, e.buttons, i => {
                let a = this._sliderOrthogonalPointerPosition(i),
                    o = Math.abs(a - r);
                if (CF && o > TX) {
                    this._setDesiredScrollPositionNow(s.getScrollPosition());
                    return
                }
                let u = this._sliderPointerPosition(i) - t;
                this._setDesiredScrollPositionNow(s.getDesiredScrollPositionFromDelta(u))
            }, () => {
                this.slider.toggleClassName("active", !1), this._host.onDragEnd()
            }), this._host.onDragStart()
        }
        _setDesiredScrollPositionNow(e) {
            let t = {};
            this.writeScrollPosition(t, e), this._scrollable.setScrollPositionNow(t)
        }
        updateScrollbarSize(e) {
            this._updateScrollbarSize(e), this._scrollbarState.setScrollbarSize(e), this._shouldRender = !0, this._lazyRender || this.render()
        }
        isNeeded() {
            return this._scrollbarState.isNeeded()
        }
    },
    EF = class Aj {
        constructor(t, r, s, i, a, o) {
            this._scrollbarSize = Math.round(r), this._oppositeScrollbarSize = Math.round(s), this._arrowSize = Math.round(t), this._visibleSize = i, this._scrollSize = a, this._scrollPosition = o, this._computedAvailableSize = 0, this._computedIsNeeded = !1, this._computedSliderSize = 0, this._computedSliderRatio = 0, this._computedSliderPosition = 0, this._refreshComputedValues()
        }
        clone() {
            return new Aj(this._arrowSize, this._scrollbarSize, this._oppositeScrollbarSize, this._visibleSize, this._scrollSize, this._scrollPosition)
        }
        setVisibleSize(t) {
            let r = Math.round(t);
            return this._visibleSize !== r ? (this._visibleSize = r, this._refreshComputedValues(), !0) : !1
        }
        setScrollSize(t) {
            let r = Math.round(t);
            return this._scrollSize !== r ? (this._scrollSize = r, this._refreshComputedValues(), !0) : !1
        }
        setScrollPosition(t) {
            let r = Math.round(t);
            return this._scrollPosition !== r ? (this._scrollPosition = r, this._refreshComputedValues(), !0) : !1
        }
        setScrollbarSize(t) {
            this._scrollbarSize = Math.round(t)
        }
        setOppositeScrollbarSize(t) {
            this._oppositeScrollbarSize = Math.round(t)
        }
        static _computeValues(t, r, s, i, a) {
            let o = Math.max(0, s - t),
                u = Math.max(0, o - 2 * r),
                d = i > 0 && i > s;
            if (!d) return {
                computedAvailableSize: Math.round(o),
                computedIsNeeded: d,
                computedSliderSize: Math.round(u),
                computedSliderRatio: 0,
                computedSliderPosition: 0
            };
            let h = Math.round(Math.max(20, Math.floor(s * u / i))),
                m = (u - h) / (i - s),
                x = a * m;
            return {
                computedAvailableSize: Math.round(o),
                computedIsNeeded: d,
                computedSliderSize: Math.round(h),
                computedSliderRatio: m,
                computedSliderPosition: Math.round(x)
            }
        }
        _refreshComputedValues() {
            let t = Aj._computeValues(this._oppositeScrollbarSize, this._arrowSize, this._visibleSize, this._scrollSize, this._scrollPosition);
            this._computedAvailableSize = t.computedAvailableSize, this._computedIsNeeded = t.computedIsNeeded, this._computedSliderSize = t.computedSliderSize, this._computedSliderRatio = t.computedSliderRatio, this._computedSliderPosition = t.computedSliderPosition
        }
        getArrowSize() {
            return this._arrowSize
        }
        getScrollPosition() {
            return this._scrollPosition
        }
        getRectangleLargeSize() {
            return this._computedAvailableSize
        }
        getRectangleSmallSize() {
            return this._scrollbarSize
        }
        isNeeded() {
            return this._computedIsNeeded
        }
        getSliderSize() {
            return this._computedSliderSize
        }
        getSliderPosition() {
            return this._computedSliderPosition
        }
        getDesiredScrollPositionFromOffset(t) {
            if (!this._computedIsNeeded) return 0;
            let r = t - this._arrowSize - this._computedSliderSize / 2;
            return Math.round(r / this._computedSliderRatio)
        }
        getDesiredScrollPositionFromOffsetPaged(t) {
            if (!this._computedIsNeeded) return 0;
            let r = t - this._arrowSize,
                s = this._scrollPosition;
            return r < this._computedSliderPosition ? s -= this._visibleSize : s += this._visibleSize, s
        }
        getDesiredScrollPositionFromDelta(t) {
            if (!this._computedIsNeeded) return 0;
            let r = this._computedSliderPosition + t;
            return Math.round(r / this._computedSliderRatio)
        }
    },
    PX = class extends NF {
        constructor(e, t, r) {
            let s = e.getScrollDimensions(),
                i = e.getCurrentScrollPosition();
            if (super({
                    lazyRender: t.lazyRender,
                    host: r,
                    scrollbarState: new EF(t.horizontalHasArrows ? t.arrowSize : 0, t.horizontal === 2 ? 0 : t.horizontalScrollbarSize, t.vertical === 2 ? 0 : t.verticalScrollbarSize, s.width, s.scrollWidth, i.scrollLeft),
                    visibility: t.horizontal,
                    extraScrollbarClassName: "horizontal",
                    scrollable: e,
                    scrollByPage: t.scrollByPage
                }), t.horizontalHasArrows) throw new Error("horizontalHasArrows is not supported in xterm.js");
            this._createSlider(Math.floor((t.horizontalScrollbarSize - t.horizontalSliderSize) / 2), 0, void 0, t.horizontalSliderSize)
        }
        _updateSlider(e, t) {
            this.slider.setWidth(e), this.slider.setLeft(t)
        }
        _renderDomNode(e, t) {
            this.domNode.setWidth(e), this.domNode.setHeight(t), this.domNode.setLeft(0), this.domNode.setBottom(0)
        }
        onDidScroll(e) {
            return this._shouldRender = this._onElementScrollSize(e.scrollWidth) || this._shouldRender, this._shouldRender = this._onElementScrollPosition(e.scrollLeft) || this._shouldRender, this._shouldRender = this._onElementSize(e.width) || this._shouldRender, this._shouldRender
        }
        _pointerDownRelativePosition(e, t) {
            return e
        }
        _sliderPointerPosition(e) {
            return e.pageX
        }
        _sliderOrthogonalPointerPosition(e) {
            return e.pageY
        }
        _updateScrollbarSize(e) {
            this.slider.setHeight(e)
        }
        writeScrollPosition(e, t) {
            e.scrollLeft = t
        }
        updateOptions(e) {
            this.updateScrollbarSize(e.horizontal === 2 ? 0 : e.horizontalScrollbarSize), this._scrollbarState.setOppositeScrollbarSize(e.vertical === 2 ? 0 : e.verticalScrollbarSize), this._visibilityController.setVisibility(e.horizontal), this._scrollByPage = e.scrollByPage
        }
    },
    MX = class extends NF {
        constructor(e, t, r) {
            let s = e.getScrollDimensions(),
                i = e.getCurrentScrollPosition();
            if (super({
                    lazyRender: t.lazyRender,
                    host: r,
                    scrollbarState: new EF(t.verticalHasArrows ? t.arrowSize : 0, t.vertical === 2 ? 0 : t.verticalScrollbarSize, 0, s.height, s.scrollHeight, i.scrollTop),
                    visibility: t.vertical,
                    extraScrollbarClassName: "vertical",
                    scrollable: e,
                    scrollByPage: t.scrollByPage
                }), t.verticalHasArrows) throw new Error("horizontalHasArrows is not supported in xterm.js");
            this._createSlider(0, Math.floor((t.verticalScrollbarSize - t.verticalSliderSize) / 2), t.verticalSliderSize, void 0)
        }
        _updateSlider(e, t) {
            this.slider.setHeight(e), this.slider.setTop(t)
        }
        _renderDomNode(e, t) {
            this.domNode.setWidth(t), this.domNode.setHeight(e), this.domNode.setRight(0), this.domNode.setTop(0)
        }
        onDidScroll(e) {
            return this._shouldRender = this._onElementScrollSize(e.scrollHeight) || this._shouldRender, this._shouldRender = this._onElementScrollPosition(e.scrollTop) || this._shouldRender, this._shouldRender = this._onElementSize(e.height) || this._shouldRender, this._shouldRender
        }
        _pointerDownRelativePosition(e, t) {
            return t
        }
        _sliderPointerPosition(e) {
            return e.pageY
        }
        _sliderOrthogonalPointerPosition(e) {
            return e.pageX
        }
        _updateScrollbarSize(e) {
            this.slider.setWidth(e)
        }
        writeScrollPosition(e, t) {
            e.scrollTop = t
        }
        updateOptions(e) {
            this.updateScrollbarSize(e.vertical === 2 ? 0 : e.verticalScrollbarSize), this._scrollbarState.setOppositeScrollbarSize(0), this._visibilityController.setVisibility(e.vertical), this._scrollByPage = e.scrollByPage
        }
    },
    LX = 500,
    T3 = 50,
    RX = class {
        constructor(e, t, r) {
            this.timestamp = e, this.deltaX = t, this.deltaY = r, this.score = 0
        }
    },
    Tj = class {
        constructor() {
            this._capacity = 5, this._memory = [], this._front = -1, this._rear = -1
        }
        isPhysicalMouseWheel() {
            if (this._front === -1 && this._rear === -1) return !1;
            let t = 1,
                r = 0,
                s = 1,
                i = this._rear;
            do {
                let a = i === this._front ? t : Math.pow(2, -s);
                if (t -= a, r += this._memory[i].score * a, i === this._front) break;
                i = (this._capacity + i - 1) % this._capacity, s++
            } while (!0);
            return r <= .5
        }
        acceptStandardWheelEvent(t) {
            if (Hk) {
                let r = lo(t.browserEvent),
                    s = JY(r);
                this.accept(Date.now(), t.deltaX * s, t.deltaY * s)
            } else this.accept(Date.now(), t.deltaX, t.deltaY)
        }
        accept(t, r, s) {
            let i = null,
                a = new RX(t, r, s);
            this._front === -1 && this._rear === -1 ? (this._memory[0] = a, this._front = 0, this._rear = 0) : (i = this._memory[this._rear], this._rear = (this._rear + 1) % this._capacity, this._rear === this._front && (this._front = (this._front + 1) % this._capacity), this._memory[this._rear] = a), a.score = this._computeScore(a, i)
        }
        _computeScore(t, r) {
            if (Math.abs(t.deltaX) > 0 && Math.abs(t.deltaY) > 0) return 1;
            let s = .5;
            if ((!this._isAlmostInt(t.deltaX) || !this._isAlmostInt(t.deltaY)) && (s += .25), r) {
                let i = Math.abs(t.deltaX),
                    a = Math.abs(t.deltaY),
                    o = Math.abs(r.deltaX),
                    u = Math.abs(r.deltaY),
                    d = Math.max(Math.min(i, o), 1),
                    h = Math.max(Math.min(a, u), 1),
                    m = Math.max(i, o),
                    x = Math.max(a, u);
                m % d === 0 && x % h === 0 && (s -= .5)
            }
            return Math.min(Math.max(s, 0), 1)
        }
        _isAlmostInt(t) {
            return Math.abs(Math.round(t) - t) < .01
        }
    };
Tj.INSTANCE = new Tj;
var IX = Tj,
    FX = class extends qk {
        constructor(e, t, r) {
            super(), this._onScroll = this._register(new tt), this.onScroll = this._onScroll.event, this._onWillScroll = this._register(new tt), this.onWillScroll = this._onWillScroll.event, this._options = HX(t), this._scrollable = r, this._register(this._scrollable.onScroll(i => {
                this._onWillScroll.fire(i), this._onDidScroll(i), this._onScroll.fire(i)
            }));
            let s = {
                onMouseWheel: i => this._onMouseWheel(i),
                onDragStart: () => this._onDragStart(),
                onDragEnd: () => this._onDragEnd()
            };
            this._verticalScrollbar = this._register(new MX(this._scrollable, this._options, s)), this._horizontalScrollbar = this._register(new PX(this._scrollable, this._options, s)), this._domNode = document.createElement("div"), this._domNode.className = "xterm-scrollable-element " + this._options.className, this._domNode.setAttribute("role", "presentation"), this._domNode.style.position = "relative", this._domNode.appendChild(e), this._domNode.appendChild(this._horizontalScrollbar.domNode.domNode), this._domNode.appendChild(this._verticalScrollbar.domNode.domNode), this._options.useShadows ? (this._leftShadowDomNode = ex(document.createElement("div")), this._leftShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._leftShadowDomNode.domNode), this._topShadowDomNode = ex(document.createElement("div")), this._topShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._topShadowDomNode.domNode), this._topLeftShadowDomNode = ex(document.createElement("div")), this._topLeftShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._topLeftShadowDomNode.domNode)) : (this._leftShadowDomNode = null, this._topShadowDomNode = null, this._topLeftShadowDomNode = null), this._listenOnDomNode = this._options.listenOnDomNode || this._domNode, this._mouseWheelToDispose = [], this._setListeningToMouseWheel(this._options.handleMouseWheel), this.onmouseover(this._listenOnDomNode, i => this._onMouseOver(i)), this.onmouseleave(this._listenOnDomNode, i => this._onMouseLeave(i)), this._hideTimeout = this._register(new zk), this._isDragging = !1, this._mouseIsOver = !1, this._shouldRender = !0, this._revealOnScroll = !0
        }
        get options() {
            return this._options
        }
        dispose() {
            this._mouseWheelToDispose = Od(this._mouseWheelToDispose), super.dispose()
        }
        getDomNode() {
            return this._domNode
        }
        getOverviewRulerLayoutInfo() {
            return {
                parent: this._domNode,
                insertBefore: this._verticalScrollbar.domNode.domNode
            }
        }
        delegateVerticalScrollbarPointerDown(e) {
            this._verticalScrollbar.delegatePointerDown(e)
        }
        getScrollDimensions() {
            return this._scrollable.getScrollDimensions()
        }
        setScrollDimensions(e) {
            this._scrollable.setScrollDimensions(e, !1)
        }
        updateClassName(e) {
            this._options.className = e, mo && (this._options.className += " mac"), this._domNode.className = "xterm-scrollable-element " + this._options.className
        }
        updateOptions(e) {
            typeof e.handleMouseWheel < "u" && (this._options.handleMouseWheel = e.handleMouseWheel, this._setListeningToMouseWheel(this._options.handleMouseWheel)), typeof e.mouseWheelScrollSensitivity < "u" && (this._options.mouseWheelScrollSensitivity = e.mouseWheelScrollSensitivity), typeof e.fastScrollSensitivity < "u" && (this._options.fastScrollSensitivity = e.fastScrollSensitivity), typeof e.scrollPredominantAxis < "u" && (this._options.scrollPredominantAxis = e.scrollPredominantAxis), typeof e.horizontal < "u" && (this._options.horizontal = e.horizontal), typeof e.vertical < "u" && (this._options.vertical = e.vertical), typeof e.horizontalScrollbarSize < "u" && (this._options.horizontalScrollbarSize = e.horizontalScrollbarSize), typeof e.verticalScrollbarSize < "u" && (this._options.verticalScrollbarSize = e.verticalScrollbarSize), typeof e.scrollByPage < "u" && (this._options.scrollByPage = e.scrollByPage), this._horizontalScrollbar.updateOptions(this._options), this._verticalScrollbar.updateOptions(this._options), this._options.lazyRender || this._render()
        }
        setRevealOnScroll(e) {
            this._revealOnScroll = e
        }
        delegateScrollFromMouseWheelEvent(e) {
            this._onMouseWheel(new S3(e))
        }
        _setListeningToMouseWheel(e) {
            if (this._mouseWheelToDispose.length > 0 !== e && (this._mouseWheelToDispose = Od(this._mouseWheelToDispose), e)) {
                let t = r => {
                    this._onMouseWheel(new S3(r))
                };
                this._mouseWheelToDispose.push(nr(this._listenOnDomNode, Qs.MOUSE_WHEEL, t, {
                    passive: !1
                }))
            }
        }
        _onMouseWheel(e) {
            var i;
            if ((i = e.browserEvent) != null && i.defaultPrevented) return;
            let t = IX.INSTANCE;
            t.acceptStandardWheelEvent(e);
            let r = !1;
            if (e.deltaY || e.deltaX) {
                let a = e.deltaY * this._options.mouseWheelScrollSensitivity,
                    o = e.deltaX * this._options.mouseWheelScrollSensitivity;
                this._options.scrollPredominantAxis && (this._options.scrollYToX && o + a === 0 ? o = a = 0 : Math.abs(a) >= Math.abs(o) ? o = 0 : a = 0), this._options.flipAxes && ([a, o] = [o, a]);
                let u = !mo && e.browserEvent && e.browserEvent.shiftKey;
                (this._options.scrollYToX || u) && !o && (o = a, a = 0), e.browserEvent && e.browserEvent.altKey && (o = o * this._options.fastScrollSensitivity, a = a * this._options.fastScrollSensitivity);
                let d = this._scrollable.getFutureScrollPosition(),
                    h = {};
                if (a) {
                    let m = T3 * a,
                        x = d.scrollTop - (m < 0 ? Math.floor(m) : Math.ceil(m));
                    this._verticalScrollbar.writeScrollPosition(h, x)
                }
                if (o) {
                    let m = T3 * o,
                        x = d.scrollLeft - (m < 0 ? Math.floor(m) : Math.ceil(m));
                    this._horizontalScrollbar.writeScrollPosition(h, x)
                }
                h = this._scrollable.validateScrollPosition(h), (d.scrollLeft !== h.scrollLeft || d.scrollTop !== h.scrollTop) && (this._options.mouseWheelSmoothScroll && t.isPhysicalMouseWheel() ? this._scrollable.setScrollPositionSmooth(h) : this._scrollable.setScrollPositionNow(h), r = !0)
            }
            let s = r;
            !s && this._options.alwaysConsumeMouseWheel && (s = !0), !s && this._options.consumeMouseWheelIfScrollbarIsNeeded && (this._verticalScrollbar.isNeeded() || this._horizontalScrollbar.isNeeded()) && (s = !0), s && (e.preventDefault(), e.stopPropagation())
        }
        _onDidScroll(e) {
            this._shouldRender = this._horizontalScrollbar.onDidScroll(e) || this._shouldRender, this._shouldRender = this._verticalScrollbar.onDidScroll(e) || this._shouldRender, this._options.useShadows && (this._shouldRender = !0), this._revealOnScroll && this._reveal(), this._options.lazyRender || this._render()
        }
        renderNow() {
            if (!this._options.lazyRender) throw new Error("Please use `lazyRender` together with `renderNow`!");
            this._render()
        }
        _render() {
            if (this._shouldRender && (this._shouldRender = !1, this._horizontalScrollbar.render(), this._verticalScrollbar.render(), this._options.useShadows)) {
                let e = this._scrollable.getCurrentScrollPosition(),
                    t = e.scrollTop > 0,
                    r = e.scrollLeft > 0,
                    s = r ? " left" : "",
                    i = t ? " top" : "",
                    a = r || t ? " top-left-corner" : "";
                this._leftShadowDomNode.setClassName(`shadow${s}`), this._topShadowDomNode.setClassName(`shadow${i}`), this._topLeftShadowDomNode.setClassName(`shadow${a}${i}${s}`)
            }
        }
        _onDragStart() {
            this._isDragging = !0, this._reveal()
        }
        _onDragEnd() {
            this._isDragging = !1, this._hide()
        }
        _onMouseLeave(e) {
            this._mouseIsOver = !1, this._hide()
        }
        _onMouseOver(e) {
            this._mouseIsOver = !0, this._reveal()
        }
        _reveal() {
            this._verticalScrollbar.beginReveal(), this._horizontalScrollbar.beginReveal(), this._scheduleHide()
        }
        _hide() {
            !this._mouseIsOver && !this._isDragging && (this._verticalScrollbar.beginHide(), this._horizontalScrollbar.beginHide())
        }
        _scheduleHide() {
            !this._mouseIsOver && !this._isDragging && this._hideTimeout.cancelAndSet(() => this._hide(), LX)
        }
    },
    $X = class extends FX {
        constructor(e, t, r) {
            super(e, t, r)
        }
        setScrollPosition(e) {
            e.reuseAnimation ? this._scrollable.setScrollPositionSmooth(e, e.reuseAnimation) : this._scrollable.setScrollPositionNow(e)
        }
        getScrollPosition() {
            return this._scrollable.getCurrentScrollPosition()
        }
    };

