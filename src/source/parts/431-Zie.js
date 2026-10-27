function Zie() {
    var e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : [],
        [t, r] = p.useState({
            height: 0,
            left: 0,
            top: 0,
            width: 0
        }),
        s = p.useCallback(i => {
            if (i != null) {
                var a = i.getBoundingClientRect(),
                    o = {
                        height: a.height,
                        left: a.left,
                        top: a.top,
                        width: a.width
                    };
                (Math.abs(o.height - t.height) > nB || Math.abs(o.left - t.left) > nB || Math.abs(o.top - t.top) > nB || Math.abs(o.width - t.width) > nB) && r({
                    height: o.height,
                    left: o.left,
                    top: o.top,
                    width: o.width
                })
            }
        }, [t.width, t.height, t.top, t.left, ...e]);
    return [t, s]
}

function Bi(e) {
    return `Minified Redux error #${e}; visit https://redux.js.org/Errors?code=${e} for the full message or use the non-minified dev environment for full errors. `
}
var eae = typeof Symbol == "function" && Symbol.observable || "@@observable",
    zM = eae,
    aw = () => Math.random().toString(36).substring(7).split("").join("."),
    tae = {
        INIT: `@@redux/INIT${aw()}`,
        REPLACE: `@@redux/REPLACE${aw()}`,
        PROBE_UNKNOWN_ACTION: () => `@@redux/PROBE_UNKNOWN_ACTION${aw()}`
    },
    m_ = tae;

function fN(e) {
    if (typeof e != "object" || e === null) return !1;
    let t = e;
    for (; Object.getPrototypeOf(t) !== null;) t = Object.getPrototypeOf(t);
    return Object.getPrototypeOf(e) === t || Object.getPrototypeOf(e) === null
}

