function Mee({
    row: e,
    policyVisible: t
}) {
    var u, d;
    const r = ((u = e.stats.session_slots) == null ? void 0 : u.used) ?? e.stats.active_sessions ?? 0,
        s = ((d = e.stats.session_slots) == null ? void 0 : d.max) ?? e.max_sessions ?? 0,
        i = e.stats.disguise,
        a = Gi(e.inference_backend) === "docker",
        o = J4(r, s, t) ?? {
            text: `${r}/—`,
            tone: "mute"
        };
    return n.jsxs("div", {
        className: "flex items-center justify-between gap-2 text-[11px]",
        children: [n.jsxs("span", {
            className: "inline-flex items-center gap-1.5 text-[var(--ink-3)]",
            children: [n.jsx("span", {
                className: "font-mono uppercase tracking-wider text-[10px]",
                children: "Slots"
            }), n.jsx("span", {
                className: "w-1.5 h-1.5 rounded-full shrink-0",
                style: {
                    background: `var(--${o.tone})`
                }
            }), n.jsx("span", {
                className: "font-mono tabular-nums text-[var(--ink-2)]",
                children: o.text
            })]
        }), n.jsxs("span", {
            className: "inline-flex items-center gap-1.5 text-[var(--ink-3)]",
            children: [n.jsx("span", {
                className: "font-mono uppercase tracking-wider text-[10px]",
                children: a ? "Runtime" : "CC"
            }), a ? n.jsx("span", {
                className: "font-mono text-[var(--ink-2)]",
                children: "Docker"
            }) : i != null && i.learned ? n.jsxs(n.Fragment, {
                children: [n.jsx("span", {
                    className: "w-1.5 h-1.5 rounded-full shrink-0",
                    style: {
                        background: "var(--ok)"
                    }
                }), n.jsxs("span", {
                    className: "font-mono tabular-nums text-[var(--ink-2)]",
                    children: [i.tools_count, " tools"]
                })]
            }) : n.jsxs(n.Fragment, {
                children: [n.jsx("span", {
                    className: "w-1.5 h-1.5 rounded-full shrink-0",
                    style: {
                        background: "var(--ink-3)"
                    }
                }), n.jsx("span", {
                    className: "font-mono text-[var(--ink-3)]",
                    children: "未学"
                })]
            })]
        })]
    })
}
const ep = e => e ? new Date(e).toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour12: !1
}) : "—";

