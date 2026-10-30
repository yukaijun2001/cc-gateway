var wj = class jj {
    constructor(t) {
        this.listenerCount = 0, this.invocationCount = 0, this.elapsedOverall = 0, this.durations = [], this.name = `${t}_${jj._idPool++}`, jj.all.add(this)
    }
    start(t) {
        this._stopWatch = new LY, this.listenerCount = t
    }
    stop() {
        if (this._stopWatch) {
            let t = this._stopWatch.elapsed();
            this.durations.push(t), this.elapsedOverall += t, this.invocationCount += 1, this._stopWatch = void 0
        }
    }
};
wj.all = new Set, wj._idPool = 0;
var RY = wj,
    IY = -1,
    BF = class _F {
        constructor(t, r, s = (_F._idPool++).toString(16).padStart(3, "0")) {
            this._errorHandler = t, this.threshold = r, this.name = s, this._warnCountdown = 0
        }
        dispose() {
            var t;
            (t = this._stacks) == null || t.clear()
        }
        check(t, r) {
            let s = this.threshold;
            if (s <= 0 || r < s) return;
            this._stacks || (this._stacks = new Map);
            let i = this._stacks.get(t.value) || 0;
            if (this._stacks.set(t.value, i + 1), this._warnCountdown -= 1, this._warnCountdown <= 0) {
                this._warnCountdown = s * .5;
                let [a, o] = this.getMostFrequentStack(), u = `[${this.name}] potential listener LEAK detected, having ${r} listeners already. MOST frequent listener (${o}):`;
                console.warn(u), console.warn(a);
                let d = new HY(u, a);
                this._errorHandler(d)
            }
            return () => {
                let a = this._stacks.get(t.value) || 0;
                this._stacks.set(t.value, a - 1)
            }
        }
        getMostFrequentStack() {
            if (!this._stacks) return;
            let t, r = 0;
            for (let [s, i] of this._stacks)(!t || r < i) && (t = [s, i], r = i);
            return t
        }
    };
