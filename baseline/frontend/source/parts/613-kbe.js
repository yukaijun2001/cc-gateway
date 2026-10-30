function kbe() {
    const {
        user: e,
        loading: t
    } = Or();
    return t ? n.jsx("div", {
        className: "flex items-center justify-center h-screen text-[13px] text-[var(--mute)]",
        children: "Loading…"
    }) : e ? n.jsx(mc, {}) : n.jsx(Ma, {
        to: "/auth",
        replace: !0
    })
}

