function wW(e) {
    var s;
    const t = e.ip_allowlist_mode ?? "off",
        r = ((s = e.allowed_ips) == null ? void 0 : s.length) ?? 0;
    return t === "enforce" ? n.jsxs(he, {
        tone: "ok",
        children: ["强制 · ", r]
    }) : t === "monitor" ? n.jsxs(he, {
        tone: "warn",
        children: ["观察 · ", r]
    }) : n.jsx("span", {
        className: "text-[var(--ink-3)]",
        children: "未开启"
    })
}

