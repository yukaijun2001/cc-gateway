function q$(e, t) {
    let r = b_;
    return new Promise((s, i) => {
        const a = () => i(new My(e.reason));
        if (e.aborted) {
            a();
            return
        }
        r = G$(e, a), t.finally(() => r()).then(s, i)
    }).finally(() => {
        r = b_
    })
}
var Uae = async (e, t) => {
    try {
        return await Promise.resolve(), {
            status: "ok",
            value: await e()
        }
    } catch (r) {
        return {
            status: r instanceof My ? "cancelled" : "rejected",
            error: r
        }
    } finally {
        t == null || t()
    }
}, C_ = e => t => z$(q$(e, t).then(r => (jd(e), r))), K$ = e => {
    const t = C_(e);
    return r => t(new Promise(s => setTimeout(s, r)))
}, {
    assign: ff
} = Object, tL = {}, Ly = "listenerMiddleware", zae = (e, t) => {
    const r = s => G$(e, () => s.abort(e.reason));
    return (s, i) => {
        vN(s);
        const a = new AbortController;
        r(a);
        const o = Uae(async () => {
            jd(e), jd(a.signal);
            const u = await s({
                pause: C_(a.signal),
                delay: K$(a.signal),
                signal: a.signal
            });
            return jd(a.signal), u
        }, () => a.abort($ae));
        return i != null && i.autoJoin && t.push(o.catch(b_)), {
            result: C_(e)(o),
            cancel() {
                a.abort(Fae)
            }
        }
    }
}, Gae = (e, t) => {
    const r = async (s, i) => {
        jd(t);
        let a = () => {};
        const u = [new Promise((d, h) => {
            let m = e({
                predicate: s,
                effect: (x, g) => {
                    g.unsubscribe(), d([x, g.getState(), g.getOriginalState()])
                }
            });
            a = () => {
                m(), h()
            }
        })];
        i != null && u.push(new Promise(d => setTimeout(d, i, null)));
        try {
            const d = await q$(t, Promise.race(u));
            return jd(t), d
        } finally {
            a()
        }
    };
    return (s, i) => z$(r(s, i))
}, W$ = e => {
    let {
        type: t,
        actionCreator: r,
        matcher: s,
        predicate: i,
        effect: a
    } = e;
    if (t) i = $a(t).match;
    else if (r) t = r.type, i = r.match;
    else if (s) i = s;
    else if (!i) throw new Error(Fa(21));
    return vN(a), {
        predicate: i,
        type: t,
        effect: a
    }
}, J$ = ff(e => {
    const {
        type: t,
        predicate: r,
        effect: s
    } = W$(e);
    return {
        id: Nae(),
        effect: s,
        type: t,
        predicate: r,
        pending: new Set,
        unsubscribe: () => {
            throw new Error(Fa(22))
        }
    }
}, {
    withTypes: () => J$
}), rL = (e, t) => {
    const {
        type: r,
        effect: s,
        predicate: i
    } = W$(t);
    return Array.from(e.values()).find(a => (typeof r == "string" ? a.type === r : a.predicate === i) && a.effect === s)
}, OS = e => {
    e.pending.forEach(t => {
        t.abort(DS)
    })
}, qae = (e, t) => () => {
    for (const r of t.keys()) OS(r);
    e.clear()
}, nL = (e, t, r) => {
    try {
        e(t, r)
    } catch (s) {
        setTimeout(() => {
            throw s
        }, 0)
    }
}, V$ = ff($a(`${Ly}/add`), {
    withTypes: () => V$
}), Kae = $a(`${Ly}/removeAll`), Y$ = ff($a(`${Ly}/remove`), {
    withTypes: () => Y$
}), Wae = (...e) => {
    console.error(`${Ly}/error`, ...e)
}, Yx = (e = {}) => {
    const t = new Map,
        r = new Map,
        s = B => {
            const _ = r.get(B) ?? 0;
            r.set(B, _ + 1)
        },
        i = B => {
            const _ = r.get(B) ?? 1;
            _ === 1 ? r.delete(B) : r.set(B, _ - 1)
        },
        {
            extra: a,
            onError: o = Wae
        } = e;
    vN(o);
    const u = B => (B.unsubscribe = () => t.delete(B.id), t.set(B.id, B), _ => {
            B.unsubscribe(), _ != null && _.cancelActive && OS(B)
        }),
        d = B => {
            const _ = rL(t, B) ?? J$(B);
            return u(_)
        };
    ff(d, {
        withTypes: () => d
    });
    const h = B => {
        const _ = rL(t, B);
        return _ && (_.unsubscribe(), B.cancelActive && OS(_)), !!_
    };
    ff(h, {
        withTypes: () => h
    });
    const m = async (B, _, b, y) => {
        const j = new AbortController,
            k = Gae(d, j.signal),
            D = [];
        try {
            B.pending.add(j), s(B), await Promise.resolve(B.effect(_, ff({}, b, {
                getOriginalState: y,
                condition: (O, N) => k(O, N).then(Boolean),
                take: k,
                delay: K$(j.signal),
                pause: C_(j.signal),
                extra: a,
                signal: j.signal,
                fork: zae(j.signal, D),
                unsubscribe: B.unsubscribe,
                subscribe: () => {
                    t.set(B.id, B)
                },
                cancelActiveListeners: () => {
                    B.pending.forEach((O, N, S) => {
                        O !== j && (O.abort(DS), S.delete(O))
                    })
                },
                cancel: () => {
                    j.abort(DS), B.pending.delete(j)
                },
                throwIfCancelled: () => {
                    jd(j.signal)
                }
            })))
        } catch (O) {
            O instanceof My || nL(o, O, {
                raisedBy: "effect"
            })
        } finally {
            await Promise.all(D), j.abort(Hae), i(B), B.pending.delete(j)
        }
    }, x = qae(t, r);
    return {
        middleware: B => _ => b => {
            if (!j$(b)) return _(b);
            if (V$.match(b)) return d(b.payload);
            if (Kae.match(b)) {
                x();
                return
            }
            if (Y$.match(b)) return h(b.payload);
            let y = B.getState();
            const j = () => {
                if (y === tL) throw new Error(Fa(23));
                return y
            };
            let k;
            try {
                if (k = _(b), t.size > 0) {
                    const D = B.getState(),
                        O = Array.from(t.values());
                    for (const N of O) {
                        let S = !1;
                        try {
                            S = N.predicate(b, D, y)
                        } catch (E) {
                            S = !1, nL(o, E, {
                                raisedBy: "predicate"
                            })
                        }
                        S && m(N, b, B, j)
                    }
                }
            } finally {
                y = tL
            }
            return k
        },
        startListening: d,
        stopListening: h,
        clearListeners: x
    }
};

