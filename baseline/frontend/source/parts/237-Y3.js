var Y3 = class {
        constructor(e) {
            this._handler = e, this._data = "", this._params = $p, this._hitLimit = !1
        }
        hook(e) {
            this._params = e.length > 1 || e.params[0] ? e.clone() : $p, this._data = "", this._hitLimit = !1
        }
        put(e, t, r) {
            this._hitLimit || (this._data += vy(e, t, r), this._data.length > 1e7 && (this._data = "", this._hitLimit = !0))
        }
        unhook(e) {
            let t = !1;
            if (this._hitLimit) t = !1;
            else if (e && (t = this._handler(this._data, this._params), t instanceof Promise)) return t.then(r => (this._params = $p, this._data = "", this._hitLimit = !1, r));
            return this._params = $p, this._data = "", this._hitLimit = !1, t
        }
    },
    WQ = class {
        constructor(e) {
            this.table = new Uint8Array(e)
        }
        setDefault(e, t) {
            this.table.fill(e << 4 | t)
        }
        add(e, t, r, s) {
            this.table[t << 8 | e] = r << 4 | s
        }
        addMany(e, t, r, s) {
            for (let i = 0; i < e.length; i++) this.table[t << 8 | e[i]] = r << 4 | s
        }
    },
    fl = 160,
    JQ = (function() {
        let e = new WQ(4095),
            t = Array.apply(null, Array(256)).map((u, d) => d),
            r = (u, d) => t.slice(u, d),
            s = r(32, 127),
            i = r(0, 24);
        i.push(25), i.push.apply(i, r(28, 32));
        let a = r(0, 14),
            o;
        e.setDefault(1, 0), e.addMany(s, 0, 2, 0);
        for (o in a) e.addMany([24, 26, 153, 154], o, 3, 0), e.addMany(r(128, 144), o, 3, 0), e.addMany(r(144, 152), o, 3, 0), e.add(156, o, 0, 0), e.add(27, o, 11, 1), e.add(157, o, 4, 8), e.addMany([152, 158, 159], o, 0, 7), e.add(155, o, 11, 3), e.add(144, o, 11, 9);
        return e.addMany(i, 0, 3, 0), e.addMany(i, 1, 3, 1), e.add(127, 1, 0, 1), e.addMany(i, 8, 0, 8), e.addMany(i, 3, 3, 3), e.add(127, 3, 0, 3), e.addMany(i, 4, 3, 4), e.add(127, 4, 0, 4), e.addMany(i, 6, 3, 6), e.addMany(i, 5, 3, 5), e.add(127, 5, 0, 5), e.addMany(i, 2, 3, 2), e.add(127, 2, 0, 2), e.add(93, 1, 4, 8), e.addMany(s, 8, 5, 8), e.add(127, 8, 5, 8), e.addMany([156, 27, 24, 26, 7], 8, 6, 0), e.addMany(r(28, 32), 8, 0, 8), e.addMany([88, 94, 95], 1, 0, 7), e.addMany(s, 7, 0, 7), e.addMany(i, 7, 0, 7), e.add(156, 7, 0, 0), e.add(127, 7, 0, 7), e.add(91, 1, 11, 3), e.addMany(r(64, 127), 3, 7, 0), e.addMany(r(48, 60), 3, 8, 4), e.addMany([60, 61, 62, 63], 3, 9, 4), e.addMany(r(48, 60), 4, 8, 4), e.addMany(r(64, 127), 4, 7, 0), e.addMany([60, 61, 62, 63], 4, 0, 6), e.addMany(r(32, 64), 6, 0, 6), e.add(127, 6, 0, 6), e.addMany(r(64, 127), 6, 0, 0), e.addMany(r(32, 48), 3, 9, 5), e.addMany(r(32, 48), 5, 9, 5), e.addMany(r(48, 64), 5, 0, 6), e.addMany(r(64, 127), 5, 7, 0), e.addMany(r(32, 48), 4, 9, 5), e.addMany(r(32, 48), 1, 9, 2), e.addMany(r(32, 48), 2, 9, 2), e.addMany(r(48, 127), 2, 10, 0), e.addMany(r(48, 80), 1, 10, 0), e.addMany(r(81, 88), 1, 10, 0), e.addMany([89, 90, 92], 1, 10, 0), e.addMany(r(96, 127), 1, 10, 0), e.add(80, 1, 11, 9), e.addMany(i, 9, 0, 9), e.add(127, 9, 0, 9), e.addMany(r(28, 32), 9, 0, 9), e.addMany(r(32, 48), 9, 9, 12), e.addMany(r(48, 60), 9, 8, 10), e.addMany([60, 61, 62, 63], 9, 9, 10), e.addMany(i, 11, 0, 11), e.addMany(r(32, 128), 11, 0, 11), e.addMany(r(28, 32), 11, 0, 11), e.addMany(i, 10, 0, 10), e.add(127, 10, 0, 10), e.addMany(r(28, 32), 10, 0, 10), e.addMany(r(48, 60), 10, 8, 10), e.addMany([60, 61, 62, 63], 10, 0, 11), e.addMany(r(32, 48), 10, 9, 12), e.addMany(i, 12, 0, 12), e.add(127, 12, 0, 12), e.addMany(r(28, 32), 12, 0, 12), e.addMany(r(32, 48), 12, 9, 12), e.addMany(r(48, 64), 12, 0, 11), e.addMany(r(64, 127), 12, 12, 13), e.addMany(r(64, 127), 10, 12, 13), e.addMany(r(64, 127), 9, 12, 13), e.addMany(i, 13, 13, 13), e.addMany(s, 13, 13, 13), e.add(127, 13, 0, 13), e.addMany([27, 156, 24, 26], 13, 14, 0), e.add(fl, 0, 2, 0), e.add(fl, 8, 5, 8), e.add(fl, 6, 0, 6), e.add(fl, 11, 0, 11), e.add(fl, 13, 13, 13), e
    })(),
    VQ = class extends yr {
        constructor(e = JQ) {
            super(), this._transitions = e, this._parseStack = {
                state: 0,
                handlers: [],
                handlerPos: 0,
                transition: 0,
                chunkPos: 0
            }, this.initialState = 0, this.currentState = this.initialState, this._params = new qF, this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0, this._printHandlerFb = (t, r, s) => {}, this._executeHandlerFb = t => {}, this._csiHandlerFb = (t, r) => {}, this._escHandlerFb = t => {}, this._errorHandlerFb = t => t, this._printHandler = this._printHandlerFb, this._executeHandlers = Object.create(null), this._csiHandlers = Object.create(null), this._escHandlers = Object.create(null), this._register(Kn(() => {
                this._csiHandlers = Object.create(null), this._executeHandlers = Object.create(null), this._escHandlers = Object.create(null)
            })), this._oscParser = this._register(new qQ), this._dcsParser = this._register(new KQ), this._errorHandler = this._errorHandlerFb, this.registerEscHandler({
                final: "\\"
            }, () => !0)
        }
        _identifier(e, t = [64, 126]) {
            let r = 0;
            if (e.prefix) {
                if (e.prefix.length > 1) throw new Error("only one byte as prefix supported");
                if (r = e.prefix.charCodeAt(0), r && 60 > r || r > 63) throw new Error("prefix must be in range 0x3c .. 0x3f")
            }
            if (e.intermediates) {
                if (e.intermediates.length > 2) throw new Error("only two bytes as intermediates are supported");
                for (let i = 0; i < e.intermediates.length; ++i) {
                    let a = e.intermediates.charCodeAt(i);
                    if (32 > a || a > 47) throw new Error("intermediate must be in range 0x20 .. 0x2f");
                    r <<= 8, r |= a
                }
            }
            if (e.final.length !== 1) throw new Error("final must be a single byte");
            let s = e.final.charCodeAt(0);
            if (t[0] > s || s > t[1]) throw new Error(`final must be in range ${t[0]} .. ${t[1]}`);
            return r <<= 8, r |= s, r
        }
        identToString(e) {
            let t = [];
            for (; e;) t.push(String.fromCharCode(e & 255)), e >>= 8;
            return t.reverse().join("")
        }
        setPrintHandler(e) {
            this._printHandler = e
        }
        clearPrintHandler() {
            this._printHandler = this._printHandlerFb
        }
        registerEscHandler(e, t) {
            let r = this._identifier(e, [48, 126]);
            this._escHandlers[r] === void 0 && (this._escHandlers[r] = []);
            let s = this._escHandlers[r];
            return s.push(t), {
                dispose: () => {
                    let i = s.indexOf(t);
                    i !== -1 && s.splice(i, 1)
                }
            }
        }
        clearEscHandler(e) {
            this._escHandlers[this._identifier(e, [48, 126])] && delete this._escHandlers[this._identifier(e, [48, 126])]
        }
        setEscHandlerFallback(e) {
            this._escHandlerFb = e
        }
        setExecuteHandler(e, t) {
            this._executeHandlers[e.charCodeAt(0)] = t
        }
        clearExecuteHandler(e) {
            this._executeHandlers[e.charCodeAt(0)] && delete this._executeHandlers[e.charCodeAt(0)]
        }
        setExecuteHandlerFallback(e) {
            this._executeHandlerFb = e
        }
        registerCsiHandler(e, t) {
            let r = this._identifier(e);
            this._csiHandlers[r] === void 0 && (this._csiHandlers[r] = []);
            let s = this._csiHandlers[r];
            return s.push(t), {
                dispose: () => {
                    let i = s.indexOf(t);
                    i !== -1 && s.splice(i, 1)
                }
            }
        }
        clearCsiHandler(e) {
            this._csiHandlers[this._identifier(e)] && delete this._csiHandlers[this._identifier(e)]
        }
        setCsiHandlerFallback(e) {
            this._csiHandlerFb = e
        }
        registerDcsHandler(e, t) {
            return this._dcsParser.registerHandler(this._identifier(e), t)
        }
        clearDcsHandler(e) {
            this._dcsParser.clearHandler(this._identifier(e))
        }
        setDcsHandlerFallback(e) {
            this._dcsParser.setHandlerFallback(e)
        }
        registerOscHandler(e, t) {
            return this._oscParser.registerHandler(e, t)
        }
        clearOscHandler(e) {
            this._oscParser.clearHandler(e)
        }
        setOscHandlerFallback(e) {
            this._oscParser.setHandlerFallback(e)
        }
        setErrorHandler(e) {
            this._errorHandler = e
        }
        clearErrorHandler() {
            this._errorHandler = this._errorHandlerFb
        }
        reset() {
            this.currentState = this.initialState, this._oscParser.reset(), this._dcsParser.reset(), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0, this._parseStack.state !== 0 && (this._parseStack.state = 2, this._parseStack.handlers = [])
        }
        _preserveStack(e, t, r, s, i) {
            this._parseStack.state = e, this._parseStack.handlers = t, this._parseStack.handlerPos = r, this._parseStack.transition = s, this._parseStack.chunkPos = i
        }
        parse(e, t, r) {
            let s = 0,
                i = 0,
                a = 0,
                o;
            if (this._parseStack.state)
                if (this._parseStack.state === 2) this._parseStack.state = 0, a = this._parseStack.chunkPos + 1;
                else {
                    if (r === void 0 || this._parseStack.state === 1) throw this._parseStack.state = 1, new Error("improper continuation due to previous async handler, giving up parsing");
                    let u = this._parseStack.handlers,
                        d = this._parseStack.handlerPos - 1;
                    switch (this._parseStack.state) {
                        case 3:
                            if (r === !1 && d > -1) {
                                for (; d >= 0 && (o = u[d](this._params), o !== !0); d--)
                                    if (o instanceof Promise) return this._parseStack.handlerPos = d, o
                            }
                            this._parseStack.handlers = [];
                            break;
                        case 4:
                            if (r === !1 && d > -1) {
                                for (; d >= 0 && (o = u[d](), o !== !0); d--)
                                    if (o instanceof Promise) return this._parseStack.handlerPos = d, o
                            }
                            this._parseStack.handlers = [];
                            break;
                        case 6:
                            if (s = e[this._parseStack.chunkPos], o = this._dcsParser.unhook(s !== 24 && s !== 26, r), o) return o;
                            s === 27 && (this._parseStack.transition |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0;
                            break;
                        case 5:
                            if (s = e[this._parseStack.chunkPos], o = this._oscParser.end(s !== 24 && s !== 26, r), o) return o;
                            s === 27 && (this._parseStack.transition |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0;
                            break
                    }
                    this._parseStack.state = 0, a = this._parseStack.chunkPos + 1, this.precedingJoinState = 0, this.currentState = this._parseStack.transition & 15
                } for (let u = a; u < t; ++u) {
                switch (s = e[u], i = this._transitions.table[this.currentState << 8 | (s < 160 ? s : fl)], i >> 4) {
                    case 2:
                        for (let g = u + 1;; ++g) {
                            if (g >= t || (s = e[g]) < 32 || s > 126 && s < fl) {
                                this._printHandler(e, u, g), u = g - 1;
                                break
                            }
                            if (++g >= t || (s = e[g]) < 32 || s > 126 && s < fl) {
                                this._printHandler(e, u, g), u = g - 1;
                                break
                            }
                            if (++g >= t || (s = e[g]) < 32 || s > 126 && s < fl) {
                                this._printHandler(e, u, g), u = g - 1;
                                break
                            }
                            if (++g >= t || (s = e[g]) < 32 || s > 126 && s < fl) {
                                this._printHandler(e, u, g), u = g - 1;
                                break
                            }
                        }
                        break;
                    case 3:
                        this._executeHandlers[s] ? this._executeHandlers[s]() : this._executeHandlerFb(s), this.precedingJoinState = 0;
                        break;
                    case 0:
                        break;
                    case 1:
                        if (this._errorHandler({
                                position: u,
                                code: s,
                                currentState: this.currentState,
                                collect: this._collect,
                                params: this._params,
                                abort: !1
                            }).abort) return;
                        break;
                    case 7:
                        let d = this._csiHandlers[this._collect << 8 | s],
                            h = d ? d.length - 1 : -1;
                        for (; h >= 0 && (o = d[h](this._params), o !== !0); h--)
                            if (o instanceof Promise) return this._preserveStack(3, d, h, i, u), o;
                        h < 0 && this._csiHandlerFb(this._collect << 8 | s, this._params), this.precedingJoinState = 0;
                        break;
                    case 8:
                        do switch (s) {
                            case 59:
                                this._params.addParam(0);
                                break;
                            case 58:
                                this._params.addSubParam(-1);
                                break;
                            default:
                                this._params.addDigit(s - 48)
                        }
                        while (++u < t && (s = e[u]) > 47 && s < 60);
                        u--;
                        break;
                    case 9:
                        this._collect <<= 8, this._collect |= s;
                        break;
                    case 10:
                        let m = this._escHandlers[this._collect << 8 | s],
                            x = m ? m.length - 1 : -1;
                        for (; x >= 0 && (o = m[x](), o !== !0); x--)
                            if (o instanceof Promise) return this._preserveStack(4, m, x, i, u), o;
                        x < 0 && this._escHandlerFb(this._collect << 8 | s), this.precedingJoinState = 0;
                        break;
                    case 11:
                        this._params.reset(), this._params.addParam(0), this._collect = 0;
                        break;
                    case 12:
                        this._dcsParser.hook(this._collect << 8 | s, this._params);
                        break;
                    case 13:
                        for (let g = u + 1;; ++g)
                            if (g >= t || (s = e[g]) === 24 || s === 26 || s === 27 || s > 127 && s < fl) {
                                this._dcsParser.put(e, u, g), u = g - 1;
                                break
                            } break;
                    case 14:
                        if (o = this._dcsParser.unhook(s !== 24 && s !== 26), o) return this._preserveStack(6, [], 0, i, u), o;
                        s === 27 && (i |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0;
                        break;
                    case 4:
                        this._oscParser.start();
                        break;
                    case 5:
                        for (let g = u + 1;; g++)
                            if (g >= t || (s = e[g]) < 32 || s > 127 && s < fl) {
                                this._oscParser.put(e, u, g), u = g - 1;
                                break
                            } break;
                    case 6:
                        if (o = this._oscParser.end(s !== 24 && s !== 26), o) return this._preserveStack(5, [], 0, i, u), o;
                        s === 27 && (i |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0;
                        break
                }
                this.currentState = i & 15
            }
        }
    },
    YQ = /^([\da-f])\/([\da-f])\/([\da-f])$|^([\da-f]{2})\/([\da-f]{2})\/([\da-f]{2})$|^([\da-f]{3})\/([\da-f]{3})\/([\da-f]{3})$|^([\da-f]{4})\/([\da-f]{4})\/([\da-f]{4})$/,
    XQ = /^[\da-f]+$/;

