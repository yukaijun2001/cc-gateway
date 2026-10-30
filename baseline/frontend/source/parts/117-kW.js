function kW({
    client: e,
    statusBusy: t,
    onEdit: r,
    onToggleStatus: s,
    onRotate: i,
    onDelete: a
}) {
    const o = e.status === "active" || e.status === "disabled",
        u = e.status === "disabled";
    return n.jsxs("div", {
        className: "flex items-center gap-1.5 justify-end",
        children: [n.jsx(F, {
            size: "sm",
            variant: "default",
            onClick: () => r(e),
            disabled: t,
            children: "编辑"
        }), o && n.jsx(F, {
            size: "sm",
            variant: "default",
            onClick: () => s(e),
            disabled: t,
            children: t ? "处理中…" : u ? "启用" : "禁用"
        }), n.jsx(F, {
            size: "sm",
            variant: "default",
            onClick: () => i(e),
            disabled: t || e.status === "suspended" || u,
            children: "轮换 key"
        }), n.jsx(F, {
            size: "sm",
            variant: "danger",
            onClick: () => a(e),
            disabled: t,
            children: "删除"
        })]
    })
}

