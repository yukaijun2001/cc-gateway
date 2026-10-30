function v7() {
    if (GO) return Di;
    GO = 1;
    var e = Ef();

    function t(d) {
        var h = "https://react.dev/errors/" + d;
        if (1 < arguments.length) {
            h += "?args[]=" + encodeURIComponent(arguments[1]);
            for (var m = 2; m < arguments.length; m++) h += "&args[]=" + encodeURIComponent(arguments[m])
        }
        return "Minified React error #" + d + "; visit " + h + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings."
    }

    function r() {}
    var s = {
            d: {
                f: r,
                r: function() {
                    throw Error(t(522))
                },
                D: r,
                C: r,
                L: r,
                m: r,
                X: r,
                S: r,
                M: r
            },
            p: 0,
            findDOMNode: null
        },
        i = Symbol.for("react.portal");

    function a(d, h, m) {
        var x = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
        return {
            $$typeof: i,
            key: x == null ? null : "" + x,
            children: d,
            containerInfo: h,
            implementation: m
        }
    }
    var o = e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

    function u(d, h) {
        if (d === "font") return "";
        if (typeof h == "string") return h === "use-credentials" ? h : ""
    }
    return Di.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = s, Di.createPortal = function(d, h) {
        var m = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
        if (!h || h.nodeType !== 1 && h.nodeType !== 9 && h.nodeType !== 11) throw Error(t(299));
        return a(d, h, null, m)
    }, Di.flushSync = function(d) {
        var h = o.T,
            m = s.p;
        try {
            if (o.T = null, s.p = 2, d) return d()
        } finally {
            o.T = h, s.p = m, s.d.f()
        }
    }, Di.preconnect = function(d, h) {
        typeof d == "string" && (h ? (h = h.crossOrigin, h = typeof h == "string" ? h === "use-credentials" ? h : "" : void 0) : h = null, s.d.C(d, h))
    }, Di.prefetchDNS = function(d) {
        typeof d == "string" && s.d.D(d)
    }, Di.preinit = function(d, h) {
        if (typeof d == "string" && h && typeof h.as == "string") {
            var m = h.as,
                x = u(m, h.crossOrigin),
                g = typeof h.integrity == "string" ? h.integrity : void 0,
                B = typeof h.fetchPriority == "string" ? h.fetchPriority : void 0;
            m === "style" ? s.d.S(d, typeof h.precedence == "string" ? h.precedence : void 0, {
                crossOrigin: x,
                integrity: g,
                fetchPriority: B
            }) : m === "script" && s.d.X(d, {
                crossOrigin: x,
                integrity: g,
                fetchPriority: B,
                nonce: typeof h.nonce == "string" ? h.nonce : void 0
            })
        }
    }, Di.preinitModule = function(d, h) {
        if (typeof d == "string")
            if (typeof h == "object" && h !== null) {
                if (h.as == null || h.as === "script") {
                    var m = u(h.as, h.crossOrigin);
                    s.d.M(d, {
                        crossOrigin: m,
                        integrity: typeof h.integrity == "string" ? h.integrity : void 0,
                        nonce: typeof h.nonce == "string" ? h.nonce : void 0
                    })
                }
            } else h == null && s.d.M(d)
    }, Di.preload = function(d, h) {
        if (typeof d == "string" && typeof h == "object" && h !== null && typeof h.as == "string") {
            var m = h.as,
                x = u(m, h.crossOrigin);
            s.d.L(d, m, {
                crossOrigin: x,
                integrity: typeof h.integrity == "string" ? h.integrity : void 0,
                nonce: typeof h.nonce == "string" ? h.nonce : void 0,
                type: typeof h.type == "string" ? h.type : void 0,
                fetchPriority: typeof h.fetchPriority == "string" ? h.fetchPriority : void 0,
                referrerPolicy: typeof h.referrerPolicy == "string" ? h.referrerPolicy : void 0,
                imageSrcSet: typeof h.imageSrcSet == "string" ? h.imageSrcSet : void 0,
                imageSizes: typeof h.imageSizes == "string" ? h.imageSizes : void 0,
                media: typeof h.media == "string" ? h.media : void 0
            })
        }
    }, Di.preloadModule = function(d, h) {
        if (typeof d == "string")
            if (h) {
                var m = u(h.as, h.crossOrigin);
                s.d.m(d, {
                    as: typeof h.as == "string" && h.as !== "script" ? h.as : void 0,
                    crossOrigin: m,
                    integrity: typeof h.integrity == "string" ? h.integrity : void 0
                })
            } else s.d.m(d)
    }, Di.requestFormReset = function(d) {
        s.d.r(d)
    }, Di.unstable_batchedUpdates = function(d, h) {
        return d(h)
    }, Di.useFormState = function(d, h, m) {
        return o.H.useFormState(d, h, m)
    }, Di.useFormStatus = function() {
        return o.H.useHostTransitionStatus()
    }, Di.version = "19.2.4", Di
}
var qO;

