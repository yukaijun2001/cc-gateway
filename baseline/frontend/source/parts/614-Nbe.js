function Nbe() {
    const {
        user: e,
        loading: t
    } = Or();
    return t ? n.jsx("div", {
        className: "flex items-center justify-center h-screen text-[13px] text-[var(--mute)]",
        children: "Loading…"
    }) : e ? n.jsx(Ma, {
        to: "/",
        replace: !0
    }) : n.jsx(mc, {})
}

function Ebe() {
    const {
        user: e
    } = Or();
    return yl(e) ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/",
        replace: !0
    })
}

function Dbe() {
    const {
        user: e
    } = Or();
    return wk(e) ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/admin/accounts",
        replace: !0
    })
}

function Obe() {
    const {
        user: e
    } = Or();
    return fy(e) ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/",
        replace: !0
    })
}

function Abe() {
    const {
        user: e
    } = Or();
    return Y9(e) ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/",
        replace: !0
    })
}

function Tbe() {
    const {
        user: e
    } = Or();
    return !yl(e) && !si(e) ? n.jsx(Ma, {
        to: "/",
        replace: !0
    }) : n.jsx(mc, {})
}