function Fa(e) {
    return `Minified Redux Toolkit error #${e}; visit https://redux-toolkit.js.org/Errors?code=${e} for the full message or use the non-minified dev environment for full errors. `
}
var Jae = {
        layoutType: "horizontal",
        width: 0,
        height: 0,
        margin: {
            top: 5,
            right: 5,
            bottom: 5,
            left: 5
        },
        scale: 1
    },
    X$ = Pi({
        name: "chartLayout",
        initialState: Jae,
        reducers: {
            setLayout(e, t) {
                e.layoutType = t.payload
            },
            setChartSize(e, t) {
                e.width = t.payload.width, e.height = t.payload.height
            },
            setMargin(e, t) {
                var r, s, i, a;
                e.margin.top = (r = t.payload.top) !== null && r !== void 0 ? r : 0, e.margin.right = (s = t.payload.right) !== null && s !== void 0 ? s : 0, e.margin.bottom = (i = t.payload.bottom) !== null && i !== void 0 ? i : 0, e.margin.left = (a = t.payload.left) !== null && a !== void 0 ? a : 0
            },
            setScale(e, t) {
                e.scale = t.payload
            }
        }
    }),
    {
        setMargin: Vae,
        setLayout: Yae,
        setChartSize: Xae,
        setScale: Qae
    } = X$.actions,
    Zae = X$.reducer;

function Q$(e, t, r) {
    return Array.isArray(e) && e && t + r !== 0 ? e.slice(t, r + 1) : e
}

function Jr(e) {
    return Number.isFinite(e)
}

function yo(e) {
    return typeof e == "number" && e > 0 && Number.isFinite(e)
}

