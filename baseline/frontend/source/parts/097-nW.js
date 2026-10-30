function nW(e) {
    const {
        pool: t,
        poolUsable: r,
        poolExpired: s,
        poolExpiringSoon: i,
        compact: a,
        onSubscribe: o
    } = e;
    if (!t) return n.jsxs("div", {
        className: "border border-dashed border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]",
        children: [n.jsx(GB, {
            children: "订阅 · pool"
        }), n.jsxs("div", {
            className: "flex-1 flex flex-col justify-center",
            children: [n.jsx("div", {
                className: "font-serif text-[22px] text-[var(--ink-3)] leading-tight",
                children: "未订阅"
            }), n.jsx("div", {
                className: "text-[12px] text-[var(--ink-3)] mt-2 leading-relaxed",
                children: "订阅共享账号可获得 4 窗口固定额度, 优先于 quota 扣费"
            })]
        }), n.jsx("button", {
            type: "button",
            onClick: o,
            className: "self-start px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm",
            children: "订阅 →"
        })]
    });
    const u = t.caps,
        d = u ? Object.entries(u).filter(([, m]) => m !== null) : [],
        h = d.find(([, m]) => m.used >= m.limit);
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]",
        style: {
            background: r ? "transparent" : "var(--rule-2)"
        },
        children: [n.jsxs("div", {
            className: "flex items-center justify-between gap-2",
            children: [n.jsx(GB, {
                children: "订阅 · pool"
            }), n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [r ? n.jsx(ef, {
                    tone: "ok",
                    children: "使用中"
                }) : n.jsx(ef, {
                    tone: "mute",
                    children: "闲置"
                }), i && n.jsx(ef, {
                    tone: "warn",
                    children: "即将到期"
                }), s && n.jsx(ef, {
                    tone: "mute",
                    children: "已过期"
                })]
            })]
        }), n.jsxs("div", {
            className: "flex items-baseline gap-2 flex-wrap",
            children: [n.jsx("span", {
                className: `font-serif leading-none ${a?"text-[22px]":"text-[26px]"} text-[var(--ink)]`,
                children: t.plan_name
            }), t.expires_at && n.jsxs("span", {
                className: "text-[11px] font-mono text-[var(--ink-3)]",
                children: ["到期 ", eW(t.expires_at)]
            })]
        }), d.length > 0 ? n.jsx("div", {
            className: "space-y-2",
            children: d.map(([m, x]) => n.jsx(sW, {
                kind: m,
                limit: x.limit,
                used: x.used,
                windowStart: x.windowStart ?? null
            }, m))
        }) : n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "此套餐未设置用量上限"
        }), !r && h && n.jsxs("div", {
            className: "text-[11px] text-[var(--err)] font-mono",
            children: [E4[h[0]], "用量已达上限, 将改扣 quota"]
        })]
    })
}

