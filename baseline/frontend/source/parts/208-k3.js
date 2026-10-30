var k3 = class cl {
    static fromArray(t) {
        return new cl(r => {
            r.emitMany(t)
        })
    }
    static fromPromise(t) {
        return new cl(async r => {
            r.emitMany(await t)
        })
    }
    static fromPromises(t) {
        return new cl(async r => {
            await Promise.all(t.map(async s => r.emitOne(await s)))
        })
    }
    static merge(t) {
        return new cl(async r => {
            await Promise.all(t.map(async s => {
                for await (let i of s) r.emitOne(i)
            }))
        })
    }
    constructor(t, r) {
        this._state = 0, this._results = [], this._error = null, this._onReturn = r, this._onStateChanged = new tt, queueMicrotask(async () => {
            let s = {
                emitOne: i => this.emitOne(i),
                emitMany: i => this.emitMany(i),
                reject: i => this.reject(i)
            };
            try {
                await Promise.resolve(t(s)), this.resolve()
            } catch (i) {
                this.reject(i)
            } finally {
                s.emitOne = void 0, s.emitMany = void 0, s.reject = void 0
            }
        })
    } [Symbol.asyncIterator]() {
        let t = 0;
        return {
            next: async () => {
                do {
                    if (this._state === 2) throw this._error;
                    if (t < this._results.length) return {
                        done: !1,
                        value: this._results[t++]
                    };
                    if (this._state === 1) return {
                        done: !0,
                        value: void 0
                    };
                    await Ci.toPromise(this._onStateChanged.event)
                } while (!0)
            },
            return: async () => {
                var r;
                return (r = this._onReturn) == null || r.call(this), {
                    done: !0,
                    value: void 0
                }
            }
        }
    }
    static map(t, r) {
        return new cl(async s => {
            for await (let i of t) s.emitOne(r(i))
        })
    }
    map(t) {
        return cl.map(this, t)
    }
    static filter(t, r) {
        return new cl(async s => {
            for await (let i of t) r(i) && s.emitOne(i)
        })
    }
    filter(t) {
        return cl.filter(this, t)
    }
    static coalesce(t) {
        return cl.filter(t, r => !!r)
    }
    coalesce() {
        return cl.coalesce(this)
    }
    static async toPromise(t) {
        let r = [];
        for await (let s of t) r.push(s);
        return r
    }
    toPromise() {
        return cl.toPromise(this)
    }
    emitOne(t) {
        this._state === 0 && (this._results.push(t), this._onStateChanged.fire())
    }
    emitMany(t) {
        this._state === 0 && (this._results = this._results.concat(t), this._onStateChanged.fire())
    }
    resolve() {
        this._state === 0 && (this._state = 1, this._onStateChanged.fire())
    }
    reject(t) {
        this._state === 0 && (this._state = 2, this._error = t, this._onStateChanged.fire())
    }
};
k3.EMPTY = k3.fromArray([]);
var {
    getWindow: lo,
    getWindowId: vX,
    onDidRegisterWindow: BX
} = (function() {
    let e = new Map,
        t = {
            window: rc,
            disposables: new Cu
        };
    e.set(rc.vscodeWindowId, t);
    let r = new tt,
        s = new tt,
        i = new tt;

    function a(o, u) {
        return (typeof o == "number" ? e.get(o) : void 0) ?? (u ? t : void 0)
    }
    return {
        onDidRegisterWindow: r.event,
        onWillUnregisterWindow: i.event,
        onDidUnregisterWindow: s.event,
        registerWindow(o) {
            if (e.has(o.vscodeWindowId)) return yr.None;
            let u = new Cu,
                d = {
                    window: o,
                    disposables: u.add(new Cu)
                };
            return e.set(o.vscodeWindowId, d), u.add(Kn(() => {
                e.delete(o.vscodeWindowId), s.fire(o)
            })), u.add(nr(o, Qs.BEFORE_UNLOAD, () => {
                i.fire(o)
            })), r.fire(d), u
        },
        getWindows() {
            return e.values()
        },
        getWindowsCount() {
            return e.size
        },
        getWindowId(o) {
            return o.vscodeWindowId
        },
        hasWindow(o) {
            return e.has(o)
        },
        getWindowById: a,
        getWindow(o) {
            var h;
            let u = o;
            if ((h = u == null ? void 0 : u.ownerDocument) != null && h.defaultView) return u.ownerDocument.defaultView.window;
            let d = o;
            return d != null && d.view ? d.view.window : rc
        },
        getDocument(o) {
            return lo(o).document
        }
    }
})(), _X = class {
    constructor(e, t, r, s) {
        this._node = e, this._type = t, this._handler = r, this._options = s || !1, this._node.addEventListener(this._type, this._handler, this._options)
    }
    dispose() {
        this._handler && (this._node.removeEventListener(this._type, this._handler, this._options), this._node = null, this._handler = null)
    }
};

