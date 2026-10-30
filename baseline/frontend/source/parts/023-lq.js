function lq() {
    let e = xq(),
        t = K7(e) ? `${e.status} ${e.statusText}` : e instanceof Error ? e.message : JSON.stringify(e),
        r = e instanceof Error ? e.stack : null,
        s = "rgba(200,200,200, 0.5)",
        i = {
            padding: "0.5rem",
            backgroundColor: s
        },
        a = {
            padding: "2px 4px",
            backgroundColor: s
        },
        o = null;
    return console.error("Error handled by React Router default ErrorBoundary:", e), o = p.createElement(p.Fragment, null, p.createElement("p", null, "💿 Hey developer 👋"), p.createElement("p", null, "You can provide a way better UX than this when your app throws errors by providing your own ", p.createElement("code", {
        style: a
    }, "ErrorBoundary"), " or", " ", p.createElement("code", {
        style: a
    }, "errorElement"), " prop on your route.")), p.createElement(p.Fragment, null, p.createElement("h2", null, "Unexpected Application Error!"), p.createElement("h3", {
        style: {
            fontStyle: "italic"
        }
    }, t), r ? p.createElement("pre", {
        style: i
    }, r) : null, o)
}
var oq = p.createElement(lq, null),
    XI = class extends p.Component {
        constructor(e) {
            super(e), this.state = {
                location: e.location,
                revalidation: e.revalidation,
                error: e.error
            }
        }
        static getDerivedStateFromError(e) {
            return {
                error: e
            }
        }
        static getDerivedStateFromProps(e, t) {
            return t.location !== e.location || t.revalidation !== "idle" && e.revalidation === "idle" ? {
                error: e.error,
                location: e.location,
                revalidation: e.revalidation
            } : {
                error: e.error !== void 0 ? e.error : t.error,
                location: t.location,
                revalidation: e.revalidation || t.revalidation
            }
        }
        componentDidCatch(e, t) {
            this.props.onError ? this.props.onError(e, t) : console.error("React Router caught the following error during render", e)
        }
        render() {
            let e = this.state.error;
            if (this.context && typeof e == "object" && e && "digest" in e && typeof e.digest == "string") {
                const r = tq(e.digest);
                r && (e = r)
            }
            let t = e !== void 0 ? p.createElement(Cl.Provider, {
                value: this.props.routeContext
            }, p.createElement(dk.Provider, {
                value: e,
                children: this.props.component
            })) : this.props.children;
            return this.context ? p.createElement(cq, {
                error: e
            }, t) : t
        }
    };
XI.contextType = qI;
var s0 = new WeakMap;

