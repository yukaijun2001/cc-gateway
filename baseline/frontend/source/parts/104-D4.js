function D4({
    value: e
}) {
    if (!e || typeof e != "object" || Array.isArray(e)) return null;
    const t = e,
        r = t.event_counts && typeof t.event_counts == "object" && !Array.isArray(t.event_counts) ? Object.entries(t.event_counts).filter(([, s]) => typeof s == "number").map(([s, i]) => `${s}: ${i}`).join(" · ") : "";
    return n.jsxs("div", {
        className: "mt-3 text-[11px] text-[var(--ink-2)] space-y-1",
        children: [n.jsxs("div", {
            className: "font-medium",
            children: ["首 token 等待：", dW[String(t.phase)] ?? "阶段未知"]
        }), n.jsxs("div", {
            children: ["上游状态 ", typeof t.upstream_status == "number" ? t.upstream_status : "未收到", " · 响应头 ", Sh(t.header_ms), " · 首字节 ", Sh(t.first_wire_byte_ms), " · 首事件 ", Sh(t.first_event_ms)]
        }), n.jsxs("div", {
            children: ["本次尝试 ", Sh(t.attempt_elapsed_ms), " · 整次请求 ", Sh(t.request_elapsed_ms), " · 剩余预算 ", Sh(t.remaining_budget_ms)]
        }), r && n.jsx("div", {
            className: "font-mono break-all",
            children: r
        })]
    })
}
const hW = 9;

function tf(e) {
    return e == null ? "-" : `${e.toLocaleString()} ms`
}
const fW = new Set(["failed", "upstream_error", "adapter_error"]);

