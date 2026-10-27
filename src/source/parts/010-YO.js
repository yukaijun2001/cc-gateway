function YO(e, t) {
    return {
        usr: e.state,
        key: e.key,
        idx: t,
        masked: e.unstable_mask ? {
            pathname: e.pathname,
            search: e.search,
            hash: e.hash
        } : void 0
    }
}

function Yw(e, t, r = null, s, i) {
    return {
        pathname: typeof e == "string" ? e : e.pathname,
        search: "",
        hash: "",
        ...typeof t == "string" ? Df(t) : t,
        state: r,
        key: t && t.key || s || C7(),
        unstable_mask: i
    }
}

function lx({
    pathname: e = "/",
    search: t = "",
    hash: r = ""
}) {
    return t && t !== "?" && (e += t.charAt(0) === "?" ? t : "?" + t), r && r !== "#" && (e += r.charAt(0) === "#" ? r : "#" + r), e
}

function Df(e) {
    let t = {};
    if (e) {
        let r = e.indexOf("#");
        r >= 0 && (t.hash = e.substring(r), e = e.substring(0, r));
        let s = e.indexOf("?");
        s >= 0 && (t.search = e.substring(s), e = e.substring(0, s)), e && (t.pathname = e)
    }
    return t
}

