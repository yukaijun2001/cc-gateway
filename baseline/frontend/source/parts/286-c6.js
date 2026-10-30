function c6({
    row: e,
    compact: t = !1
}) {
    const r = e.usage_windows,
        s = r ? v0(r.cost_5h, r.req_5h) : "未加载",
        i = r ? v0(r.cost_7d, r.req_7d) : "未加载",
        a = r ? v0(r.cost_30d, r.req_30d) : "未加载",
        o = r ? `5h: ${s}, ${Math.max(0,r.tokens_5h??0).toLocaleString()} token
7d: ${i}, ${Math.max(0,r.tokens_7d??0).toLocaleString()} token
30d: ${a}, ${Math.max(0,r.tokens_30d??0).toLocaleString()} token` : void 0;
    return n.jsxs("div", {
        title: o,
        className: t ? "flex flex-col gap-0.5 font-mono text-[10px] leading-4 text-[var(--ink-3)] tabular-nums" : "grid grid-cols-3 gap-2 rounded-md bg-[var(--mute-bg)] px-2 py-1.5 font-mono text-[10px] text-[var(--ink-3)] tabular-nums",
        children: [n.jsxs("span", {
            className: "truncate",
            children: [n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: "5h"
            }), " ", s]
        }), n.jsxs("span", {
            className: "truncate",
            children: [n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: "7d"
            }), " ", i]
        }), n.jsxs("span", {
            className: "truncate",
            children: [n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: "30d"
            }), " ", a]
        })]
    })
}

