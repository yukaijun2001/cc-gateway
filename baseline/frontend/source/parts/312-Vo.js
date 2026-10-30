function Vo({
    label: e,
    children: t,
    onClick: r,
    disabled: s,
    danger: i = !1
}) {
    return n.jsx(Ck, {
        content: e,
        children: n.jsx("button", {
            type: "button",
            "aria-label": e,
            disabled: s,
            onClick: r,
            className: `grid size-8 shrink-0 place-items-center rounded-[4px] border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${i?"border-transparent text-[var(--err)] hover:border-[var(--err)] hover:bg-[var(--err-weak)]":"border-transparent text-[var(--ink-2)] hover:border-[var(--rule)] hover:bg-[var(--rule-2)] hover:text-[var(--ink)]"}`,
            children: t
        })
    })
}

