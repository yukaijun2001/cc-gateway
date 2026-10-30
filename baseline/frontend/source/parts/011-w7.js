function w7(e, t, r, s = {}) {
    let {
        window: i = document.defaultView,
        v5Compat: a = !1
    } = s, o = i.history, u = "POP", d = null, h = m();
    h == null && (h = 0, o.replaceState({
        ...o.state,
        idx: h
    }, ""));

    function m() {
        return (o.state || {
            idx: null
        }).idx
    }

    function x() {
        u = "POP";
        let y = m(),
            j = y == null ? null : y - h;
        h = y, d && d({
            action: u,
            location: b.location,
            delta: j
        })
    }

    function g(y, j) {
        u = "PUSH";
        let k = VO(y) ? y : Yw(b.location, y, j);
        h = m() + 1;
        let D = YO(k, h),
            O = b.createHref(k.unstable_mask || k);
        try {
            o.pushState(D, "", O)
        } catch (N) {
            if (N instanceof DOMException && N.name === "DataCloneError") throw N;
            i.location.assign(O)
        }
        a && d && d({
            action: u,
            location: b.location,
            delta: 1
        })
    }

    function B(y, j) {
        u = "REPLACE";
        let k = VO(y) ? y : Yw(b.location, y, j);
        h = m();
        let D = YO(k, h),
            O = b.createHref(k.unstable_mask || k);
        o.replaceState(D, "", O), a && d && d({
            action: u,
            location: b.location,
            delta: 0
        })
    }

    function _(y) {
        return j7(y)
    }
    let b = {
        get action() {
            return u
        },
        get location() {
            return e(i, o)
        },
        listen(y) {
            if (d) throw new Error("A history only accepts one active listener");
            return i.addEventListener(JO, x), d = y, () => {
                i.removeEventListener(JO, x), d = null
            }
        },
        createHref(y) {
            return t(i, y)
        },
        createURL: _,
        encodeLocation(y) {
            let j = _(y);
            return {
                pathname: j.pathname,
                search: j.search,
                hash: j.hash
            }
        },
        push: g,
        replace: B,
        go(y) {
            return o.go(y)
        }
    };
    return b
}

function j7(e, t = !1) {
    let r = "http://localhost";
    typeof window < "u" && (r = window.location.origin !== "null" ? window.location.origin : window.location.href), Gn(r, "No window.location.(origin|href) available to create URL");
    let s = typeof e == "string" ? e : lx(e);
    return s = s.replace(/ $/, "%20"), !t && s.startsWith("//") && (s = r + s), new URL(s, r)
}

function FI(e, t, r = "/") {
    return S7(e, t, r, !1)
}

