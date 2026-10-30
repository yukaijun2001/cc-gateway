function kZ({
    session: e,
    busy: t,
    onRestart: r,
    onRemove: s
}) {
    const i = e.bootstrapUsage;
    return n.jsxs("div", {
        className: "rounded border border-[var(--rule)] p-2 mb-2",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2 mb-1.5",
            children: [n.jsx("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)] border border-[var(--rule)] rounded w-[18px] h-[18px] flex items-center justify-center bg-[var(--surface)] shrink-0",
                children: e.index
            }), n.jsx(he, {
                tone: jZ[e.state] ?? "mute",
                children: e.state
            }), n.jsx("button", {
                type: "button",
                title: "点击复制完整 sessionId",
                onClick: () => {
                    var a;
                    return void((a = navigator.clipboard) == null ? void 0 : a.writeText(e.gatewaySessionId))
                },
                className: "font-mono text-[11px] text-[var(--ink-2)] flex-1 truncate text-left hover:text-[var(--ink)]",
                children: KF(e.gatewaySessionId)
            }), n.jsx(F, {
                variant: "ghost",
                size: "sm",
                disabled: t,
                onClick: r,
                children: "重启"
            }), n.jsx(F, {
                variant: "ghost",
                size: "sm",
                disabled: t,
                onClick: s,
                children: "删除"
            })]
        }), n.jsxs("div", {
            className: "grid grid-cols-4 gap-x-3 gap-y-0.5 font-mono text-[10px] text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: ["pid ", e.pid ?? "—"]
            }), n.jsx("span", {
                children: e.alive ? "alive" : "dead"
            }), n.jsxs("span", {
                children: ["gen ", e.generation]
            }), n.jsxs("span", {
                children: ["srv :", e.serverPort ?? "—"]
            })]
        }), e.workdir && n.jsx("div", {
            className: "font-mono text-[10px] text-[var(--ink-3)] truncate mt-0.5",
            children: e.workdir
        }), i && n.jsxs("div", {
            className: "font-mono text-[10px] text-[var(--ink-3)] mt-0.5",
            children: ["bootstrap: ", i.model, " · in ", i.inputTokens, " / out ", i.outputTokens, " ", "· cache ", i.cacheReadInputTokens, "r/", i.cacheCreationInputTokens, "w", " ", "· 尝试 ", i.sdkAttempts]
        }), e.lastError && n.jsxs("div", {
            className: "text-[10px] text-[var(--err)] mt-1 break-all",
            children: [e.lastError.code, ": ", e.lastError.message]
        })]
    })
}