function nr(e, t, r, s) {
    return new _X(e, t, r, s)
}
var N3 = function(e, t, r, s) {
        return nr(e, t, r, s)
    },
    Gk, yX = class extends xX {
        constructor(e) {
            super(), this.defaultTarget = e && lo(e)
        }
        cancelAndSet(e, t, r) {
            return super.cancelAndSet(e, t, r ?? this.defaultTarget)
        }
    },
    E3 = class {
        constructor(e, t = 0) {
            this._runner = e, this.priority = t, this._canceled = !1
        }
        dispose() {
            this._canceled = !0
        }
        execute() {
            if (!this._canceled) try {
                this._runner()
            } catch (e) {
                jB(e)
            }
        }
        static sort(e, t) {
            return t.priority - e.priority
        }
    };
(function() {
    let e = new Map,
        t = new Map,
        r = new Map,
        s = new Map,
        i = a => {
            r.set(a, !1);
            let o = e.get(a) ?? [];
            for (t.set(a, o), e.set(a, []), s.set(a, !0); o.length > 0;) o.sort(E3.sort), o.shift().execute();
            s.set(a, !1)
        };
    Gk = (a, o, u = 0) => {
        let d = vX(a),
            h = new E3(o, u),
            m = e.get(d);
        return m || (m = [], e.set(d, m)), m.push(h), r.get(d) || (r.set(d, !0), a.requestAnimationFrame(() => i(d))), h
    }
})();