BF._idPool = 1;
var FY = BF,
    $Y = class yF {
        constructor(t) {
            this.value = t
        }
        static create() {
            let t = new Error;
            return new yF(t.stack ?? "")
        }
        print() {
            console.warn(this.value.split(`
`).slice(2).join(`
`))
        }
    },
    HY = class extends Error {
        constructor(e, t) {
            super(e), this.name = "ListenerLeakError", this.stack = t
        }
    },
    UY = class extends Error {
        constructor(e, t) {
            super(e), this.name = "ListenerRefusalError", this.stack = t
        }
    },
    zY = 0,
    w0 = class {
        constructor(e) {
            this.value = e, this.id = zY++
        }
    },
    GY = 2,
    qY, tt = class {
        constructor(e) {
            var t, r, s, i;
            this._size = 0, this._options = e, this._leakageMon = (t = this._options) != null && t.leakWarningThreshold ? new FY((e == null ? void 0 : e.onListenerError) ?? jB, ((r = this._options) == null ? void 0 : r.leakWarningThreshold) ?? IY) : void 0, this._perfMon = (s = this._options) != null && s._profName ? new RY(this._options._profName) : void 0, this._deliveryQueue = (i = this._options) == null ? void 0 : i.deliveryQueue
        }
        dispose() {
            var e, t, r, s;
            this._disposed || (this._disposed = !0, ((e = this._deliveryQueue) == null ? void 0 : e.current) === this && this._deliveryQueue.reset(), this._listeners && (this._listeners = void 0, this._size = 0), (r = (t = this._options) == null ? void 0 : t.onDidRemoveLastListener) == null || r.call(t), (s = this._leakageMon) == null || s.dispose())
        }
        get event() {
            return this._event ?? (this._event = (e, t, r) => {
                var o, u, d, h, m;
                if (this._leakageMon && this._size > this._leakageMon.threshold ** 2) {
                    let x = `[${this._leakageMon.name}] REFUSES to accept new listeners because it exceeded its threshold by far (${this._size} vs ${this._leakageMon.threshold})`;
                    console.warn(x);
                    let g = this._leakageMon.getMostFrequentStack() ?? ["UNKNOWN stack", -1],
                        B = new UY(`${x}. HINT: Stack shows most frequent listener (${g[1]}-times)`, g[0]);
                    return (((o = this._options) == null ? void 0 : o.onListenerError) || jB)(B), yr.None
                }
                if (this._disposed) return yr.None;
                t && (e = e.bind(t));
                let s = new w0(e),
                    i;
                this._leakageMon && this._size >= Math.ceil(this._leakageMon.threshold * .2) && (s.stack = $Y.create(), i = this._leakageMon.check(s.stack, this._size + 1)), this._listeners ? this._listeners instanceof w0 ? (this._deliveryQueue ?? (this._deliveryQueue = new KY), this._listeners = [this._listeners, s]) : this._listeners.push(s) : ((d = (u = this._options) == null ? void 0 : u.onWillAddFirstListener) == null || d.call(u, this), this._listeners = s, (m = (h = this._options) == null ? void 0 : h.onDidAddFirstListener) == null || m.call(h, this)), this._size++;
                let a = Kn(() => {
                    i == null || i(), this._removeListener(s)
                });
                return r instanceof Cu ? r.add(a) : Array.isArray(r) && r.push(a), a
            }), this._event
        }
        _removeListener(e) {
            var i, a, o, u;
            if ((a = (i = this._options) == null ? void 0 : i.onWillRemoveListener) == null || a.call(i, this), !this._listeners) return;
            if (this._size === 1) {
                this._listeners = void 0, (u = (o = this._options) == null ? void 0 : o.onDidRemoveLastListener) == null || u.call(o, this), this._size = 0;
                return
            }
            let t = this._listeners,
                r = t.indexOf(e);
            if (r === -1) throw console.log("disposed?", this._disposed), console.log("size?", this._size), console.log("arr?", JSON.stringify(this._listeners)), new Error("Attempted to dispose unknown listener");
            this._size--, t[r] = void 0;
            let s = this._deliveryQueue.current === this;
            if (this._size * GY <= t.length) {
                let d = 0;
                for (let h = 0; h < t.length; h++) t[h] ? t[d++] = t[h] : s && (this._deliveryQueue.end--, d < this._deliveryQueue.i && this._deliveryQueue.i--);
                t.length = d
            }
        }
        _deliver(e, t) {
            var s;
            if (!e) return;
            let r = ((s = this._options) == null ? void 0 : s.onListenerError) || jB;
            if (!r) {
                e.value(t);
                return
            }
            try {
                e.value(t)
            } catch (i) {
                r(i)
            }
        }
        _deliverQueue(e) {
            let t = e.current._listeners;
            for (; e.i < e.end;) this._deliver(t[e.i++], e.value);
            e.reset()
        }
        fire(e) {
            var t, r, s, i;
            if ((t = this._deliveryQueue) != null && t.current && (this._deliverQueue(this._deliveryQueue), (r = this._perfMon) == null || r.stop()), (s = this._perfMon) == null || s.start(this._size), this._listeners)
                if (this._listeners instanceof w0) this._deliver(this._listeners, e);
                else {
                    let a = this._deliveryQueue;
                    a.enqueue(this, e, this._listeners.length), this._deliverQueue(a)
                }(i = this._perfMon) == null || i.stop()
        }
        hasListeners() {
            return this._size > 0
        }
    },
    KY = class {
        constructor() {
            this.i = -1, this.end = 0
        }
        enqueue(e, t, r) {
            this.i = 0, this.end = r, this.current = e, this.value = t
        }
        reset() {
            this.i = this.end, this.current = void 0, this.value = void 0
        }
    },
    Sj = class {
        constructor() {
            this.mapWindowIdToZoomLevel = new Map, this._onDidChangeZoomLevel = new tt, this.onDidChangeZoomLevel = this._onDidChangeZoomLevel.event, this.mapWindowIdToZoomFactor = new Map, this._onDidChangeFullscreen = new tt, this.onDidChangeFullscreen = this._onDidChangeFullscreen.event, this.mapWindowIdToFullScreen = new Map
        }
        getZoomLevel(t) {
            return this.mapWindowIdToZoomLevel.get(this.getWindowId(t)) ?? 0
        }
        setZoomLevel(t, r) {
            if (this.getZoomLevel(r) === t) return;
            let s = this.getWindowId(r);
            this.mapWindowIdToZoomLevel.set(s, t), this._onDidChangeZoomLevel.fire(s)
        }
        getZoomFactor(t) {
            return this.mapWindowIdToZoomFactor.get(this.getWindowId(t)) ?? 1
        }
        setZoomFactor(t, r) {
            this.mapWindowIdToZoomFactor.set(this.getWindowId(r), t)
        }
        setFullscreen(t, r) {
            if (this.isFullscreen(r) === t) return;
            let s = this.getWindowId(r);
            this.mapWindowIdToFullScreen.set(s, t), this._onDidChangeFullscreen.fire(s)
        }
        isFullscreen(t) {
            return !!this.mapWindowIdToFullScreen.get(this.getWindowId(t))
        }
        getWindowId(t) {
            return t.vscodeWindowId
        }
    };
Sj.INSTANCE = new Sj;
var $k = Sj;

function WY(e, t, r) {
    typeof t == "string" && (t = e.matchMedia(t)), t.addEventListener("change", r)
}
$k.INSTANCE.onDidChangeZoomLevel;

