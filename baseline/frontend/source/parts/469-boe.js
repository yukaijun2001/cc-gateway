function boe(e) {
    const {
        children: t,
        context: r,
        serverState: s,
        store: i
    } = e, a = p.useMemo(() => {
        const d = hoe(i);
        return {
            store: i,
            subscription: d,
            getServerState: s ? () => s : void 0
        }
    }, [i, s]), o = p.useMemo(() => i.getState(), [i]);
    voe(() => {
        const {
            subscription: d
        } = a;
        return d.onStateChange = d.notifyNestedSubs, d.trySubscribe(), o !== i.getState() && d.notifyNestedSubs(), () => {
            d.tryUnsubscribe(), d.onStateChange = void 0
        }
    }, [a, o]);
    const u = r || yoe;
    return p.createElement(u.Provider, {
        value: a
    }, t)
}
var Coe = boe,
    woe = new Set(["axisLine", "tickLine", "activeBar", "activeDot", "activeLabel", "activeShape", "allowEscapeViewBox", "background", "cursor", "dot", "label", "line", "margin", "padding", "position", "shape", "style", "tick", "wrapperStyle", "radius", "throttledEvents"]);

function joe(e, t) {
    return e == null && t == null ? !0 : typeof e == "number" && typeof t == "number" ? e === t || e !== e && t !== t : e === t
}

function qy(e, t) {
    var r = new Set([...Object.keys(e), ...Object.keys(t)]);
    for (var s of r)
        if (woe.has(s)) {
            if (e[s] == null && t[s] == null) continue;
            if (!Boe(e[s], t[s])) return !1
        } else if (!joe(e[s], t[s])) return !1;
    return !0
}

function FS() {
    return FS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, FS.apply(null, arguments)
}

function SL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Bp(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? SL(Object(r), !0).forEach(function(s) {
            Soe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : SL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Soe(e, t, r) {
    return (t = koe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function koe(e) {
    var t = Noe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Noe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Eoe(e) {
    return Array.isArray(e) && _o(e[0]) && _o(e[1]) ? e.join(" ~ ") : e
}
var Hh = {
    separator: " : ",
    contentStyle: {
        margin: 0,
        padding: 10,
        backgroundColor: "#fff",
        border: "1px solid #ccc",
        whiteSpace: "nowrap"
    },
    itemStyle: {
        display: "block",
        paddingTop: 4,
        paddingBottom: 4,
        color: "#000"
    },
    labelStyle: {},
    accessibilityLayer: !1
};

function Doe(e, t) {
    return t == null ? e : ky(e, t)
}
var Ooe = e => {
        var {
            separator: t = Hh.separator,
            contentStyle: r,
            itemStyle: s,
            labelStyle: i = Hh.labelStyle,
            payload: a,
            formatter: o,
            itemSorter: u,
            wrapperClassName: d,
            labelClassName: h,
            label: m,
            labelFormatter: x,
            accessibilityLayer: g = Hh.accessibilityLayer
        } = e, B = () => {
            if (a && a.length) {
                var N = {
                        padding: 0,
                        margin: 0
                    },
                    S = Doe(a, u),
                    E = S.map((M, A) => {
                        if (!M || M.type === "none") return null;
                        var z = M.formatter || o || Eoe,
                            {
                                value: G,
                                name: R
                            } = M,
                            K = G,
                            P = R;
                        if (z) {
                            var I = z(G, R, M, A, a);
                            if (Array.isArray(I))[K, P] = I;
                            else if (I != null) K = I;
                            else return null
                        }
                        var $ = Bp(Bp({}, Hh.itemStyle), {}, {
                            color: M.color || Hh.itemStyle.color
                        }, s);
                        return p.createElement("li", {
                            className: "recharts-tooltip-item",
                            key: "tooltip-item-".concat(A),
                            style: $
                        }, _o(P) ? p.createElement("span", {
                            className: "recharts-tooltip-item-name"
                        }, P) : null, _o(P) ? p.createElement("span", {
                            className: "recharts-tooltip-item-separator"
                        }, t) : null, p.createElement("span", {
                            className: "recharts-tooltip-item-value"
                        }, K), p.createElement("span", {
                            className: "recharts-tooltip-item-unit"
                        }, M.unit || ""))
                    });
                return p.createElement("ul", {
                    className: "recharts-tooltip-item-list",
                    style: N
                }, E)
            }
            return null
        }, _ = Bp(Bp({}, Hh.contentStyle), r), b = Bp({
            margin: 0
        }, i), y = !ii(m), j = y ? m : "", k = bn("recharts-default-tooltip", d), D = bn("recharts-tooltip-label", h);
        y && x && a !== void 0 && a !== null && (j = x(m, a));
        var O = g ? {
            role: "status",
            "aria-live": "assertive"
        } : {};
        return p.createElement("div", FS({
            className: k,
            style: _
        }, O), p.createElement("p", {
            className: D,
            style: b
        }, p.isValidElement(j) ? j : "".concat(j)), B())
    },
    _p = "recharts-tooltip-wrapper",
    Aoe = {
        visibility: "hidden"
    };

