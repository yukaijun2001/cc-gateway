function m7() {
    if ($O) return or;
    $O = 1;
    var e = Symbol.for("react.transitional.element"),
        t = Symbol.for("react.portal"),
        r = Symbol.for("react.fragment"),
        s = Symbol.for("react.strict_mode"),
        i = Symbol.for("react.profiler"),
        a = Symbol.for("react.consumer"),
        o = Symbol.for("react.context"),
        u = Symbol.for("react.forward_ref"),
        d = Symbol.for("react.suspense"),
        h = Symbol.for("react.memo"),
        m = Symbol.for("react.lazy"),
        x = Symbol.for("react.activity"),
        g = Symbol.iterator;

    function B(L) {
        return L === null || typeof L != "object" ? null : (L = g && L[g] || L["@@iterator"], typeof L == "function" ? L : null)
    }
    var _ = {
            isMounted: function() {
                return !1
            },
            enqueueForceUpdate: function() {},
            enqueueReplaceState: function() {},
            enqueueSetState: function() {}
        },
        b = Object.assign,
        y = {};

    function j(L, H, re) {
        this.props = L, this.context = H, this.refs = y, this.updater = re || _
    }
    j.prototype.isReactComponent = {}, j.prototype.setState = function(L, H) {
        if (typeof L != "object" && typeof L != "function" && L != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
        this.updater.enqueueSetState(this, L, H, "setState")
    }, j.prototype.forceUpdate = function(L) {
        this.updater.enqueueForceUpdate(this, L, "forceUpdate")
    };

    function k() {}
    k.prototype = j.prototype;

    function D(L, H, re) {
        this.props = L, this.context = H, this.refs = y, this.updater = re || _
    }
    var O = D.prototype = new k;
    O.constructor = D, b(O, j.prototype), O.isPureReactComponent = !0;
    var N = Array.isArray;

    function S() {}
    var E = {
            H: null,
            A: null,
            T: null,
            S: null
        },
        M = Object.prototype.hasOwnProperty;

    function A(L, H, re) {
        var ue = re.ref;
        return {
            $$typeof: e,
            type: L,
            key: H,
            ref: ue !== void 0 ? ue : null,
            props: re
        }
    }

    function z(L, H) {
        return A(L.type, H, L.props)
    }

    function G(L) {
        return typeof L == "object" && L !== null && L.$$typeof === e
    }

    function R(L) {
        var H = {
            "=": "=0",
            ":": "=2"
        };
        return "$" + L.replace(/[=:]/g, function(re) {
            return H[re]
        })
    }
    var K = /\/+/g;

    function P(L, H) {
        return typeof L == "object" && L !== null && L.key != null ? R("" + L.key) : H.toString(36)
    }

    function I(L) {
        switch (L.status) {
            case "fulfilled":
                return L.value;
            case "rejected":
                throw L.reason;
            default:
                switch (typeof L.status == "string" ? L.then(S, S) : (L.status = "pending", L.then(function(H) {
                        L.status === "pending" && (L.status = "fulfilled", L.value = H)
                    }, function(H) {
                        L.status === "pending" && (L.status = "rejected", L.reason = H)
                    })), L.status) {
                    case "fulfilled":
                        return L.value;
                    case "rejected":
                        throw L.reason
                }
        }
        throw L
    }

    function $(L, H, re, ue, ye) {
        var Me = typeof L;
        (Me === "undefined" || Me === "boolean") && (L = null);
        var Re = !1;
        if (L === null) Re = !0;
        else switch (Me) {
            case "bigint":
            case "string":
            case "number":
                Re = !0;
                break;
            case "object":
                switch (L.$$typeof) {
                    case e:
                    case t:
                        Re = !0;
                        break;
                    case m:
                        return Re = L._init, $(Re(L._payload), H, re, ue, ye)
                }
        }
        if (Re) return ye = ye(L), Re = ue === "" ? "." + P(L, 0) : ue, N(ye) ? (re = "", Re != null && (re = Re.replace(K, "$&/") + "/"), $(ye, H, re, "", function(Te) {
            return Te
        })) : ye != null && (G(ye) && (ye = z(ye, re + (ye.key == null || L && L.key === ye.key ? "" : ("" + ye.key).replace(K, "$&/") + "/") + Re)), H.push(ye)), 1;
        Re = 0;
        var We = ue === "" ? "." : ue + ":";
        if (N(L))
            for (var _e = 0; _e < L.length; _e++) ue = L[_e], Me = We + P(ue, _e), Re += $(ue, H, re, Me, ye);
        else if (_e = B(L), typeof _e == "function")
            for (L = _e.call(L), _e = 0; !(ue = L.next()).done;) ue = ue.value, Me = We + P(ue, _e++), Re += $(ue, H, re, Me, ye);
        else if (Me === "object") {
            if (typeof L.then == "function") return $(I(L), H, re, ue, ye);
            throw H = String(L), Error("Objects are not valid as a React child (found: " + (H === "[object Object]" ? "object with keys {" + Object.keys(L).join(", ") + "}" : H) + "). If you meant to render a collection of children, use an array instead.")
        }
        return Re
    }

    function Y(L, H, re) {
        if (L == null) return L;
        var ue = [],
            ye = 0;
        return $(L, ue, "", "", function(Me) {
            return H.call(re, Me, ye++)
        }), ue
    }

    function V(L) {
        if (L._status === -1) {
            var H = L._result;
            H = H(), H.then(function(re) {
                (L._status === 0 || L._status === -1) && (L._status = 1, L._result = re)
            }, function(re) {
                (L._status === 0 || L._status === -1) && (L._status = 2, L._result = re)
            }), L._status === -1 && (L._status = 0, L._result = H)
        }
        if (L._status === 1) return L._result.default;
        throw L._result
    }
    var W = typeof reportError == "function" ? reportError : function(L) {
            if (typeof window == "object" && typeof window.ErrorEvent == "function") {
                var H = new window.ErrorEvent("error", {
                    bubbles: !0,
                    cancelable: !0,
                    message: typeof L == "object" && L !== null && typeof L.message == "string" ? String(L.message) : String(L),
                    error: L
                });
                if (!window.dispatchEvent(H)) return
            } else if (typeof process == "object" && typeof process.emit == "function") {
                process.emit("uncaughtException", L);
                return
            }
            console.error(L)
        },
        X = {
            map: Y,
            forEach: function(L, H, re) {
                Y(L, function() {
                    H.apply(this, arguments)
                }, re)
            },
            count: function(L) {
                var H = 0;
                return Y(L, function() {
                    H++
                }), H
            },
            toArray: function(L) {
                return Y(L, function(H) {
                    return H
                }) || []
            },
            only: function(L) {
                if (!G(L)) throw Error("React.Children.only expected to receive a single React element child.");
                return L
            }
        };
    return or.Activity = x, or.Children = X, or.Component = j, or.Fragment = r, or.Profiler = i, or.PureComponent = D, or.StrictMode = s, or.Suspense = d, or.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = E, or.__COMPILER_RUNTIME = {
        __proto__: null,
        c: function(L) {
            return E.H.useMemoCache(L)
        }
    }, or.cache = function(L) {
        return function() {
            return L.apply(null, arguments)
        }
    }, or.cacheSignal = function() {
        return null
    }, or.cloneElement = function(L, H, re) {
        if (L == null) throw Error("The argument must be a React element, but you passed " + L + ".");
        var ue = b({}, L.props),
            ye = L.key;
        if (H != null)
            for (Me in H.key !== void 0 && (ye = "" + H.key), H) !M.call(H, Me) || Me === "key" || Me === "__self" || Me === "__source" || Me === "ref" && H.ref === void 0 || (ue[Me] = H[Me]);
        var Me = arguments.length - 2;
        if (Me === 1) ue.children = re;
        else if (1 < Me) {
            for (var Re = Array(Me), We = 0; We < Me; We++) Re[We] = arguments[We + 2];
            ue.children = Re
        }
        return A(L.type, ye, ue)
    }, or.createContext = function(L) {
        return L = {
            $$typeof: o,
            _currentValue: L,
            _currentValue2: L,
            _threadCount: 0,
            Provider: null,
            Consumer: null
        }, L.Provider = L, L.Consumer = {
            $$typeof: a,
            _context: L
        }, L
    }, or.createElement = function(L, H, re) {
        var ue, ye = {},
            Me = null;
        if (H != null)
            for (ue in H.key !== void 0 && (Me = "" + H.key), H) M.call(H, ue) && ue !== "key" && ue !== "__self" && ue !== "__source" && (ye[ue] = H[ue]);
        var Re = arguments.length - 2;
        if (Re === 1) ye.children = re;
        else if (1 < Re) {
            for (var We = Array(Re), _e = 0; _e < Re; _e++) We[_e] = arguments[_e + 2];
            ye.children = We
        }
        if (L && L.defaultProps)
            for (ue in Re = L.defaultProps, Re) ye[ue] === void 0 && (ye[ue] = Re[ue]);
        return A(L, Me, ye)
    }, or.createRef = function() {
        return {
            current: null
        }
    }, or.forwardRef = function(L) {
        return {
            $$typeof: u,
            render: L
        }
    }, or.isValidElement = G, or.lazy = function(L) {
        return {
            $$typeof: m,
            _payload: {
                _status: -1,
                _result: L
            },
            _init: V
        }
    }, or.memo = function(L, H) {
        return {
            $$typeof: h,
            type: L,
            compare: H === void 0 ? null : H
        }
    }, or.startTransition = function(L) {
        var H = E.T,
            re = {};
        E.T = re;
        try {
            var ue = L(),
                ye = E.S;
            ye !== null && ye(re, ue), typeof ue == "object" && ue !== null && typeof ue.then == "function" && ue.then(S, W)
        } catch (Me) {
            W(Me)
        } finally {
            H !== null && re.types !== null && (H.types = re.types), E.T = H
        }
    }, or.unstable_useCacheRefresh = function() {
        return E.H.useCacheRefresh()
    }, or.use = function(L) {
        return E.H.use(L)
    }, or.useActionState = function(L, H, re) {
        return E.H.useActionState(L, H, re)
    }, or.useCallback = function(L, H) {
        return E.H.useCallback(L, H)
    }, or.useContext = function(L) {
        return E.H.useContext(L)
    }, or.useDebugValue = function() {}, or.useDeferredValue = function(L, H) {
        return E.H.useDeferredValue(L, H)
    }, or.useEffect = function(L, H) {
        return E.H.useEffect(L, H)
    }, or.useEffectEvent = function(L) {
        return E.H.useEffectEvent(L)
    }, or.useId = function() {
        return E.H.useId()
    }, or.useImperativeHandle = function(L, H, re) {
        return E.H.useImperativeHandle(L, H, re)
    }, or.useInsertionEffect = function(L, H) {
        return E.H.useInsertionEffect(L, H)
    }, or.useLayoutEffect = function(L, H) {
        return E.H.useLayoutEffect(L, H)
    }, or.useMemo = function(L, H) {
        return E.H.useMemo(L, H)
    }, or.useOptimistic = function(L, H) {
        return E.H.useOptimistic(L, H)
    }, or.useReducer = function(L, H, re) {
        return E.H.useReducer(L, H, re)
    }, or.useRef = function(L) {
        return E.H.useRef(L)
    }, or.useState = function(L) {
        return E.H.useState(L)
    }, or.useSyncExternalStore = function(L, H, re) {
        return E.H.useSyncExternalStore(L, H, re)
    }, or.useTransition = function() {
        return E.H.useTransition()
    }, or.version = "19.2.4", or
}
var HO;

function Ef() {
    return HO || (HO = 1, QC.exports = m7()), QC.exports
}
var p = Ef();
const Tp = Nu(p),
    p7 = d7({
        __proto__: null,
        default: Tp
    }, [p]);
var ZC = {
        exports: {}
    },
    Im = {},
    e0 = {
        exports: {}
    },
    t0 = {};
/**
 * @license React
 * scheduler.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var UO;

