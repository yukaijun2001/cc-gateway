function TI({
    page: e,
    count: t,
    size: r,
    loading: s,
    onChange: i
}) {
    const a = Math.max(1, Math.ceil(t / r));
    return n.jsxs("div", {
        className: "flex items-center justify-end gap-3 border-t border-[var(--rule)] px-4 py-2 text-xs",
        children: [n.jsxs("span", {
            children: ["共 ", cd(t), " 条 · 第 ", e, " / ", a, " 页"]
        }), n.jsx(F, {
            size: "sm",
            disabled: s || e <= 1,
            onClick: () => i(e - 1),
            children: "上一页"
        }), n.jsx(F, {
            size: "sm",
            disabled: s || e >= a,
            onClick: () => i(e + 1),
            children: "下一页"
        })]
    })
}

