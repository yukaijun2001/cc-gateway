function Oae({
    creators: e
} = {}) {
    var r;
    const t = (r = e == null ? void 0 : e.asyncThunk) == null ? void 0 : r[Eae];
    return function(i) {
        const {
            name: a,
            reducerPath: o = a
        } = i;
        if (!a) throw new Error(Fa(11));
        const u = (typeof i.reducers == "function" ? i.reducers(Tae()) : i.reducers) || {},
            d = Object.keys(u),
            h = {
                sliceCaseReducersByName: {},
                sliceCaseReducersByType: {},
                actionCreators: {},
                sliceMatchers: []
            },
            m = {
                addCase(O, N) {
                    const S = typeof O == "string" ? O : O.type;
                    if (!S) throw new Error(Fa(12));
                    if (S in h.sliceCaseReducersByType) throw new Error(Fa(13));
                    return h.sliceCaseReducersByType[S] = N, m
                },
                addMatcher(O, N) {
                    return h.sliceMatchers.push({
                        matcher: O,
                        reducer: N
                    }), m
                },
                exposeAction(O, N) {
                    return h.actionCreators[O] = N, m
                },
                exposeCaseReducer(O, N) {
                    return h.sliceCaseReducersByName[O] = N, m
                }
            };
        d.forEach(O => {
            const N = u[O],
                S = {
                    reducerName: O,
                    type: Dae(a, O),
                    createNotation: typeof i.reducers == "function"
                };
            Mae(N) ? Rae(S, N, m, t) : Pae(S, N, m)
        });

        function x() {
            const [O = {}, N = [], S = void 0] = typeof i.extraReducers == "function" ? $$(i.extraReducers) : [i.extraReducers], E = {
                ...O,
                ...h.sliceCaseReducersByType
            };
            return Sae(i.initialState, M => {
                for (let A in E) M.addCase(A, E[A]);
                for (let A of h.sliceMatchers) M.addMatcher(A.matcher, A.reducer);
                for (let A of N) M.addMatcher(A.matcher, A.reducer);
                S && M.addDefaultCase(S)
            })
        }
        const g = O => O,
            B = new Map,
            _ = new WeakMap;
        let b;

        function y(O, N) {
            return b || (b = x()), b(O, N)
        }

        function j() {
            return b || (b = x()), b.getInitialState()
        }

        function k(O, N = !1) {
            function S(M) {
                let A = M[O];
                return typeof A > "u" && N && (A = iB(_, S, j)), A
            }

            function E(M = g) {
                const A = iB(B, N, () => new WeakMap);
                return iB(A, M, () => {
                    const z = {};
                    for (const [G, R] of Object.entries(i.selectors ?? {})) z[G] = Aae(R, M, () => iB(_, M, j), N);
                    return z
                })
            }
            return {
                reducerPath: O,
                getSelectors: E,
                get selectors() {
                    return E(S)
                },
                selectSlice: S
            }
        }
        const D = {
            name: a,
            reducer: y,
            actions: h.actionCreators,
            caseReducers: h.sliceCaseReducersByName,
            getInitialState: j,
            ...k(o),
            injectInto(O, {
                reducerPath: N,
                ...S
            } = {}) {
                const E = N ?? o;
                return O.inject({
                    reducerPath: E,
                    reducer: y
                }, S), {
                    ...D,
                    ...k(E, !0)
                }
            }
        };
        return D
    }
}

function Aae(e, t, r, s) {
    function i(a, ...o) {
        let u = t(a);
        return typeof u > "u" && s && (u = r()), e(u, ...o)
    }
    return i.unwrapped = e, i
}
var Pi = Oae();

