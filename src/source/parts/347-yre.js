function yre({
    inbound: e,
    outbound: t
}) {
    const r = e === t,
        [s, i] = p.useState(!1);
    return p.useEffect(() => {
        i(!1)
    }, [e, t]), r && !s ? n.jsxs("div", {
        className: "flex flex-col gap-2",
        children: [n.jsx("div", {
            className: "text-[12px] text-[var(--ink-3)]",
            children: "与入站相同"
        }), n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: () => i(!0),
            children: "仍然显示"
        })]
    }) : n.jsx(fu, {
        value: t
    })
}

