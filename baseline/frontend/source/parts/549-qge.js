function qge(e) {
    var {
        legendPayload: t
    } = e, r = Ts(), s = Ba(), i = p.useRef(null);
    return p.useLayoutEffect(() => {
        s || (i.current === null ? r(soe(t)) : i.current !== t && r(ioe({
            prev: i.current,
            next: t
        })), i.current = t)
    }, [r, s, t]), p.useLayoutEffect(() => () => {
        i.current && (r(aoe(i.current)), i.current = null)
    }, [r]), null
}
var Rw, Kge = () => {
        var [e] = p.useState(() => Bx("uid-"));
        return e
    },
    Wge = (Rw = p7.useId) !== null && Rw !== void 0 ? Rw : Kge;

function Jge(e, t) {
    var r = Wge();
    return t || (e ? "".concat(e, "-").concat(r) : r)
}
var Vge = p.createContext(void 0),
    Yge = e => {
        var {
            id: t,
            type: r,
            children: s
        } = e, i = Jge("recharts-".concat(r), t);
        return p.createElement(Vge.Provider, {
            value: i
        }, s(i))
    },
    Xge = {
        cartesianItems: [],
        polarItems: []
    },
    oz = Pi({
        name: "graphicalItems",
        initialState: Xge,
        reducers: {
            addCartesianGraphicalItem: {
                reducer(e, t) {
                    e.cartesianItems.push(t.payload)
                },
                prepare: Ln()
            },
            replaceCartesianGraphicalItem: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload, i = gl(e).cartesianItems.indexOf(r);
                    i > -1 && (e.cartesianItems[i] = s)
                },
                prepare: Ln()
            },
            removeCartesianGraphicalItem: {
                reducer(e, t) {
                    var r = gl(e).cartesianItems.indexOf(t.payload);
                    r > -1 && e.cartesianItems.splice(r, 1)
                },
                prepare: Ln()
            },
            addPolarGraphicalItem: {
                reducer(e, t) {
                    e.polarItems.push(t.payload)
                },
                prepare: Ln()
            },
            removePolarGraphicalItem: {
                reducer(e, t) {
                    var r = gl(e).polarItems.indexOf(t.payload);
                    r > -1 && e.polarItems.splice(r, 1)
                },
                prepare: Ln()
            },
            replacePolarGraphicalItem: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload, i = gl(e).polarItems.indexOf(r);
                    i > -1 && (e.polarItems[i] = s)
                },
                prepare: Ln()
            }
        }
    }),
    {
        addCartesianGraphicalItem: Qge,
        replaceCartesianGraphicalItem: Zge,
        removeCartesianGraphicalItem: eve,
        addPolarGraphicalItem: Qbe,
        removePolarGraphicalItem: Zbe,
        replacePolarGraphicalItem: eCe
    } = oz.actions,
    tve = oz.reducer,
    rve = e => {
        var t = Ts(),
            r = p.useRef(null);
        return p.useLayoutEffect(() => {
            r.current === null ? t(Qge(e)) : r.current !== e && t(Zge({
                prev: r.current,
                next: e
            })), r.current = e
        }, [t, e]), p.useLayoutEffect(() => () => {
            r.current && (t(eve(r.current)), r.current = null)
        }, [t]), null
    },
    nve = p.memo(rve),
    sve = ["points"];

function Z5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Iw(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? Z5(Object(r), !0).forEach(function(s) {
            ive(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : Z5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function ive(e, t, r) {
    return (t = ave(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function ave(e) {
    var t = lve(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function lve(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Z_() {
    return Z_ = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, Z_.apply(null, arguments)
}

function ove(e, t) {
    if (e == null) return {};
    var r, s, i = cve(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function cve(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

