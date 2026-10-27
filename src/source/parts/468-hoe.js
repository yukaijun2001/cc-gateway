function hoe(e, t) {
    let r, s = wL,
        i = 0,
        a = !1;

    function o(b) {
        m();
        const y = s.subscribe(b);
        let j = !1;
        return () => {
            j || (j = !0, y(), x())
        }
    }

    function u() {
        s.notify()
    }

    function d() {
        _.onStateChange && _.onStateChange()
    }

    function h() {
        return a
    }

    function m() {
        i++, r || (r = e.subscribe(d), s = doe())
    }

    function x() {
        i--, r && i === 0 && (r(), r = void 0, s.clear(), s = wL)
    }

    function g() {
        a || (a = !0, m())
    }

    function B() {
        a && (a = !1, x())
    }
    const _ = {
        addNestedSub: o,
        notifyNestedSubs: u,
        handleChangeWrapper: d,
        isSubscribed: h,
        trySubscribe: g,
        tryUnsubscribe: B,
        getListeners: () => s
    };
    return _
}
var foe = () => typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u",
    moe = foe(),
    poe = () => typeof navigator < "u" && navigator.product === "ReactNative",
    xoe = poe(),
    goe = () => moe || xoe ? p.useLayoutEffect : p.useEffect,
    voe = goe();

function jL(e, t) {
    return e === t ? e !== 0 || t !== 0 || 1 / e === 1 / t : e !== e && t !== t
}

function Boe(e, t) {
    if (jL(e, t)) return !0;
    if (typeof e != "object" || e === null || typeof t != "object" || t === null) return !1;
    const r = Object.keys(e),
        s = Object.keys(t);
    if (r.length !== s.length) return !1;
    for (let i = 0; i < r.length; i++)
        if (!Object.prototype.hasOwnProperty.call(t, r[i]) || !jL(e[r[i]], t[r[i]])) return !1;
    return !0
}
var gw = Symbol.for("react-redux-context"),
    vw = typeof globalThis < "u" ? globalThis : {};

function _oe() {
    if (!p.createContext) return {};
    const e = vw[gw] ?? (vw[gw] = new Map);
    let t = e.get(p.createContext);
    return t || (t = p.createContext(null), e.set(p.createContext, t)), t
}
var yoe = _oe();

