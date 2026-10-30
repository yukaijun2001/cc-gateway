function wc(e) {
    var {
        zIndex: t,
        children: r
    } = e, s = qle(), i = s && t !== void 0 && t !== 0, a = Ba(), o = p.useRef(void 0), u = p.useRef(new Set), d = Ts(), h = $t(x => bpe(x, t, a));
    if (p.useLayoutEffect(() => {
            if (!i) {
                var x = u.current;
                x.forEach(B => {
                    d(Aw({
                        zIndex: B
                    }))
                }), x.clear(), o.current = void 0;
                return
            }
            if (u.current.has(t) || (d(Ope({
                    zIndex: t
                })), u.current.add(t)), h) {
                o.current = h;
                var g = u.current;
                g.forEach(B => {
                    B !== t && (d(Aw({
                        zIndex: B
                    })), g.delete(B))
                })
            }
        }, [d, t, i, h]), p.useLayoutEffect(() => {
            var x = u.current;
            return () => {
                x.forEach(g => {
                    d(Aw({
                        zIndex: g
                    }))
                }), x.clear()
            }
        }, [d]), !i) return r;
    var m = h ?? o.current;
    return m ? uy.createPortal(r, m) : null
}

function QS() {
    return QS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, QS.apply(null, arguments)
}

function B5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function mB(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? B5(Object(r), !0).forEach(function(s) {
            Mpe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : B5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Mpe(e, t, r) {
    return (t = Lpe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Lpe(e) {
    var t = Rpe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Rpe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Ipe(e) {
    var {
        cursor: t,
        cursorComp: r,
        cursorProps: s
    } = e;
    return p.isValidElement(t) ? p.cloneElement(t, s) : p.createElement(r, s)
}

