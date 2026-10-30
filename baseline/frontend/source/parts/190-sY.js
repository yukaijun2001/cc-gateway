function sY(e, t) {
    const [r, s] = p.useState("srv"), [i, a] = p.useState([]), [o, u] = p.useState(null), [d, h] = p.useState(null), [m, x] = p.useState({}), [g, B] = p.useState(!1), [_, b] = p.useState(!1), [y, j] = p.useState(!1), [k, D] = p.useState(!1), [O, N] = p.useState(null), [S, E] = p.useState(!1), M = Km(r), A = p.useRef({
        items: i,
        filter: m,
        mode: r,
        session: t
    });
    A.current = {
        items: i,
        filter: m,
        mode: r,
        session: t
    };
    const z = p.useCallback(($ = {}) => {
            const Y = {
                ...$
            };
            for (const [V, W] of Object.entries(A.current.filter)) W && (Y[V] = W);
            return Y
        }, []),
        G = p.useCallback(async () => {
            const {
                session: $,
                mode: Y
            } = A.current;
            if ($) {
                b(!0), N(null), E(!1);
                try {
                    const V = await _0(e, $, Km(Y).path, z());
                    a(V), E(V.length === 0)
                } catch (V) {
                    N(V instanceof Error ? V.message : String(V)), a([])
                } finally {
                    b(!1)
                }
            }
        }, [e, z]),
        R = p.useCallback(async () => {
            const {
                items: $,
                session: Y,
                mode: V
            } = A.current;
            if (!(y || S || !Y || $.length === 0)) {
                j(!0);
                try {
                    const W = Mp($[$.length - 1]),
                        X = await _0(e, Y, Km(V).path, z({
                            before: W
                        }));
                    X.length === 0 ? E(!0) : a(L => [...L, ...X].slice(-y0))
                } catch (W) {
                    N(W instanceof Error ? W.message : String(W))
                } finally {
                    j(!1)
                }
            }
        }, [e, S, y, z]),
        K = p.useCallback(async $ => {
            const {
                session: Y,
                mode: V
            } = A.current;
            if (Y) {
                D(!0), h(null);
                try {
                    h(await YV(e, Y, Km(V).path, $))
                } catch (W) {
                    N(W instanceof Error ? W.message : String(W))
                } finally {
                    D(!1)
                }
            }
        }, [e]),
        P = p.useCallback(async () => {
            const {
                items: $,
                session: Y,
                mode: V
            } = A.current;
            if (Y) {
                if ($.length === 0) return G();
                try {
                    const W = Mp($[0]),
                        X = await _0(e, Y, Km(V).path, z({
                            since: W
                        }));
                    X.length > 0 && a(L => {
                        const H = [...X, ...L];
                        return H.length > y0 && E(!1), H.slice(0, y0)
                    }), u(L => {
                        if (L === null) return L;
                        const H = $.find(ue => Mp(ue) === L);
                        return (!(H != null && H.status !== "pending" && H.status != null) || X.some(ue => Mp(ue) === L)) && K(L), L
                    })
                } catch (W) {
                    N(W instanceof Error ? W.message : String(W))
                }
            }
        }, [e, G, K, z]),
        I = p.useCallback($ => {
            u($), K($)
        }, [K]);
    return p.useEffect(() => {
        u(null), h(null), a([]), G()
    }, [r, t, m]), p.useEffect(() => {
        x({})
    }, [r]), p.useEffect(() => {
        if (!g) return;
        const $ = setInterval(() => {
            P()
        }, nY);
        return () => clearInterval($)
    }, [g, P]), {
        mode: r,
        setMode: s,
        module: M,
        items: i,
        selectedId: o,
        detail: d,
        select: I,
        filter: m,
        setFilter: x,
        auto: g,
        setAuto: B,
        loading: _,
        loadingMore: y,
        loadingDetail: k,
        error: O,
        exhausted: S,
        load: G,
        loadMore: R,
        refresh: P
    }
}

function f3(e) {
    return e === "error" ? "err" : e === "warn" ? "warn" : e === "info" ? "info" : "mute"
}

function b0(e) {
    if (e == null) return "mute";
    const t = Number(e);
    return Number.isFinite(t) ? t >= 500 ? "err" : t >= 400 ? "warn" : t >= 200 ? "ok" : "mute" : e === "ok" ? "ok" : e === "pending" ? "warn" : "err"
}

function iY(e) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleTimeString("zh-CN", {
        hour12: !1
    })
}

