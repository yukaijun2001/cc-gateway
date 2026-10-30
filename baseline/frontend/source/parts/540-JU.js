function JU(e) {
    if (e == null || e.includes(lf)) return lf;
    for (var t = e; t.includes("*") || t.includes("/");) {
        var r, [, s, i, a] = (r = O5.exec(t)) !== null && r !== void 0 ? r : [],
            o = _i.parse(s ?? ""),
            u = _i.parse(a ?? ""),
            d = i === "*" ? o.multiply(u) : o.divide(u);
        if (d.isNaN()) return lf;
        t = t.replace(O5, d.toString())
    }
    for (; t.includes("+") || /.-\d+(?:\.\d+)?/.test(t);) {
        var h, [, m, x, g] = (h = A5.exec(t)) !== null && h !== void 0 ? h : [],
            B = _i.parse(m ?? ""),
            _ = _i.parse(g ?? ""),
            b = x === "+" ? B.add(_) : B.subtract(_);
        if (b.isNaN()) return lf;
        t = t.replace(A5, b.toString())
    }
    return t
}
var T5 = /\(([^()]*)\)/;

function Lxe(e) {
    for (var t = e, r;
        (r = T5.exec(t)) != null;) {
        var [, s] = r;
        t = t.replace(T5, JU(s))
    }
    return t
}

function Rxe(e) {
    var t = e.replace(/\s+/g, "");
    return t = Lxe(t), t = JU(t), t
}

function Ixe(e) {
    try {
        return Rxe(e)
    } catch {
        return lf
    }
}

function Pw(e) {
    var t = Ixe(e.slice(5, -1));
    return t === lf ? "" : t
}
var Fxe = ["x", "y", "lineHeight", "capHeight", "fill", "scaleToFit", "textAnchor", "verticalAnchor"],
    $xe = ["dx", "dy", "angle", "className", "breakAll"];

function ek() {
    return ek = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, ek.apply(null, arguments)
}

