function a8(e) {
    var {
        children: t,
        width: r,
        height: s
    } = e, i = p.useMemo(() => ({
        width: r,
        height: s
    }), [r, s]);
    return Hle(i) ? p.createElement(i8.Provider, {
        value: i
    }, t) : null
}
var BN = () => p.useContext(i8),
    Ule = p.forwardRef((e, t) => {
        var {
            aspect: r,
            initialDimension: s = oo.initialDimension,
            width: i,
            height: a,
            minWidth: o = oo.minWidth,
            minHeight: u,
            maxHeight: d,
            children: h,
            debounce: m = oo.debounce,
            id: x,
            className: g,
            onResize: B,
            style: _ = {}
        } = e, b = p.useRef(null), y = p.useRef();
        y.current = B, p.useImperativeHandle(t, () => b.current);
        var [j, k] = p.useState({
            containerWidth: s.width,
            containerHeight: s.height
        }), D = p.useCallback((M, A) => {
            k(z => {
                var G = Math.round(M),
                    R = Math.round(A);
                return z.containerWidth === G && z.containerHeight === R ? z : {
                    containerWidth: G,
                    containerHeight: R
                }
            })
        }, []);
        p.useEffect(() => {
            if (b.current == null || typeof ResizeObserver > "u") return Rf;
            var M = R => {
                var K, P = R[0];
                if (P != null) {
                    var {
                        width: I,
                        height: $
                    } = P.contentRect;
                    D(I, $), (K = y.current) === null || K === void 0 || K.call(y, I, $)
                }
            };
            m > 0 && (M = Ole(M, m, {
                trailing: !0,
                leading: !1
            }));
            var A = new ResizeObserver(M),
                {
                    width: z,
                    height: G
                } = b.current.getBoundingClientRect();
            return D(z, G), A.observe(b.current), () => {
                A.disconnect()
            }
        }, [D, m]);
        var {
            containerWidth: O,
            containerHeight: N
        } = j;
        j_(!r || r > 0, "The aspect(%s) must be greater than zero.", r);
        var {
            calculatedWidth: S,
            calculatedHeight: E
        } = s8(O, N, {
            width: i,
            height: a,
            aspect: r,
            maxHeight: d
        });
        return j_(S != null && S > 0 || E != null && E > 0, `The width(%s) and height(%s) of chart should be greater than 0,
       please check the style of container, or the props width(%s) and height(%s),
       or add a minWidth(%s) or minHeight(%s) or use aspect(%s) to control the
       height and width.`, S, E, i, a, o, u, r), p.createElement("div", {
            id: x ? "".concat(x) : void 0,
            className: bn("recharts-responsive-container", g),
            style: pL(pL({}, _), {}, {
                width: i,
                height: a,
                minWidth: o,
                minHeight: u,
                maxHeight: d
            }),
            ref: b
        }, p.createElement("div", {
            style: Lle({
                width: i,
                height: a
            })
        }, p.createElement(a8, {
            width: S,
            height: E
        }, h)))
    }),
    zle = p.forwardRef((e, t) => {
        var r = BN();
        if (yo(r.width) && yo(r.height)) return e.children;
        var {
            width: s,
            height: i
        } = Rle({
            width: e.width,
            height: e.height,
            aspect: e.aspect
        }), {
            calculatedWidth: a,
            calculatedHeight: o
        } = s8(void 0, void 0, {
            width: s,
            height: i,
            aspect: e.aspect,
            maxHeight: e.maxHeight
        });
        return Mt(a) && Mt(o) ? p.createElement(a8, {
            width: a,
            height: o
        }, e.children) : p.createElement(Ule, AS({}, e, {
            width: s,
            height: i,
            ref: t
        }))
    });

function _N(e) {
    if (e) return {
        x: e.x,
        y: e.y,
        upperWidth: "upperWidth" in e ? e.upperWidth : e.width,
        lowerWidth: "lowerWidth" in e ? e.lowerWidth : e.width,
        width: e.width,
        height: e.height
    }
}
var Hy = () => {
        var e, t = Ba(),
            r = $t(wle),
            s = $t($y),
            i = (e = $t(Fy)) === null || e === void 0 ? void 0 : e.padding;
        return !t || !s || !i ? r : {
            width: s.width - i.left - i.right,
            height: s.height - i.top - i.bottom,
            x: i.left,
            y: i.top
        }
    },
    Gle = {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        width: 0,
        height: 0,
        brushBottom: 0
    },
    l8 = () => {
        var e;
        return (e = $t(ji)) !== null && e !== void 0 ? e : Gle
    },
    o8 = () => $t(vc),
    c8 = () => $t(Bc),
    Yn = e => e.layout.layoutType,
    If = () => $t(Yn),
    u8 = () => {
        var e = If();
        if (e === "horizontal" || e === "vertical") return e
    },
    d8 = e => {
        var t = e.layout.layoutType;
        if (t === "centric" || t === "radial") return t
    },
    qle = () => {
        var e = If();
        return e !== void 0
    },
    Qx = e => {
        var t = Ts(),
            r = Ba(),
            {
                width: s,
                height: i
            } = e,
            a = BN(),
            o = s,
            u = i;
        return a && (o = a.width > 0 ? a.width : s, u = a.height > 0 ? a.height : i), p.useEffect(() => {
            !r && yo(o) && yo(u) && t(Xae({
                width: o,
                height: u
            }))
        }, [t, r, o, u]), null
    },
    h8 = Symbol.for("immer-nothing"),
    xL = Symbol.for("immer-draftable"),
    Ha = Symbol.for("immer-state");

function Il(e, ...t) {
    throw new Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`)
}
var Cx = Object.getPrototypeOf;

function Cf(e) {
    return !!e && !!e[Ha]
}

function Ld(e) {
    var t;
    return e ? f8(e) || Array.isArray(e) || !!e[xL] || !!((t = e.constructor) != null && t[xL]) || Zx(e) || zy(e) : !1
}
var Kle = Object.prototype.constructor.toString(),
    gL = new WeakMap;

function f8(e) {
    if (!e || typeof e != "object") return !1;
    const t = Object.getPrototypeOf(e);
    if (t === null || t === Object.prototype) return !0;
    const r = Object.hasOwnProperty.call(t, "constructor") && t.constructor;
    if (r === Object) return !0;
    if (typeof r != "function") return !1;
    let s = gL.get(r);
    return s === void 0 && (s = Function.toString.call(r), gL.set(r, s)), s === Kle
}

function S_(e, t, r = !0) {
    Uy(e) === 0 ? (r ? Reflect.ownKeys(e) : Object.keys(e)).forEach(i => {
        t(i, e[i], e)
    }) : e.forEach((s, i) => t(i, s, e))
}

function Uy(e) {
    const t = e[Ha];
    return t ? t.type_ : Array.isArray(e) ? 1 : Zx(e) ? 2 : zy(e) ? 3 : 0
}

function TS(e, t) {
    return Uy(e) === 2 ? e.has(t) : Object.prototype.hasOwnProperty.call(e, t)
}

function m8(e, t, r) {
    const s = Uy(e);
    s === 2 ? e.set(t, r) : s === 3 ? e.add(r) : e[t] = r
}

function Wle(e, t) {
    return e === t ? e !== 0 || 1 / e === 1 / t : e !== e && t !== t
}

function Zx(e) {
    return e instanceof Map
}

function zy(e) {
    return e instanceof Set
}

function ld(e) {
    return e.copy_ || e.base_
}

