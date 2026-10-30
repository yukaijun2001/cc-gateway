function b7(e = {}) {
    function t(s, i) {
        var h;
        let a = (h = i.state) == null ? void 0 : h.masked,
            {
                pathname: o,
                search: u,
                hash: d
            } = a || s.location;
        return Yw("", {
            pathname: o,
            search: u,
            hash: d
        }, i.state && i.state.usr || null, i.state && i.state.key || "default", a ? {
            pathname: s.location.pathname,
            search: s.location.search,
            hash: s.location.hash
        } : void 0)
    }

    function r(s, i) {
        return typeof i == "string" ? i : lx(i)
    }
    return w7(t, r, null, e)
}

function Gn(e, t) {
    if (e === !1 || e === null || typeof e > "u") throw new Error(t)
}

function _l(e, t) {
    if (!e) {
        typeof console < "u" && console.warn(t);
        try {
            throw new Error(t)
        } catch {}
    }
}

function C7() {
    return Math.random().toString(36).substring(2, 10)
}

