function _f({
    usage: e,
    model: t,
    generatedAt: r
}) {
    return n.jsxs("div", {
        className: "min-w-[130px] space-y-1 font-mono tabular-nums",
        title: K4(r),
        children: [n.jsxs("div", {
            className: "text-[12px] text-[var(--ink)]",
            children: [pl(e == null ? void 0 : e.today[t]), n.jsx("span", {
                className: "ml-1 text-[10px] text-[var(--ink-3)]",
                children: "今日"
            })]
        }), e && n.jsxs("div", {
            className: "text-[10px] text-[var(--ink-3)] space-y-0.5",
            children: [n.jsxs("div", {
                children: ["5h ", pl(e.five_hour[t])]
            }), n.jsxs("div", {
                children: ["7d ", pl(e.seven_day[t]), " · 30d ", pl(e.thirty_day[t])]
            })]
        })]
    })
}

