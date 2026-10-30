function zI(e, t) {
    let r = e;
    if (typeof r != "string" || !F7.test(r)) return {
        absoluteURL: void 0,
        isExternal: !1,
        to: r
    };
    let s = r,
        i = !1;
    if (UI) try {
        let a = new URL(window.location.href),
            o = r.startsWith("//") ? new URL(a.protocol + r) : new URL(r),
            u = lc(o.pathname, t);
        o.origin === a.origin && u != null ? r = u + o.search + o.hash : i = !0
    } catch {
        _l(!1, `<Link to="${r}"> contains an invalid URL which will probably break when clicked - please update to a valid URL path.`)
    }
    return {
        absoluteURL: s,
        isExternal: i,
        to: r
    }
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
var GI = ["POST", "PUT", "PATCH", "DELETE"];
new Set(GI);
var J7 = ["GET", ...GI];
new Set(J7);
var Of = p.createContext(null);
Of.displayName = "DataRouter";
var oy = p.createContext(null);
oy.displayName = "DataRouterState";
var qI = p.createContext(!1);

function V7() {
    return p.useContext(qI)
}
var KI = p.createContext({
    isTransitioning: !1
});
KI.displayName = "ViewTransition";
var Y7 = p.createContext(new Map);
Y7.displayName = "Fetchers";
var X7 = p.createContext(null);
X7.displayName = "Await";
var Ua = p.createContext(null);
Ua.displayName = "Navigation";
var Fx = p.createContext(null);
Fx.displayName = "Location";
var Cl = p.createContext({
    outlet: null,
    matches: [],
    isDataRoute: !1
});
Cl.displayName = "Route";
var dk = p.createContext(null);
dk.displayName = "RouteError";
var WI = "REACT_ROUTER_ERROR",
    Q7 = "REDIRECT",
    Z7 = "ROUTE_ERROR_RESPONSE";

function eq(e) {
    if (e.startsWith(`${WI}:${Q7}:{`)) try {
        let t = JSON.parse(e.slice(28));
        if (typeof t == "object" && t && typeof t.status == "number" && typeof t.statusText == "string" && typeof t.location == "string" && typeof t.reloadDocument == "boolean" && typeof t.replace == "boolean") return t
    } catch {}
}

function tq(e) {
    if (e.startsWith(`${WI}:${Z7}:{`)) try {
        let t = JSON.parse(e.slice(40));
        if (typeof t == "object" && t && typeof t.status == "number" && typeof t.statusText == "string") return new q7(t.status, t.statusText, t.data)
    } catch {}
}

