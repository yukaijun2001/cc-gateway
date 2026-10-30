function Xw(e, t = []) {
    let r = [];
    return p.Children.forEach(e, (s, i) => {
        if (!p.isValidElement(s)) return;
        let a = [...t, i];
        if (s.type === p.Fragment) {
            r.push.apply(r, Xw(s.props.children, a));
            return
        }
        Gn(s.type === Lt, `[${typeof s.type=="string"?s.type:s.type.name}] is not a <Route> component. All component children of <Routes> must be a <Route> or <React.Fragment>`), Gn(!s.props.index || !s.props.children, "An index route cannot have child routes.");
        let o = {
            id: s.props.id || a.join("-"),
            caseSensitive: s.props.caseSensitive,
            element: s.props.element,
            Component: s.props.Component,
            index: s.props.index,
            path: s.props.path,
            middleware: s.props.middleware,
            loader: s.props.loader,
            action: s.props.action,
            hydrateFallbackElement: s.props.hydrateFallbackElement,
            HydrateFallback: s.props.HydrateFallback,
            errorElement: s.props.errorElement,
            ErrorBoundary: s.props.ErrorBoundary,
            hasErrorBoundary: s.props.hasErrorBoundary === !0 || s.props.ErrorBoundary != null || s.props.errorElement != null,
            shouldRevalidate: s.props.shouldRevalidate,
            handle: s.props.handle,
            lazy: s.props.lazy
        };
        s.props.children && (o.children = Xw(s.props.children, a)), r.push(o)
    }), r
}
var CB = "get",
    wB = "application/x-www-form-urlencoded";

function cy(e) {
    return typeof HTMLElement < "u" && e instanceof HTMLElement
}

function yq(e) {
    return cy(e) && e.tagName.toLowerCase() === "button"
}

function bq(e) {
    return cy(e) && e.tagName.toLowerCase() === "form"
}

function Cq(e) {
    return cy(e) && e.tagName.toLowerCase() === "input"
}

function wq(e) {
    return !!(e.metaKey || e.altKey || e.ctrlKey || e.shiftKey)
}

function jq(e, t) {
    return e.button === 0 && (!t || t === "_self") && !wq(e)
}

function Qw(e = "") {
    return new URLSearchParams(typeof e == "string" || Array.isArray(e) || e instanceof URLSearchParams ? e : Object.keys(e).reduce((t, r) => {
        let s = e[r];
        return t.concat(Array.isArray(s) ? s.map(i => [r, i]) : [
            [r, s]
        ])
    }, []))
}

function Sq(e, t) {
    let r = Qw(e);
    return t && t.forEach((s, i) => {
        r.has(i) || t.getAll(i).forEach(a => {
            r.append(i, a)
        })
    }), r
}
var vv = null;

function kq() {
    if (vv === null) try {
        new FormData(document.createElement("form"), 0), vv = !1
    } catch {
        vv = !0
    }
    return vv
}
var Nq = new Set(["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"]);

function i0(e) {
    return e != null && !Nq.has(e) ? (_l(!1, `"${e}" is not a valid \`encType\` for \`<Form>\`/\`<fetcher.Form>\` and will default to "${wB}"`), null) : e
}

