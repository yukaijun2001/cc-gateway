function hve(e) {
    var {
        points: t,
        dot: r,
        className: s,
        dotClassName: i,
        dataKey: a,
        baseProps: o,
        needClip: u,
        clipPathId: d,
        zIndex: h = Ki.scatter
    } = e;
    if (!dve(t, r)) return null;
    var m = lz(r),
        x = Yne(r),
        g = t.map((_, b) => {
            var y, j, k = Iw(Iw(Iw({
                r: 3
            }, o), x), {}, {
                index: b,
                cx: (y = _.x) !== null && y !== void 0 ? y : void 0,
                cy: (j = _.y) !== null && j !== void 0 ? j : void 0,
                dataKey: a,
                value: _.value,
                payload: _.payload,
                points: t
            });
            return p.createElement(uve, {
                key: "dot-".concat(b),
                option: r,
                dotProps: k,
                className: i
            })
        }),
        B = {};
    return u && d != null && (B.clipPath = "url(#clipPath-".concat(m ? "" : "dots-").concat(d, ")")), p.createElement(wc, {
        zIndex: h
    }, p.createElement(oc, Z_({
        className: s
    }, B), g))
}

function eI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function tI(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? eI(Object(r), !0).forEach(function(s) {
            fve(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : eI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function fve(e, t, r) {
    return (t = mve(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function mve(e) {
    var t = pve(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function pve(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var xve = {
        xAxis: {},
        yAxis: {},
        zAxis: {}
    },
    cz = Pi({
        name: "cartesianAxis",
        initialState: xve,
        reducers: {
            addXAxis: {
                reducer(e, t) {
                    e.xAxis[t.payload.id] = t.payload
                },
                prepare: Ln()
            },
            replaceXAxis: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload;
                    e.xAxis[r.id] !== void 0 && (r.id !== s.id && delete e.xAxis[r.id], e.xAxis[s.id] = s)
                },
                prepare: Ln()
            },
            removeXAxis: {
                reducer(e, t) {
                    delete e.xAxis[t.payload.id]
                },
                prepare: Ln()
            },
            addYAxis: {
                reducer(e, t) {
                    e.yAxis[t.payload.id] = t.payload
                },
                prepare: Ln()
            },
            replaceYAxis: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload;
                    e.yAxis[r.id] !== void 0 && (r.id !== s.id && delete e.yAxis[r.id], e.yAxis[s.id] = s)
                },
                prepare: Ln()
            },
            removeYAxis: {
                reducer(e, t) {
                    delete e.yAxis[t.payload.id]
                },
                prepare: Ln()
            },
            addZAxis: {
                reducer(e, t) {
                    e.zAxis[t.payload.id] = t.payload
                },
                prepare: Ln()
            },
            replaceZAxis: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload;
                    e.zAxis[r.id] !== void 0 && (r.id !== s.id && delete e.zAxis[r.id], e.zAxis[s.id] = s)
                },
                prepare: Ln()
            },
            removeZAxis: {
                reducer(e, t) {
                    delete e.zAxis[t.payload.id]
                },
                prepare: Ln()
            },
            updateYAxisWidth(e, t) {
                var {
                    id: r,
                    width: s
                } = t.payload, i = e.yAxis[r];
                if (i) {
                    var a, o = i.widthHistory || [];
                    if (o.length === 3 && o[0] === o[2] && s === o[1] && s !== i.width && Math.abs(s - ((a = o[0]) !== null && a !== void 0 ? a : 0)) <= 1) return;
                    var u = [...o, s].slice(-3);
                    e.yAxis[r] = tI(tI({}, i), {}, {
                        width: s,
                        widthHistory: u
                    })
                }
            }
        }
    }),
    {
        addXAxis: gve,
        replaceXAxis: vve,
        removeXAxis: Bve,
        addYAxis: _ve,
        replaceYAxis: yve,
        removeYAxis: bve,
        addZAxis: tCe,
        replaceZAxis: rCe,
        removeZAxis: nCe,
        updateYAxisWidth: Cve
    } = cz.actions,
    wve = cz.reducer,
    jve = Ee([ji], e => ({
        top: e.top,
        bottom: e.bottom,
        left: e.left,
        right: e.right
    })),
    Sve = Ee([jve, vc, Bc], (e, t, r) => {
        if (!(!e || t == null || r == null)) return {
            x: e.left,
            y: e.top,
            width: Math.max(0, t - e.left - e.right),
            height: Math.max(0, r - e.top - e.bottom)
        }
    }),
    jE = () => $t(Sve),
    kve = () => $t(tpe);

function rI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Fw(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? rI(Object(r), !0).forEach(function(s) {
            Nve(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : rI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Nve(e, t, r) {
    return (t = Eve(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Eve(e) {
    var t = Dve(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Dve(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var Ove = e => {
    var {
        point: t,
        childIndex: r,
        mainColor: s,
        activeDot: i,
        dataKey: a,
        clipPath: o
    } = e;
    if (i === !1 || t.x == null || t.y == null) return null;
    var u = {
            index: r,
            dataKey: a,
            cx: t.x,
            cy: t.y,
            r: 4,
            fill: s ?? "none",
            strokeWidth: 2,
            stroke: "#fff",
            payload: t.payload,
            value: t.value
        },
        d = Fw(Fw(Fw({}, u), by(i)), uN(i)),
        h;
    return p.isValidElement(i) ? h = p.cloneElement(i, d) : typeof i == "function" ? h = i(d) : h = p.createElement(iz, d), p.createElement(oc, {
        className: "recharts-active-dot",
        clipPath: o
    }, h)
};