function P5(e, t) {
    if (e == null) return {};
    var r, s, i = Hxe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function Hxe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var VU = /[ \f\n\r\t\v\u2028\u2029]+/,
    YU = e => {
        var {
            children: t,
            breakAll: r,
            style: s
        } = e;
        try {
            var i = [];
            ii(t) || (r ? i = t.toString().split("") : i = t.toString().split(VU));
            var a = i.map(u => ({
                    word: u,
                    width: ax(u, s).width
                })),
                o = r ? 0 : ax(" ", s).width;
            return {
                wordsWithComputedWidth: a,
                spaceWidth: o
            }
        } catch {
            return null
        }
    };

function XU(e) {
    return e === "start" || e === "middle" || e === "end" || e === "inherit"
}

function Uxe(e) {
    return ii(e) || typeof e == "string" || typeof e == "number" || typeof e == "boolean"
}
var QU = (e, t, r, s) => e.reduce((i, a) => {
        var {
            word: o,
            width: u
        } = a, d = i[i.length - 1];
        if (d && u != null && (t == null || s || d.width + u + r < Number(t))) d.words.push(o), d.width += u + r;
        else {
            var h = {
                words: [o],
                width: u
            };
            i.push(h)
        }
        return i
    }, []),
    ZU = e => e.reduce((t, r) => t.width > r.width ? t : r),
    zxe = "…",
    M5 = (e, t, r, s, i, a, o, u) => {
        var d = e.slice(0, t),
            h = YU({
                breakAll: r,
                style: s,
                children: d + zxe
            });
        if (!h) return [!1, []];
        var m = QU(h.wordsWithComputedWidth, a, o, u),
            x = m.length > i || ZU(m).width > Number(a);
        return [x, m]
    },
    Gxe = (e, t, r, s, i) => {
        var {
            maxLines: a,
            children: o,
            style: u,
            breakAll: d
        } = e, h = Mt(a), m = String(o), x = QU(t, s, r, i);
        if (!h || i) return x;
        var g = x.length > a || ZU(x).width > Number(s);
        if (!g) return x;
        for (var B = 0, _ = m.length - 1, b = 0, y; B <= _ && b <= m.length - 1;) {
            var j = Math.floor((B + _) / 2),
                k = j - 1,
                [D, O] = M5(m, k, d, u, a, s, r, i),
                [N] = M5(m, j, d, u, a, s, r, i);
            if (!D && !N && (B = j + 1), D && N && (_ = j - 1), !D && N) {
                y = O;
                break
            }
            b++
        }
        return y || x
    },
    L5 = e => {
        var t = ii(e) ? [] : e.toString().split(VU);
        return [{
            words: t,
            width: void 0
        }]
    },
    qxe = e => {
        var {
            width: t,
            scaleToFit: r,
            children: s,
            style: i,
            breakAll: a,
            maxLines: o
        } = e;
        if ((t || r) && !eg.isSsr) {
            var u, d, h = YU({
                breakAll: a,
                children: s,
                style: i
            });
            if (h) {
                var {
                    wordsWithComputedWidth: m,
                    spaceWidth: x
                } = h;
                u = m, d = x
            } else return L5(s);
            return Gxe({
                breakAll: a,
                children: s,
                maxLines: o,
                style: i
            }, u, d, t, !!r)
        }
        return L5(s)
    },
    ez = "#808080",
    Kxe = {
        angle: 0,
        breakAll: !1,
        capHeight: "0.71em",
        fill: ez,
        lineHeight: "1em",
        scaleToFit: !1,
        textAnchor: "start",
        verticalAnchor: "end",
        x: 0,
        y: 0
    },
    CE = p.forwardRef((e, t) => {
        var r = va(e, Kxe),
            {
                x: s,
                y: i,
                lineHeight: a,
                capHeight: o,
                fill: u,
                scaleToFit: d,
                textAnchor: h,
                verticalAnchor: m
            } = r,
            x = P5(r, Fxe),
            g = p.useMemo(() => qxe({
                breakAll: x.breakAll,
                children: x.children,
                maxLines: x.maxLines,
                scaleToFit: d,
                style: x.style,
                width: x.width
            }), [x.breakAll, x.children, x.maxLines, d, x.style, x.width]),
            {
                dx: B,
                dy: _,
                angle: b,
                className: y,
                breakAll: j
            } = x,
            k = P5(x, $xe);
        if (!_o(s) || !_o(i) || g.length === 0) return null;
        var D = Number(s) + (Mt(B) ? B : 0),
            O = Number(i) + (Mt(_) ? _ : 0);
        if (!Jr(D) || !Jr(O)) return null;
        var N;
        switch (m) {
            case "start":
                N = Pw("calc(".concat(o, ")"));
                break;
            case "middle":
                N = Pw("calc(".concat((g.length - 1) / 2, " * -").concat(a, " + (").concat(o, " / 2))"));
                break;
            default:
                N = Pw("calc(".concat(g.length - 1, " * -").concat(a, ")"));
                break
        }
        var S = [],
            E = g[0];
        if (d && E != null) {
            var M = E.width,
                {
                    width: A
                } = x;
            S.push("scale(".concat(Mt(A) && Mt(M) ? A / M : 1, ")"))
        }
        return b && S.push("rotate(".concat(b, ", ").concat(D, ", ").concat(O, ")")), S.length && (k.transform = S.join(" ")), p.createElement("text", ek({}, Ji(k), {
            ref: t,
            x: D,
            y: O,
            className: bn("recharts-text", y),
            textAnchor: h,
            fill: u.includes("url") ? ez : u
        }), g.map((z, G) => {
            var R = z.words.join(j ? "" : " ");
            return p.createElement("tspan", {
                x: D,
                dy: G === 0 ? N : a,
                key: "".concat(R, "-").concat(G)
            }, R)
        }))
    });
CE.displayName = "Text";

function R5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function to(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? R5(Object(r), !0).forEach(function(s) {
            Wxe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : R5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Wxe(e, t, r) {
    return (t = Jxe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Jxe(e) {
    var t = Vxe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Vxe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var Yxe = e => {
        var {
            viewBox: t,
            position: r,
            offset: s = 0,
            parentViewBox: i
        } = e, {
            x: a,
            y: o,
            height: u,
            upperWidth: d,
            lowerWidth: h
        } = _N(t), m = a, x = a + (d - h) / 2, g = (m + x) / 2, B = (d + h) / 2, _ = m + d / 2, b = u >= 0 ? 1 : -1, y = b * s, j = b > 0 ? "end" : "start", k = b > 0 ? "start" : "end", D = d >= 0 ? 1 : -1, O = D * s, N = D > 0 ? "end" : "start", S = D > 0 ? "start" : "end", E = i;
        if (r === "top") {
            var M = {
                x: m + d / 2,
                y: o - y,
                horizontalAnchor: "middle",
                verticalAnchor: j
            };
            return E && (M.height = Math.max(o - E.y, 0), M.width = d), M
        }
        if (r === "bottom") {
            var A = {
                x: x + h / 2,
                y: o + u + y,
                horizontalAnchor: "middle",
                verticalAnchor: k
            };
            return E && (A.height = Math.max(E.y + E.height - (o + u), 0), A.width = h), A
        }
        if (r === "left") {
            var z = {
                x: g - O,
                y: o + u / 2,
                horizontalAnchor: N,
                verticalAnchor: "middle"
            };
            return E && (z.width = Math.max(z.x - E.x, 0), z.height = u), z
        }
        if (r === "right") {
            var G = {
                x: g + B + O,
                y: o + u / 2,
                horizontalAnchor: S,
                verticalAnchor: "middle"
            };
            return E && (G.width = Math.max(E.x + E.width - G.x, 0), G.height = u), G
        }
        var R = E ? {
            width: B,
            height: u
        } : {};
        return r === "insideLeft" ? to({
            x: g + O,
            y: o + u / 2,
            horizontalAnchor: S,
            verticalAnchor: "middle"
        }, R) : r === "insideRight" ? to({
            x: g + B - O,
            y: o + u / 2,
            horizontalAnchor: N,
            verticalAnchor: "middle"
        }, R) : r === "insideTop" ? to({
            x: m + d / 2,
            y: o + y,
            horizontalAnchor: "middle",
            verticalAnchor: k
        }, R) : r === "insideBottom" ? to({
            x: x + h / 2,
            y: o + u - y,
            horizontalAnchor: "middle",
            verticalAnchor: j
        }, R) : r === "insideTopLeft" ? to({
            x: m + O,
            y: o + y,
            horizontalAnchor: S,
            verticalAnchor: k
        }, R) : r === "insideTopRight" ? to({
            x: m + d - O,
            y: o + y,
            horizontalAnchor: N,
            verticalAnchor: k
        }, R) : r === "insideBottomLeft" ? to({
            x: x + O,
            y: o + u - y,
            horizontalAnchor: S,
            verticalAnchor: j
        }, R) : r === "insideBottomRight" ? to({
            x: x + h - O,
            y: o + u - y,
            horizontalAnchor: N,
            verticalAnchor: j
        }, R) : r && typeof r == "object" && (Mt(r.x) || Pd(r.x)) && (Mt(r.y) || Pd(r.y)) ? to({
            x: a + ku(r.x, B),
            y: o + ku(r.y, u),
            horizontalAnchor: "end",
            verticalAnchor: "end"
        }, R) : to({
            x: _,
            y: o + u / 2,
            horizontalAnchor: "middle",
            verticalAnchor: "middle"
        }, R)
    },
    Xxe = ["labelRef"],
    Qxe = ["content"];

function I5(e, t) {
    if (e == null) return {};
    var r, s, i = Zxe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function Zxe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function F5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function qp(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? F5(Object(r), !0).forEach(function(s) {
            ege(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : F5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function ege(e, t, r) {
    return (t = tge(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function tge(e) {
    var t = rge(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function rge(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function ec() {
    return ec = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, ec.apply(null, arguments)
}
var tz = p.createContext(null),
    nge = e => {
        var {
            x: t,
            y: r,
            upperWidth: s,
            lowerWidth: i,
            width: a,
            height: o,
            children: u
        } = e, d = p.useMemo(() => ({
            x: t,
            y: r,
            upperWidth: s,
            lowerWidth: i,
            width: a,
            height: o
        }), [t, r, s, i, a, o]);
        return p.createElement(tz.Provider, {
            value: d
        }, u)
    },
    rz = () => {
        var e = p.useContext(tz),
            t = Hy();
        return e || (t ? _N(t) : void 0)
    },
    sge = p.createContext(null),
    ige = () => {
        var e = p.useContext(sge),
            t = $t(V8);
        return e || t
    },
    age = e => {
        var {
            value: t,
            formatter: r
        } = e, s = ii(e.children) ? t : e.children;
        return typeof r == "function" ? r(s) : s
    },
    wE = e => e != null && typeof e == "function",
    lge = (e, t) => {
        var r = xl(t - e),
            s = Math.min(Math.abs(t - e), 360);
        return r * s
    },
    oge = (e, t, r, s, i) => {
        var {
            offset: a,
            className: o
        } = e, {
            cx: u,
            cy: d,
            innerRadius: h,
            outerRadius: m,
            startAngle: x,
            endAngle: g,
            clockWise: B
        } = i, _ = (h + m) / 2, b = lge(x, g), y = b >= 0 ? 1 : -1, j, k;
        switch (t) {
            case "insideStart":
                j = x + y * a, k = B;
                break;
            case "insideEnd":
                j = g - y * a, k = !B;
                break;
            case "end":
                j = g + y * a, k = B;
                break;
            default:
                throw new Error("Unsupported position ".concat(t))
        }
        k = b <= 0 ? k : !k;
        var D = wi(u, d, _, j),
            O = wi(u, d, _, j + (k ? 1 : -1) * 359),
            N = "M".concat(D.x, ",").concat(D.y, `
    A`).concat(_, ",").concat(_, ",0,1,").concat(k ? 0 : 1, `,
    `).concat(O.x, ",").concat(O.y),
            S = ii(e.id) ? Bx("recharts-radial-line-") : e.id;
        return p.createElement("text", ec({}, s, {
            dominantBaseline: "central",
            className: bn("recharts-radial-bar-label", o)
        }), p.createElement("defs", null, p.createElement("path", {
            id: S,
            d: N
        })), p.createElement("textPath", {
            xlinkHref: "#".concat(S)
        }, r))
    },
    cge = (e, t, r) => {
        var {
            cx: s,
            cy: i,
            innerRadius: a,
            outerRadius: o,
            startAngle: u,
            endAngle: d
        } = e, h = (u + d) / 2;
        if (r === "outside") {
            var {
                x: m,
                y: x
            } = wi(s, i, o + t, h);
            return {
                x: m,
                y: x,
                textAnchor: m >= s ? "start" : "end",
                verticalAnchor: "middle"
            }
        }
        if (r === "center") return {
            x: s,
            y: i,
            textAnchor: "middle",
            verticalAnchor: "middle"
        };
        if (r === "centerTop") return {
            x: s,
            y: i,
            textAnchor: "middle",
            verticalAnchor: "start"
        };
        if (r === "centerBottom") return {
            x: s,
            y: i,
            textAnchor: "middle",
            verticalAnchor: "end"
        };
        var g = (a + o) / 2,
            {
                x: B,
                y: _
            } = wi(s, i, g, h);
        return {
            x: B,
            y: _,
            textAnchor: "middle",
            verticalAnchor: "middle"
        }
    },
    RB = e => e != null && "cx" in e && Mt(e.cx),
    uge = {
        angle: 0,
        offset: 5,
        zIndex: Ki.label,
        position: "middle",
        textBreakAll: !1
    };

