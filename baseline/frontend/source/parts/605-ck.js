function ck({
    counts: e
}) {
    return e ? n.jsxs("div", {
        className: "min-w-[170px] space-y-1 text-[12px] font-mono tabular-nums",
        children: [n.jsxs("div", {
            children: ["自身 ", e.self_created.toLocaleString(), " · 子账号 ", e.children_created.toLocaleString()]
        }), n.jsxs("div", {
            children: ["合计 ", e.total_created.toLocaleString()]
        }), e.unknown_current > 0 && n.jsxs("div", {
            className: "text-[11px] text-[var(--warn)]",
            children: ["当前名下历史归属未知 ", e.unknown_current.toLocaleString()]
        }), e.parent_unknown > 0 && n.jsxs("div", {
            className: "text-[11px] text-[var(--warn)]",
            children: ["母账号归属待核实 ", e.parent_unknown.toLocaleString()]
        })]
    }) : n.jsx("span", {
        className: "text-[var(--ink-3)]",
        children: "—"
    })
}
const vB = ["hidden", "view", "edit"];

function hbe(e) {
    return e ?? "inherit"
}

