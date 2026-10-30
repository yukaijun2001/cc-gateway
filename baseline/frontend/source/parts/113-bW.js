function bW(e) {
    return e === "active" ? n.jsx(he, {
        tone: "ok",
        children: "启用"
    }) : e === "disabled" ? n.jsx(he, {
        tone: "mute",
        children: "已禁用"
    }) : e === "pending" ? n.jsx(he, {
        tone: "warn",
        children: "待审核"
    }) : e === "suspended" ? n.jsx(he, {
        tone: "err",
        children: "已暂停"
    }) : n.jsx(he, {
        tone: "mute",
        children: e
    })
}

function CW({
    preview: e
}) {
    return n.jsx("code", {
        className: "font-mono text-[12px] text-[var(--ink-2)]",
        title: "完整令牌只在创建或轮换时显示一次；丢失请轮换",
        children: e || "—"
    })
}

