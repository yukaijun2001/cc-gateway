function f0({
    planType: e,
    subtype: t
}) {
    if (!e) return null;
    if (e === "quota") return n.jsx("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-blue)]/10 text-[var(--color-blue)]",
        children: "按量"
    });
    const r = t && eJ[t] || "订阅";
    return n.jsx("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-purple)]/10 text-[var(--color-purple)]",
        children: r
    })
}

