var UQ = class {
        constructor() {
            if (this.version = "6", !Hs) {
                Hs = new Uint8Array(65536), Hs.fill(1), Hs[0] = 0, Hs.fill(0, 1, 32), Hs.fill(0, 127, 160), Hs.fill(2, 4352, 4448), Hs[9001] = 2, Hs[9002] = 2, Hs.fill(2, 11904, 42192), Hs[12351] = 1, Hs.fill(2, 44032, 55204), Hs.fill(2, 63744, 64256), Hs.fill(2, 65040, 65050), Hs.fill(2, 65072, 65136), Hs.fill(2, 65280, 65377), Hs.fill(2, 65504, 65511);
                for (let e = 0; e < T0.length; ++e) Hs.fill(0, T0[e][0], T0[e][1] + 1)
            }
        }
        wcwidth(e) {
            return e < 32 ? 0 : e < 127 ? 1 : e < 65536 ? Hs[e] : HQ(e, $Q) ? 0 : e >= 131072 && e <= 196605 || e >= 196608 && e <= 262141 ? 2 : 1
        }
        charProperties(e, t) {
            let r = this.wcwidth(e),
                s = r === 0 && t !== 0;
            if (s) {
                let i = md.extractWidth(t);
                i === 0 ? s = !1 : i > r && (r = i)
            }
            return md.createPropertyValue(0, r, s)
        }
    },
    md = class DB {
        constructor() {
            this._providers = Object.create(null), this._active = "", this._onChange = new tt, this.onChange = this._onChange.event;
            let t = new UQ;
            this.register(t), this._active = t.version, this._activeProvider = t
        }
        static extractShouldJoin(t) {
            return (t & 1) !== 0
        }
        static extractWidth(t) {
            return t >> 1 & 3
        }
        static extractCharKind(t) {
            return t >> 3
        }
        static createPropertyValue(t, r, s = !1) {
            return (t & 16777215) << 3 | (r & 3) << 1 | (s ? 1 : 0)
        }
        dispose() {
            this._onChange.dispose()
        }
        get versions() {
            return Object.keys(this._providers)
        }
        get activeVersion() {
            return this._active
        }
        set activeVersion(t) {
            if (!this._providers[t]) throw new Error(`unknown Unicode version "${t}"`);
            this._active = t, this._activeProvider = this._providers[t], this._onChange.fire(t)
        }
        register(t) {
            this._providers[t.version] = t
        }
        wcwidth(t) {
            return this._activeProvider.wcwidth(t)
        }
        getStringCellWidth(t) {
            let r = 0,
                s = 0,
                i = t.length;
            for (let a = 0; a < i; ++a) {
                let o = t.charCodeAt(a);
                if (55296 <= o && o <= 56319) {
                    if (++a >= i) return r + this.wcwidth(o);
                    let h = t.charCodeAt(a);
                    56320 <= h && h <= 57343 ? o = (o - 55296) * 1024 + h - 56320 + 65536 : r += this.wcwidth(h)
                }
                let u = this.charProperties(o, s),
                    d = DB.extractWidth(u);
                DB.extractShouldJoin(u) && (d -= DB.extractWidth(s)), r += d, s = u
            }
            return r
        }
        charProperties(t, r) {
            return this._activeProvider.charProperties(t, r)
        }
    },
    zQ = class {
        constructor() {
            this.glevel = 0, this._charsets = []
        }
        reset() {
            this.charset = void 0, this._charsets = [], this.glevel = 0
        }
        setgLevel(e) {
            this.glevel = e, this.charset = this._charsets[e]
        }
        setgCharset(e, t) {
            this._charsets[e] = t, this.glevel === e && (this.charset = t)
        }
    };

