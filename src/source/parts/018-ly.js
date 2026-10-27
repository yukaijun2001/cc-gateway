function ly(e, t, r, s = !1) {
    let i;
    typeof e == "string" ? i = Df(e) : (i = {
        ...e
    }, Gn(!i.pathname || !i.pathname.includes("?"), n0("?", "pathname", "search", i)), Gn(!i.pathname || !i.pathname.includes("#"), n0("#", "pathname", "hash", i)), Gn(!i.search || !i.search.includes("#"), n0("#", "search", "hash", i)));
    let a = e === "" || i.pathname === "",
        o = a ? "/" : i.pathname,
        u;
    if (o == null) u = r;
    else {
        let x = t.length - 1;
        if (!s && o.startsWith("..")) {
            let g = o.split("/");
            for (; g[0] === "..";) g.shift(), x -= 1;
            i.pathname = g.join("/")
        }
        u = x >= 0 ? t[x] : "/"
    }
    let d = $7(i, u),
        h = o && o !== "/" && o.endsWith("/"),
        m = (a || o === ".") && r.endsWith("/");
    return !d.pathname.endsWith("/") && (h || m) && (d.pathname += "/"), d
}
var ho = e => e.join("/").replace(/\/\/+/g, "/"),
    U7 = e => e.replace(/\/+$/, "").replace(/^\/*/, "/"),
    z7 = e => !e || e === "?" ? "" : e.startsWith("?") ? e : "?" + e,
    G7 = e => !e || e === "#" ? "" : e.startsWith("#") ? e : "#" + e,
    q7 = class {
        constructor(e, t, r, s = !1) {
            this.status = e, this.statusText = t || "", this.internal = s, r instanceof Error ? (this.data = r.toString(), this.error = r) : this.data = r
        }
    };

function K7(e) {
    return e != null && typeof e.status == "number" && typeof e.statusText == "string" && typeof e.internal == "boolean" && "data" in e
}

function W7(e) {
    return e.map(t => t.route.path).filter(Boolean).join("/").replace(/\/\/*/g, "/") || "/"
}
var UI = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";

