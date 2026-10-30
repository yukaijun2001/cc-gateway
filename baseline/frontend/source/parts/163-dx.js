function dx({
    usage: e,
    generatedAt: t,
    onRefresh: r,
    loading: s = !1,
    error: i,
    message: a,
    scopeLabel: o
}) {
    return n.jsxs("div", {
        "data-model-usage-summary": !0,
        className: "overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]",
        children: [r && n.jsx(F, {
            type: "button",
            size: "sm",
            className: "m-3",
            disabled: s,
            "aria-busy": s,
            onClick: r,
            children: s ? "获取中…" : "获取 Opus / Fable 用量"
        }), i ? n.jsxs("p", {
            role: "alert",
            className: "px-4 pb-2 text-xs text-[var(--err)]",
            children: [i, t ? "，仍显示上次统计。" : ""]
        }) : a && n.jsx("p", {
            role: "status",
            className: "px-4 pb-2 text-xs text-[var(--ink-3)]",
            children: a
        }), n.jsx("div", {
            className: "grid grid-cols-2",
            children: ["opus", "fable"].map(u => n.jsxs("div", {
                className: "px-4 py-3 border-r last:border-r-0 border-[var(--rule)]",
                children: [n.jsxs("div", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: ["今日 ", u === "opus" ? "Opus" : "Fable", " 已用额度"]
                }), n.jsx("div", {
                    className: "mt-1 font-mono text-[22px] tabular-nums",
                    children: pl(e == null ? void 0 : e.today[u])
                }), n.jsxs("div", {
                    className: "mt-1 text-[10px] text-[var(--ink-3)]",
                    children: ["5h ", pl(e == null ? void 0 : e.five_hour[u]), " · 7d ", pl(e == null ? void 0 : e.seven_day[u]), " · 30d ", pl(e == null ? void 0 : e.thirty_day[u])]
                })]
            }, u))
        }), n.jsxs("p", {
            className: "px-4 pb-2 text-[10px] text-[var(--ink-3)]",
            children: ["账号消耗金额（缓存补偿前） · ", K4(t)]
        }), o && n.jsx("p", {
            className: "px-4 pb-2 text-[10px] text-[var(--ink-3)]",
            children: o
        })]
    })
}

