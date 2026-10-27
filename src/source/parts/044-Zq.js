function Zq(e, {
    relative: t
} = {}) {
    let r = p.useContext(KI);
    Gn(r != null, "`useViewTransitionState` must be used within `react-router-dom`'s `RouterProvider`.  Did you accidentally import `RouterProvider` from `react-router`?");
    let {
        basename: s
    } = r4("useViewTransitionState"), i = $x(e, {
        relative: t
    });
    if (!r.isTransitioning) return !1;
    let a = lc(r.currentLocation.pathname, s) || r.currentLocation.pathname,
        o = lc(r.nextLocation.pathname, s) || r.nextLocation.pathname;
    return FB(i.pathname, o) != null || FB(i.pathname, a) != null
}
var uy = II();
const tA = e => {
        let t;
        const r = new Set,
            s = (h, m) => {
                const x = typeof h == "function" ? h(t) : h;
                if (!Object.is(x, t)) {
                    const g = t;
                    t = m ?? (typeof x != "object" || x === null) ? x : Object.assign({}, t, x), r.forEach(B => B(t, g))
                }
            },
            i = () => t,
            u = {
                setState: s,
                getState: i,
                getInitialState: () => d,
                subscribe: h => (r.add(h), () => r.delete(h))
            },
            d = t = e(s, i, u);
        return u
    },
    e9 = (e => e ? tA(e) : tA),
    t9 = e => e;

function r9(e, t = t9) {
    const r = Tp.useSyncExternalStore(e.subscribe, Tp.useCallback(() => t(e.getState()), [e, t]), Tp.useCallback(() => t(e.getInitialState()), [e, t]));
    return Tp.useDebugValue(r), r
}
const rA = e => {
        const t = e9(e),
            r = s => r9(t, s);
        return Object.assign(r, t), r
    },
    dy = (e => e ? rA(e) : rA),
    Zw = "/api",
    n9 = 120 * 1e3,
    s9 = new Set(["/auth/admin-login", "/auth/login", "/auth/register-password", "/auth/send-code", "/auth/verify-code", "/auth/complete-register", "/auth/methods"]);

function n4() {
    return typeof globalThis.localStorage < "u" ? globalThis.localStorage : null
}

function s4() {
    typeof window < "u" && (window.location.href = "/login")
}

function i9(e) {
    return !s9.has(e)
}
var PI;
let of = ((PI = n4()) == null ? void 0 : PI.getItem("access_token")) ?? null, Wp = null;

function a9(e) {
    try {
        const t = JSON.parse(atob(e.split(".")[1]));
        return typeof t.exp == "number" ? t.exp * 1e3 : null
    } catch {
        return null
    }
}

function i4() {
    Wp !== null && (clearTimeout(Wp), Wp = null)
}

function a4(e) {
    i4();
    const t = a9(e);
    if (!t) return;
    const r = Math.max(0, t - Date.now() - n9);
    Wp = setTimeout(async () => {
        Wp = null, await l4() || (io(null), s4())
    }, r)
}