function bX(e) {
    let t = e.getBoundingClientRect(),
        r = lo(e);
    return {
        left: t.left + r.scrollX,
        top: t.top + r.scrollY,
        width: t.width,
        height: t.height
    }
}
var Qs = {
        CLICK: "click",
        MOUSE_DOWN: "mousedown",
        MOUSE_OVER: "mouseover",
        MOUSE_LEAVE: "mouseleave",
        MOUSE_WHEEL: "wheel",
        POINTER_UP: "pointerup",
        POINTER_DOWN: "pointerdown",
        POINTER_MOVE: "pointermove",
        KEY_DOWN: "keydown",
        KEY_UP: "keyup",
        BEFORE_UNLOAD: "beforeunload",
        CHANGE: "change",
        FOCUS: "focus",
        BLUR: "blur",
        INPUT: "input"
    },
    CX = class {
        constructor(e) {
            this.domNode = e, this._maxWidth = "", this._width = "", this._height = "", this._top = "", this._left = "", this._bottom = "", this._right = "", this._paddingTop = "", this._paddingLeft = "", this._paddingBottom = "", this._paddingRight = "", this._fontFamily = "", this._fontWeight = "", this._fontSize = "", this._fontStyle = "", this._fontFeatureSettings = "", this._fontVariationSettings = "", this._textDecoration = "", this._lineHeight = "", this._letterSpacing = "", this._className = "", this._display = "", this._position = "", this._visibility = "", this._color = "", this._backgroundColor = "", this._layerHint = !1, this._contain = "none", this._boxShadow = ""
        }
        setMaxWidth(e) {
            let t = ua(e);
            this._maxWidth !== t && (this._maxWidth = t, this.domNode.style.maxWidth = this._maxWidth)
        }
        setWidth(e) {
            let t = ua(e);
            this._width !== t && (this._width = t, this.domNode.style.width = this._width)
        }
        setHeight(e) {
            let t = ua(e);
            this._height !== t && (this._height = t, this.domNode.style.height = this._height)
        }
        setTop(e) {
            let t = ua(e);
            this._top !== t && (this._top = t, this.domNode.style.top = this._top)
        }
        setLeft(e) {
            let t = ua(e);
            this._left !== t && (this._left = t, this.domNode.style.left = this._left)
        }
        setBottom(e) {
            let t = ua(e);
            this._bottom !== t && (this._bottom = t, this.domNode.style.bottom = this._bottom)
        }
        setRight(e) {
            let t = ua(e);
            this._right !== t && (this._right = t, this.domNode.style.right = this._right)
        }
        setPaddingTop(e) {
            let t = ua(e);
            this._paddingTop !== t && (this._paddingTop = t, this.domNode.style.paddingTop = this._paddingTop)
        }
        setPaddingLeft(e) {
            let t = ua(e);
            this._paddingLeft !== t && (this._paddingLeft = t, this.domNode.style.paddingLeft = this._paddingLeft)
        }
        setPaddingBottom(e) {
            let t = ua(e);
            this._paddingBottom !== t && (this._paddingBottom = t, this.domNode.style.paddingBottom = this._paddingBottom)
        }
        setPaddingRight(e) {
            let t = ua(e);
            this._paddingRight !== t && (this._paddingRight = t, this.domNode.style.paddingRight = this._paddingRight)
        }
        setFontFamily(e) {
            this._fontFamily !== e && (this._fontFamily = e, this.domNode.style.fontFamily = this._fontFamily)
        }
        setFontWeight(e) {
            this._fontWeight !== e && (this._fontWeight = e, this.domNode.style.fontWeight = this._fontWeight)
        }
        setFontSize(e) {
            let t = ua(e);
            this._fontSize !== t && (this._fontSize = t, this.domNode.style.fontSize = this._fontSize)
        }
        setFontStyle(e) {
            this._fontStyle !== e && (this._fontStyle = e, this.domNode.style.fontStyle = this._fontStyle)
        }
        setFontFeatureSettings(e) {
            this._fontFeatureSettings !== e && (this._fontFeatureSettings = e, this.domNode.style.fontFeatureSettings = this._fontFeatureSettings)
        }
        setFontVariationSettings(e) {
            this._fontVariationSettings !== e && (this._fontVariationSettings = e, this.domNode.style.fontVariationSettings = this._fontVariationSettings)
        }
        setTextDecoration(e) {
            this._textDecoration !== e && (this._textDecoration = e, this.domNode.style.textDecoration = this._textDecoration)
        }
        setLineHeight(e) {
            let t = ua(e);
            this._lineHeight !== t && (this._lineHeight = t, this.domNode.style.lineHeight = this._lineHeight)
        }
        setLetterSpacing(e) {
            let t = ua(e);
            this._letterSpacing !== t && (this._letterSpacing = t, this.domNode.style.letterSpacing = this._letterSpacing)
        }
        setClassName(e) {
            this._className !== e && (this._className = e, this.domNode.className = this._className)
        }
        toggleClassName(e, t) {
            this.domNode.classList.toggle(e, t), this._className = this.domNode.className
        }
        setDisplay(e) {
            this._display !== e && (this._display = e, this.domNode.style.display = this._display)
        }
        setPosition(e) {
            this._position !== e && (this._position = e, this.domNode.style.position = this._position)
        }
        setVisibility(e) {
            this._visibility !== e && (this._visibility = e, this.domNode.style.visibility = this._visibility)
        }
        setColor(e) {
            this._color !== e && (this._color = e, this.domNode.style.color = this._color)
        }
        setBackgroundColor(e) {
            this._backgroundColor !== e && (this._backgroundColor = e, this.domNode.style.backgroundColor = this._backgroundColor)
        }
        setLayerHinting(e) {
            this._layerHint !== e && (this._layerHint = e, this.domNode.style.transform = this._layerHint ? "translate3d(0px, 0px, 0px)" : "")
        }
        setBoxShadow(e) {
            this._boxShadow !== e && (this._boxShadow = e, this.domNode.style.boxShadow = e)
        }
        setContain(e) {
            this._contain !== e && (this._contain = e, this.domNode.style.contain = this._contain)
        }
        setAttribute(e, t) {
            this.domNode.setAttribute(e, t)
        }
        removeAttribute(e) {
            this.domNode.removeAttribute(e)
        }
        appendChild(e) {
            this.domNode.appendChild(e.domNode)
        }
        removeChild(e) {
            this.domNode.removeChild(e.domNode)
        }
    };

function ua(e) {
    return typeof e == "number" ? `${e}px` : e
}

function ex(e) {
    return new CX(e)
}
