function yce(e) {
    var t, r = () => null,
        s = !1,
        i = null,
        a = o => {
            if (!s) {
                if (Array.isArray(o)) {
                    if (!o.length) return;
                    var u = o,
                        [d, ...h] = u;
                    if (typeof d == "number") {
                        i = e.setTimeout(a.bind(null, h), d);
                        return
                    }
                    a(d), i = e.setTimeout(a.bind(null, h));
                    return
                }
                typeof o == "string" && (t = o, r(t)), typeof o == "object" && (t = o, r(t)), typeof o == "function" && o()
            }
        };
    return {
        stop: () => {
            s = !0
        },
        start: o => {
            s = !1, i && (i(), i = null), a(o)
        },
        subscribe: o => (r = o, () => {
            r = () => null
        }),
        getTimeoutController: () => e
    }
}
