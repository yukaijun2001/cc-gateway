function C$(e, t, r) {
    if (typeof e != "function") throw new Error(Bi(2));
    if (typeof t == "function" && typeof r == "function" || typeof r == "function" && typeof arguments[3] == "function") throw new Error(Bi(0));
    if (typeof t == "function" && typeof r > "u" && (r = t, t = void 0), typeof r < "u") {
        if (typeof r != "function") throw new Error(Bi(1));
        return r(C$)(e, t)
    }
    let s = e,
        i = t,
        a = new Map,
        o = a,
        u = 0,
        d = !1;

    function h() {
        o === a && (o = new Map, a.forEach((y, j) => {
            o.set(j, y)
        }))
    }

    function m() {
        if (d) throw new Error(Bi(3));
        return i
    }

    function x(y) {
        if (typeof y != "function") throw new Error(Bi(4));
        if (d) throw new Error(Bi(5));
        let j = !0;
        h();
        const k = u++;
        return o.set(k, y),
            function() {
                if (j) {
                    if (d) throw new Error(Bi(6));
                    j = !1, h(), o.delete(k), a = null
                }
            }
    }

    function g(y) {
        if (!fN(y)) throw new Error(Bi(7));
        if (typeof y.type > "u") throw new Error(Bi(8));
        if (typeof y.type != "string") throw new Error(Bi(17));
        if (d) throw new Error(Bi(9));
        try {
            d = !0, i = s(i, y)
        } finally {
            d = !1
        }
        return (a = o).forEach(k => {
            k()
        }), y
    }

    function B(y) {
        if (typeof y != "function") throw new Error(Bi(10));
        s = y, g({
            type: m_.REPLACE
        })
    }

    function _() {
        const y = x;
        return {
            subscribe(j) {
                if (typeof j != "object" || j === null) throw new Error(Bi(11));

                function k() {
                    const O = j;
                    O.next && O.next(m())
                }
                return k(), {
                    unsubscribe: y(k)
                }
            },
            [zM]() {
                return this
            }
        }
    }
    return g({
        type: m_.INIT
    }), {
        dispatch: g,
        subscribe: x,
        getState: m,
        replaceReducer: B,
        [zM]: _
    }
}

function rae(e) {
    Object.keys(e).forEach(t => {
        const r = e[t];
        if (typeof r(void 0, {
                type: m_.INIT
            }) > "u") throw new Error(Bi(12));
        if (typeof r(void 0, {
                type: m_.PROBE_UNKNOWN_ACTION()
            }) > "u") throw new Error(Bi(13))
    })
}

