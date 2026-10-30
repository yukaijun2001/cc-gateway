function XB({
    name: e,
    type: t,
    size: r = 28
}) {
    const s = (e.charAt(0) || "?").toUpperCase();
    return n.jsx("div", {
        className: "flex items-center justify-center text-white font-semibold rounded-[8px] shrink-0 select-none",
        style: {
            width: r,
            height: r,
            fontSize: r * .45,
            background: LV(t)
        },
        children: s
    })
}

function tF(e, t) {
    return e >= 90 ? "var(--err)" : e >= 70 ? "var(--warn)" : t
}

