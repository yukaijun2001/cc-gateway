function id({
    notice: e,
    onClose: t
}) {
    return e ? n.jsxs("div", {
        className: "flex items-center gap-3 border px-3 py-2.5 rounded text-[12px]",
        style: {
            borderColor: e.tone === "err" ? "var(--err)" : "var(--ok)",
            color: e.tone === "err" ? "var(--err)" : "var(--ok)"
        },
        children: [n.jsx("span", {
            className: "min-w-0 flex-1 break-all",
            children: e.message
        }), n.jsx("button", {
            onClick: t,
            className: "shrink-0 text-[var(--ink-3)] hover:text-[var(--ink)]",
            children: "×"
        })]
    }) : null
}

function hT(e) {
    return e ? e.changed ? "已替换" : "未变化" : "未返回摘要"
}

function zZ(e, t) {
    return zd(t, e === "api_key" ? VB : La)
}