function sL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function af(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? sL(Object(r), !0).forEach(function(s) {
            ele(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : sL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function ele(e, t, r) {
    return (t = tle(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function tle(e) {
    var t = rle(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function rle(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function ni(e, t, r) {
    return ii(e) || ii(t) ? r : _o(t) ? Sy(e, t, r) : typeof t == "function" ? t(e) : r
}
var nle = (e, t, r) => {
        if (t && r) {
            var {
                width: s,
                height: i
            } = r, {
                align: a,
                verticalAlign: o,
                layout: u
            } = t;
            if ((u === "vertical" || u === "horizontal" && o === "middle") && a !== "center" && Mt(e[a])) return af(af({}, e), {}, {
                [a]: e[a] + (s || 0)
            });
            if ((u === "horizontal" || u === "vertical" && a === "center") && o !== "middle" && Mt(e[o])) return af(af({}, e), {}, {
                [o]: e[o] + (i || 0)
            })
        }
        return e
    },
    gc = (e, t) => e === "horizontal" && t === "xAxis" || e === "vertical" && t === "yAxis" || e === "centric" && t === "angleAxis" || e === "radial" && t === "radiusAxis",
    Z$ = (e, t, r, s) => {
        if (s) return e.map(u => u.coordinate);
        var i, a, o = e.map(u => (u.coordinate === t && (i = !0), u.coordinate === r && (a = !0), u.coordinate));
        return i || o.push(t), a || o.push(r), o
    },
    e8 = (e, t, r) => {
        if (!e) return null;
        var {
            duplicateDomain: s,
            type: i,
            range: a,
            scale: o,
            realScaleType: u,
            isCategorical: d,
            categoricalDomain: h,
            tickCount: m,
            ticks: x,
            niceTicks: g,
            axisType: B
        } = e;
        if (!o) return null;
        var _ = u === "scaleBand" && o.bandwidth ? o.bandwidth() / 2 : 2,
            b = i === "category" && o.bandwidth ? o.bandwidth() / _ : 0;
        if (b = B === "angleAxis" && a && a.length >= 2 ? xl(a[0] - a[1]) * 2 * b : b, x || g) {
            var y = (x || g || []).map((j, k) => {
                var D = s ? s.indexOf(j) : j,
                    O = o.map(D);
                return Jr(O) ? {
                    coordinate: O + b,
                    value: j,
                    offset: b,
                    index: k
                } : null
            }).filter(pa);
            return y
        }
        return d && h ? h.map((j, k) => {
            var D = o.map(j);
            return Jr(D) ? {
                coordinate: D + b,
                value: j,
                index: k,
                offset: b
            } : null
        }).filter(pa) : o.ticks && m != null ? o.ticks(m).map((j, k) => {
            var D = o.map(j);
            return Jr(D) ? {
                coordinate: D + b,
                value: j,
                index: k,
                offset: b
            } : null
        }).filter(pa) : o.domain().map((j, k) => {
            var D = o.map(j);
            return Jr(D) ? {
                coordinate: D + b,
                value: s ? s[j] : j,
                index: k,
                offset: b
            } : null
        }).filter(pa)
    },
    sle = e => {
        var t, r = e.length;
        if (!(r <= 0)) {
            var s = (t = e[0]) === null || t === void 0 ? void 0 : t.length;
            if (!(s == null || s <= 0))
                for (var i = 0; i < s; ++i)
                    for (var a = 0, o = 0, u = 0; u < r; ++u) {
                        var d = e[u],
                            h = d == null ? void 0 : d[i];
                        if (h != null) {
                            var m = h[1],
                                x = h[0],
                                g = cc(m) ? x : m;
                            g >= 0 ? (h[0] = a, a += g, h[1] = a) : (h[0] = o, o += g, h[1] = o)
                        }
                    }
        }
    },
    ile = e => {
        var t, r = e.length;
        if (!(r <= 0)) {
            var s = (t = e[0]) === null || t === void 0 ? void 0 : t.length;
            if (!(s == null || s <= 0))
                for (var i = 0; i < s; ++i)
                    for (var a = 0, o = 0; o < r; ++o) {
                        var u = e[o],
                            d = u == null ? void 0 : u[i];
                        if (d != null) {
                            var h = cc(d[1]) ? d[0] : d[1];
                            h >= 0 ? (d[0] = a, a += h, d[1] = a) : (d[0] = 0, d[1] = 0)
                        }
                    }
        }
    },
    ale = {
        sign: sle,
        expand: Pse,
        none: Td,
        silhouette: Mse,
        wiggle: Lse,
        positive: ile
    },
    lle = (e, t, r) => {
        var s, i = (s = ale[r]) !== null && s !== void 0 ? s : Td,
            a = Tse().keys(t).value((u, d) => Number(ni(u, d, 0))).order(_S).offset(i),
            o = a(e);
        return o.forEach((u, d) => {
            u.forEach((h, m) => {
                var x = ni(e[m], t[d], 0);
                Array.isArray(x) && x.length === 2 && Mt(x[0]) && Mt(x[1]) && (h[0] = x[0], h[1] = x[1])
            })
        }), o
    };

