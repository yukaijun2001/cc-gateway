function fu({
    value: e
}) {
    const t = k6(e),
        r = t.length > sre,
        [s, i] = p.useState(!r);
    return p.useEffect(() => {
        i(!r)
    }, [t, r]), t ? r && !s ? n.jsxs("div", {
        className: "flex flex-col gap-2",
        children: [n.jsxs("div", {
            className: "text-[12px] text-[var(--ink-3)]",
            children: ["内容较大（", t.length.toLocaleString(), " 字符），默认已折叠。"]
        }), n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: () => i(!0),
            children: "点击展开"
        })]
    }) : n.jsx("pre", {
        className: "font-mono text-[11px] bg-[var(--rule-2)] rounded p-3 whitespace-pre-wrap break-all overflow-auto text-[var(--ink)] h-full min-h-0",
        children: t
    }) : n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)]",
        children: "暂无数据"
    })
}

