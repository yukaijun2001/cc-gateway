function Upe() {
    return _5 || (_5 = 1, (function(e) {
        var t = Object.prototype.hasOwnProperty,
            r = "~";

        function s() {}
        Object.create && (s.prototype = Object.create(null), new s().__proto__ || (r = !1));

        function i(d, h, m) {
            this.fn = d, this.context = h, this.once = m || !1
        }

        function a(d, h, m, x, g) {
            if (typeof m != "function") throw new TypeError("The listener must be a function");
            var B = new i(m, x || d, g),
                _ = r ? r + h : h;
            return d._events[_] ? d._events[_].fn ? d._events[_] = [d._events[_], B] : d._events[_].push(B) : (d._events[_] = B, d._eventsCount++), d
        }

        function o(d, h) {
            --d._eventsCount === 0 ? d._events = new s : delete d._events[h]
        }

        function u() {
            this._events = new s, this._eventsCount = 0
        }
        u.prototype.eventNames = function() {
            var h = [],
                m, x;
            if (this._eventsCount === 0) return h;
            for (x in m = this._events) t.call(m, x) && h.push(r ? x.slice(1) : x);
            return Object.getOwnPropertySymbols ? h.concat(Object.getOwnPropertySymbols(m)) : h
        }, u.prototype.listeners = function(h) {
            var m = r ? r + h : h,
                x = this._events[m];
            if (!x) return [];
            if (x.fn) return [x.fn];
            for (var g = 0, B = x.length, _ = new Array(B); g < B; g++) _[g] = x[g].fn;
            return _
        }, u.prototype.listenerCount = function(h) {
            var m = r ? r + h : h,
                x = this._events[m];
            return x ? x.fn ? 1 : x.length : 0
        }, u.prototype.emit = function(h, m, x, g, B, _) {
            var b = r ? r + h : h;
            if (!this._events[b]) return !1;
            var y = this._events[b],
                j = arguments.length,
                k, D;
            if (y.fn) {
                switch (y.once && this.removeListener(h, y.fn, void 0, !0), j) {
                    case 1:
                        return y.fn.call(y.context), !0;
                    case 2:
                        return y.fn.call(y.context, m), !0;
                    case 3:
                        return y.fn.call(y.context, m, x), !0;
                    case 4:
                        return y.fn.call(y.context, m, x, g), !0;
                    case 5:
                        return y.fn.call(y.context, m, x, g, B), !0;
                    case 6:
                        return y.fn.call(y.context, m, x, g, B, _), !0
                }
                for (D = 1, k = new Array(j - 1); D < j; D++) k[D - 1] = arguments[D];
                y.fn.apply(y.context, k)
            } else {
                var O = y.length,
                    N;
                for (D = 0; D < O; D++) switch (y[D].once && this.removeListener(h, y[D].fn, void 0, !0), j) {
                    case 1:
                        y[D].fn.call(y[D].context);
                        break;
                    case 2:
                        y[D].fn.call(y[D].context, m);
                        break;
                    case 3:
                        y[D].fn.call(y[D].context, m, x);
                        break;
                    case 4:
                        y[D].fn.call(y[D].context, m, x, g);
                        break;
                    default:
                        if (!k)
                            for (N = 1, k = new Array(j - 1); N < j; N++) k[N - 1] = arguments[N];
                        y[D].fn.apply(y[D].context, k)
                }
            }
            return !0
        }, u.prototype.on = function(h, m, x) {
            return a(this, h, m, x, !1)
        }, u.prototype.once = function(h, m, x) {
            return a(this, h, m, x, !0)
        }, u.prototype.removeListener = function(h, m, x, g) {
            var B = r ? r + h : h;
            if (!this._events[B]) return this;
            if (!m) return o(this, B), this;
            var _ = this._events[B];
            if (_.fn) _.fn === m && (!g || _.once) && (!x || _.context === x) && o(this, B);
            else {
                for (var b = 0, y = [], j = _.length; b < j; b++)(_[b].fn !== m || g && !_[b].once || x && _[b].context !== x) && y.push(_[b]);
                y.length ? this._events[B] = y.length === 1 ? y[0] : y : o(this, B)
            }
            return this
        }, u.prototype.removeAllListeners = function(h) {
            var m;
            return h ? (m = r ? r + h : h, this._events[m] && o(this, m)) : (this._events = new s, this._eventsCount = 0), this
        }, u.prototype.off = u.prototype.removeListener, u.prototype.addListener = u.prototype.on, u.prefixed = r, u.EventEmitter = u, e.exports = u
    })(Tw)), Tw.exports
}
var zpe = Upe();
const Gpe = Nu(zpe);
var Tx = new Gpe,
    ZS = "recharts.syncEvent.tooltip",
    y5 = "recharts.syncEvent.brush",
    qpe = (e, t) => {
        if (t && Array.isArray(e)) {
            var r = Number.parseInt(t, 10);
            if (!cc(r)) return e[r]
        }
    },
    Kpe = {
        chartName: "",
        tooltipPayloadSearcher: () => {},
        eventEmitter: void 0,
        defaultTooltipEventType: "axis"
    },
    GU = Pi({
        name: "options",
        initialState: Kpe,
        reducers: {
            createEventEmitter: e => {
                e.eventEmitter == null && (e.eventEmitter = Symbol("rechartsEventEmitter"))
            }
        }
    }),
    Wpe = GU.reducer,
    {
        createEventEmitter: Jpe
    } = GU.actions;

function Vpe(e) {
    return e.tooltip.syncInteraction
}
var Ype = {
        chartData: void 0,
        computedData: void 0,
        dataStartIndex: 0,
        dataEndIndex: 0
    },
    qU = Pi({
        name: "chartData",
        initialState: Ype,
        reducers: {
            setChartData(e, t) {
                if (e.chartData = t.payload, t.payload == null) {
                    e.dataStartIndex = 0, e.dataEndIndex = 0;
                    return
                }
                t.payload.length > 0 && e.dataEndIndex !== t.payload.length - 1 && (e.dataEndIndex = t.payload.length - 1)
            },
            setComputedData(e, t) {
                e.computedData = t.payload
            },
            setDataStartEndIndexes(e, t) {
                var {
                    startIndex: r,
                    endIndex: s
                } = t.payload;
                r != null && (e.dataStartIndex = r), s != null && (e.dataEndIndex = s)
            }
        }
    }),
    {
        setChartData: b5,
        setDataStartEndIndexes: Xpe,
        setComputedData: Wbe
    } = qU.actions,
    Qpe = qU.reducer,
    Zpe = ["x", "y"];

function C5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function qh(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? C5(Object(r), !0).forEach(function(s) {
            exe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : C5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function exe(e, t, r) {
    return (t = txe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function txe(e) {
    var t = rxe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function rxe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function nxe(e, t) {
    if (e == null) return {};
    var r, s, i = sxe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function sxe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

