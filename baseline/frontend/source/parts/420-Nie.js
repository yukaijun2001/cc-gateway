function Nie() {
    if (OM) return V1;
    OM = 1;
    var e = Ef(),
        t = kie();

    function r(h, m) {
        return h === m && (h !== 0 || 1 / h === 1 / m) || h !== h && m !== m
    }
    var s = typeof Object.is == "function" ? Object.is : r,
        i = t.useSyncExternalStore,
        a = e.useRef,
        o = e.useEffect,
        u = e.useMemo,
        d = e.useDebugValue;
    return V1.useSyncExternalStoreWithSelector = function(h, m, x, g, B) {
        var _ = a(null);
        if (_.current === null) {
            var b = {
                hasValue: !1,
                value: null
            };
            _.current = b
        } else b = _.current;
        _ = u(function() {
            function j(S) {
                if (!k) {
                    if (k = !0, D = S, S = g(S), B !== void 0 && b.hasValue) {
                        var E = b.value;
                        if (B(E, S)) return O = E
                    }
                    return O = S
                }
                if (E = O, s(D, S)) return E;
                var M = g(S);
                return B !== void 0 && B(E, M) ? (D = S, E) : (D = S, O = M)
            }
            var k = !1,
                D, O, N = x === void 0 ? null : x;
            return [function() {
                return j(m())
            }, N === null ? void 0 : function() {
                return j(N())
            }]
        }, [m, x, g, B]);
        var y = i(h, _[0], _[1]);
        return o(function() {
            b.hasValue = !0, b.value = y
        }, [y]), d(y), y
    }, V1
}
var AM;

function Eie() {
    return AM || (AM = 1, J1.exports = Nie()), J1.exports
}
var Die = Eie(),
    hN = p.createContext(null),
    Oie = e => e,
    Ts = () => {
        var e = p.useContext(hN);
        return e ? e.store.dispatch : Oie
    },
    PB = () => {},
    Aie = () => PB,
    Tie = (e, t) => e === t;

function $t(e) {
    var t = p.useContext(hN),
        r = p.useMemo(() => t ? s => {
            if (s != null) return e(s)
        } : PB, [t, e]);
    return Die.useSyncExternalStoreWithSelector(t ? t.subscription.addNestedSub : Aie, t ? t.store.getState : PB, t ? t.store.getState : PB, r, Tie)
}

function Pie(e, t = `expected a function, instead received ${typeof e}`) {
    if (typeof e != "function") throw new TypeError(t)
}

function Mie(e, t = `expected an object, instead received ${typeof e}`) {
    if (typeof e != "object") throw new TypeError(t)
}

function Lie(e, t = "expected all items to be functions, instead received the following types: ") {
    if (!e.every(r => typeof r == "function")) {
        const r = e.map(s => typeof s == "function" ? `function ${s.name||"unnamed"}()` : typeof s).join(", ");
        throw new TypeError(`${t}[${r}]`)
    }
}
var TM = e => Array.isArray(e) ? e : [e];

function Rie(e) {
    const t = Array.isArray(e[0]) ? e[0] : e;
    return Lie(t, "createSelector expects all input-selectors to be functions, but received the following types: "), t
}

function Iie(e, t) {
    const r = [],
        {
            length: s
        } = e;
    for (let i = 0; i < s; i++) r.push(e[i].apply(null, t));
    return r
}
