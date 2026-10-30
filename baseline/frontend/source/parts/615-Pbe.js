function Pbe() {
    const {
        user: e
    } = Or();
    return si(e) ? n.jsx(Ma, {
        to: "/admin/accounts",
        replace: !0
    }) : X9(e) ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/auth",
        replace: !0
    })
}