function V3(e) {
    var s;
    let t = (s = e.buffer.lines.get(e.buffer.ybase + e.buffer.y - 1)) == null ? void 0 : s.get(e.cols - 1),
        r = e.buffer.lines.get(e.buffer.ybase + e.buffer.y);
    r && t && (r.isWrapped = t[3] !== 0 && t[3] !== 32)
}
var Ym = 2147483647,
    GQ = 256,
    qF = class Jj {
        constructor(t = 32, r = 32) {
            if (this.maxLength = t, this.maxSubParamsLength = r, r > GQ) throw new Error("maxSubParamsLength must not be greater than 256");
            this.params = new Int32Array(t), this.length = 0, this._subParams = new Int32Array(r), this._subParamsLength = 0, this._subParamsIdx = new Uint16Array(t), this._rejectDigits = !1, this._rejectSubDigits = !1, this._digitIsSub = !1
        }
        static fromArray(t) {
            let r = new Jj;
            if (!t.length) return r;
            for (let s = Array.isArray(t[0]) ? 1 : 0; s < t.length; ++s) {
                let i = t[s];
                if (Array.isArray(i))
                    for (let a = 0; a < i.length; ++a) r.addSubParam(i[a]);
                else r.addParam(i)
            }
            return r
        }
        clone() {
            let t = new Jj(this.maxLength, this.maxSubParamsLength);
            return t.params.set(this.params), t.length = this.length, t._subParams.set(this._subParams), t._subParamsLength = this._subParamsLength, t._subParamsIdx.set(this._subParamsIdx), t._rejectDigits = this._rejectDigits, t._rejectSubDigits = this._rejectSubDigits, t._digitIsSub = this._digitIsSub, t
        }
        toArray() {
            let t = [];
            for (let r = 0; r < this.length; ++r) {
                t.push(this.params[r]);
                let s = this._subParamsIdx[r] >> 8,
                    i = this._subParamsIdx[r] & 255;
                i - s > 0 && t.push(Array.prototype.slice.call(this._subParams, s, i))
            }
            return t
        }
        reset() {
            this.length = 0, this._subParamsLength = 0, this._rejectDigits = !1, this._rejectSubDigits = !1, this._digitIsSub = !1
        }
        addParam(t) {
            if (this._digitIsSub = !1, this.length >= this.maxLength) {
                this._rejectDigits = !0;
                return
            }
            if (t < -1) throw new Error("values lesser than -1 are not allowed");
            this._subParamsIdx[this.length] = this._subParamsLength << 8 | this._subParamsLength, this.params[this.length++] = t > Ym ? Ym : t
        }
        addSubParam(t) {
            if (this._digitIsSub = !0, !!this.length) {
                if (this._rejectDigits || this._subParamsLength >= this.maxSubParamsLength) {
                    this._rejectSubDigits = !0;
                    return
                }
                if (t < -1) throw new Error("values lesser than -1 are not allowed");
                this._subParams[this._subParamsLength++] = t > Ym ? Ym : t, this._subParamsIdx[this.length - 1]++
            }
        }
        hasSubParams(t) {
            return (this._subParamsIdx[t] & 255) - (this._subParamsIdx[t] >> 8) > 0
        }
        getSubParams(t) {
            let r = this._subParamsIdx[t] >> 8,
                s = this._subParamsIdx[t] & 255;
            return s - r > 0 ? this._subParams.subarray(r, s) : null
        }
        getSubParamsAll() {
            let t = {};
            for (let r = 0; r < this.length; ++r) {
                let s = this._subParamsIdx[r] >> 8,
                    i = this._subParamsIdx[r] & 255;
                i - s > 0 && (t[r] = this._subParams.slice(s, i))
            }
            return t
        }
        addDigit(t) {
            let r;
            if (this._rejectDigits || !(r = this._digitIsSub ? this._subParamsLength : this.length) || this._digitIsSub && this._rejectSubDigits) return;
            let s = this._digitIsSub ? this._subParams : this.params,
                i = s[r - 1];
            s[r - 1] = ~i ? Math.min(i * 10 + t, Ym) : t
        }
    },
    Xm = [],
    qQ = class {
        constructor() {
            this._state = 0, this._active = Xm, this._id = -1, this._handlers = Object.create(null), this._handlerFb = () => {}, this._stack = {
                paused: !1,
                loopPosition: 0,
                fallThrough: !1
            }
        }
        registerHandler(e, t) {
            this._handlers[e] === void 0 && (this._handlers[e] = []);
            let r = this._handlers[e];
            return r.push(t), {
                dispose: () => {
                    let s = r.indexOf(t);
                    s !== -1 && r.splice(s, 1)
                }
            }
        }
        clearHandler(e) {
            this._handlers[e] && delete this._handlers[e]
        }
        setHandlerFallback(e) {
            this._handlerFb = e
        }
        dispose() {
            this._handlers = Object.create(null), this._handlerFb = () => {}, this._active = Xm
        }
        reset() {
            if (this._state === 2)
                for (let e = this._stack.paused ? this._stack.loopPosition - 1 : this._active.length - 1; e >= 0; --e) this._active[e].end(!1);
            this._stack.paused = !1, this._active = Xm, this._id = -1, this._state = 0
        }
        _start() {
            if (this._active = this._handlers[this._id] || Xm, !this._active.length) this._handlerFb(this._id, "START");
            else
                for (let e = this._active.length - 1; e >= 0; e--) this._active[e].start()
        }
        _put(e, t, r) {
            if (!this._active.length) this._handlerFb(this._id, "PUT", vy(e, t, r));
            else
                for (let s = this._active.length - 1; s >= 0; s--) this._active[s].put(e, t, r)
        }
        start() {
            this.reset(), this._state = 1
        }
        put(e, t, r) {
            if (this._state !== 3) {
                if (this._state === 1)
                    for (; t < r;) {
                        let s = e[t++];
                        if (s === 59) {
                            this._state = 2, this._start();
                            break
                        }
                        if (s < 48 || 57 < s) {
                            this._state = 3;
                            return
                        }
                        this._id === -1 && (this._id = 0), this._id = this._id * 10 + s - 48
                    }
                this._state === 2 && r - t > 0 && this._put(e, t, r)
            }
        }
        end(e, t = !0) {
            if (this._state !== 0) {
                if (this._state !== 3)
                    if (this._state === 1 && this._start(), !this._active.length) this._handlerFb(this._id, "END", e);
                    else {
                        let r = !1,
                            s = this._active.length - 1,
                            i = !1;
                        if (this._stack.paused && (s = this._stack.loopPosition - 1, r = t, i = this._stack.fallThrough, this._stack.paused = !1), !i && r === !1) {
                            for (; s >= 0 && (r = this._active[s].end(e), r !== !0); s--)
                                if (r instanceof Promise) return this._stack.paused = !0, this._stack.loopPosition = s, this._stack.fallThrough = !1, r;
                            s--
                        }
                        for (; s >= 0; s--)
                            if (r = this._active[s].end(!1), r instanceof Promise) return this._stack.paused = !0, this._stack.loopPosition = s, this._stack.fallThrough = !0, r
                    } this._active = Xm, this._id = -1, this._state = 0
            }
        }
    },
    Aa = class {
        constructor(e) {
            this._handler = e, this._data = "", this._hitLimit = !1
        }
        start() {
            this._data = "", this._hitLimit = !1
        }
        put(e, t, r) {
            this._hitLimit || (this._data += vy(e, t, r), this._data.length > 1e7 && (this._data = "", this._hitLimit = !0))
        }
        end(e) {
            let t = !1;
            if (this._hitLimit) t = !1;
            else if (e && (t = this._handler(this._data), t instanceof Promise)) return t.then(r => (this._data = "", this._hitLimit = !1, r));
            return this._data = "", this._hitLimit = !1, t
        }
    },
    Qm = [],
    KQ = class {
        constructor() {
            this._handlers = Object.create(null), this._active = Qm, this._ident = 0, this._handlerFb = () => {}, this._stack = {
                paused: !1,
                loopPosition: 0,
                fallThrough: !1
            }
        }
        dispose() {
            this._handlers = Object.create(null), this._handlerFb = () => {}, this._active = Qm
        }
        registerHandler(e, t) {
            this._handlers[e] === void 0 && (this._handlers[e] = []);
            let r = this._handlers[e];
            return r.push(t), {
                dispose: () => {
                    let s = r.indexOf(t);
                    s !== -1 && r.splice(s, 1)
                }
            }
        }
        clearHandler(e) {
            this._handlers[e] && delete this._handlers[e]
        }
        setHandlerFallback(e) {
            this._handlerFb = e
        }
        reset() {
            if (this._active.length)
                for (let e = this._stack.paused ? this._stack.loopPosition - 1 : this._active.length - 1; e >= 0; --e) this._active[e].unhook(!1);
            this._stack.paused = !1, this._active = Qm, this._ident = 0
        }
        hook(e, t) {
            if (this.reset(), this._ident = e, this._active = this._handlers[e] || Qm, !this._active.length) this._handlerFb(this._ident, "HOOK", t);
            else
                for (let r = this._active.length - 1; r >= 0; r--) this._active[r].hook(t)
        }
        put(e, t, r) {
            if (!this._active.length) this._handlerFb(this._ident, "PUT", vy(e, t, r));
            else
                for (let s = this._active.length - 1; s >= 0; s--) this._active[s].put(e, t, r)
        }
        unhook(e, t = !0) {
            if (!this._active.length) this._handlerFb(this._ident, "UNHOOK", e);
            else {
                let r = !1,
                    s = this._active.length - 1,
                    i = !1;
                if (this._stack.paused && (s = this._stack.loopPosition - 1, r = t, i = this._stack.fallThrough, this._stack.paused = !1), !i && r === !1) {
                    for (; s >= 0 && (r = this._active[s].unhook(e), r !== !0); s--)
                        if (r instanceof Promise) return this._stack.paused = !0, this._stack.loopPosition = s, this._stack.fallThrough = !1, r;
                    s--
                }
                for (; s >= 0; s--)
                    if (r = this._active[s].unhook(!1), r instanceof Promise) return this._stack.paused = !0, this._stack.loopPosition = s, this._stack.fallThrough = !0, r
            }
            this._active = Qm, this._ident = 0
        }
    },
    $p = new qF;
$p.addParam(0);