function JY(e) {
    return $k.INSTANCE.getZoomFactor(e)
}
$k.INSTANCE.onDidChangeFullscreen;
var Lf = typeof navigator == "object" ? navigator.userAgent : "",
    kj = Lf.indexOf("Firefox") >= 0,
    VY = Lf.indexOf("AppleWebKit") >= 0,
    Hk = Lf.indexOf("Chrome") >= 0,
    YY = !Hk && Lf.indexOf("Safari") >= 0;
Lf.indexOf("Electron/") >= 0;
Lf.indexOf("Android") >= 0;
var j0 = !1;
if (typeof rc.matchMedia == "function") {
    let e = rc.matchMedia("(display-mode: standalone) or (display-mode: window-controls-overlay)"),
        t = rc.matchMedia("(display-mode: fullscreen)");
    j0 = e.matches, WY(rc, e, ({
        matches: r
    }) => {
        j0 && t.matches || (j0 = r)
    })
}
var rf = "en",
    Nj = !1,
    Ej = !1,
    SB = !1,
    bF = !1,
    Av, kB = rf,
    _3 = rf,
    XY, Tl, wd = globalThis,
    yi, MI;
typeof wd.vscode < "u" && typeof wd.vscode.process < "u" ? yi = wd.vscode.process : typeof process < "u" && typeof((MI = process == null ? void 0 : process.versions) == null ? void 0 : MI.node) == "string" && (yi = process);
var LI, QY = typeof((LI = yi == null ? void 0 : yi.versions) == null ? void 0 : LI.electron) == "string",
    ZY = QY && (yi == null ? void 0 : yi.type) === "renderer",
    RI;
if (typeof yi == "object") {
    Nj = yi.platform === "win32", Ej = yi.platform === "darwin", SB = yi.platform === "linux", SB && yi.env.SNAP && yi.env.SNAP_REVISION, yi.env.CI || yi.env.BUILD_ARTIFACTSTAGINGDIRECTORY, Av = rf, kB = rf;
    let e = yi.env.VSCODE_NLS_CONFIG;
    if (e) try {
        let t = JSON.parse(e);
        Av = t.userLocale, _3 = t.osLocale, kB = t.resolvedLanguage || rf, XY = (RI = t.languagePack) == null ? void 0 : RI.translationsConfigFile
    } catch {}
    bF = !0
} else typeof navigator == "object" && !ZY ? (Tl = navigator.userAgent, Nj = Tl.indexOf("Windows") >= 0, Ej = Tl.indexOf("Macintosh") >= 0, (Tl.indexOf("Macintosh") >= 0 || Tl.indexOf("iPad") >= 0 || Tl.indexOf("iPhone") >= 0) && navigator.maxTouchPoints && navigator.maxTouchPoints > 0, SB = Tl.indexOf("Linux") >= 0, (Tl == null ? void 0 : Tl.indexOf("Mobi")) >= 0, kB = globalThis._VSCODE_NLS_LANGUAGE || rf, Av = navigator.language.toLowerCase(), _3 = Av) : console.error("Unable to resolve platform.");
var CF = Nj,
    mo = Ej,
    eX = SB,
    y3 = bF,
    vo = Tl,
    nu = kB,
    tX;
(e => {
    function t() {
        return nu
    }
    e.value = t;

    function r() {
        return nu.length === 2 ? nu === "en" : nu.length >= 3 ? nu[0] === "e" && nu[1] === "n" && nu[2] === "-" : !1
    }
    e.isDefaultVariant = r;

    function s() {
        return nu === "en"
    }
    e.isDefault = s
})(tX || (tX = {}));
var rX = typeof wd.postMessage == "function" && !wd.importScripts;
(() => {
    if (rX) {
        let e = [];
        wd.addEventListener("message", r => {
            if (r.data && r.data.vscodeScheduleAsyncWork)
                for (let s = 0, i = e.length; s < i; s++) {
                    let a = e[s];
                    if (a.id === r.data.vscodeScheduleAsyncWork) {
                        e.splice(s, 1), a.callback();
                        return
                    }
                }
        });
        let t = 0;
        return r => {
            let s = ++t;
            e.push({
                id: s,
                callback: r
            }), wd.postMessage({
                vscodeScheduleAsyncWork: s
            }, "*")
        }
    }
    return e => setTimeout(e)
})();
var nX = !!(vo && vo.indexOf("Chrome") >= 0);
vo && vo.indexOf("Firefox") >= 0;
!nX && vo && vo.indexOf("Safari") >= 0;
vo && vo.indexOf("Edg/") >= 0;
vo && vo.indexOf("Android") >= 0;
var Ah = typeof navigator == "object" ? navigator : {};
y3 || document.queryCommandSupported && document.queryCommandSupported("copy") || Ah && Ah.clipboard && Ah.clipboard.writeText, y3 || Ah && Ah.clipboard && Ah.clipboard.readText;
