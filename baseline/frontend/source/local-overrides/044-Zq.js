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
const Zw = "/api",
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
