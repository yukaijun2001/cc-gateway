function aW(e) {
    const {
        quota: t,
        highlight: r,
        compact: s,
        onRecharge: i
    } = e;
    if (!t) return n.jsxs("div", {
        className: "border border-dashed border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]",
        children: [n.jsx(GB, {
            children: "按量 · quota"
        }), n.jsxs("div", {
            className: "flex-1 flex flex-col justify-center",
            children: [n.jsx("div", {
                className: "font-serif text-[22px] text-[var(--ink-3)] leading-tight",
                children: "未充值"
            }), n.jsx("div", {
                className: "text-[12px] text-[var(--ink-3)] mt-2 leading-relaxed",
                children: "充值后作为兜底余额使用, 不过期"
            })]
        }), n.jsx("button", {
            type: "button",
            onClick: i,
            className: "self-start px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm",
            children: "充值 →"
        })]
    });
    const o = t.balance < 0 ? "var(--err)" : "var(--ink)";
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded p-4 flex flex-col gap-3 min-h-[150px]",
        style: {
            background: r ? "transparent" : "var(--rule-2)"
        },
        children: [n.jsxs("div", {
            className: "flex items-center justify-between gap-2",
            children: [n.jsx(GB, {
                children: "按量 · quota"
            }), r ? n.jsx(ef, {
                tone: "ok",
                children: "使用中"
            }) : n.jsx(ef, {
                tone: "mute",
                children: "备用"
            })]
        }), n.jsxs("div", {
            children: [n.jsx("div", {
                className: `font-serif tabular-nums leading-none ${s?"text-[32px]":"text-[40px]"}`,
                style: {
                    color: o
                },
                children: aj(t.balance)
            }), n.jsx("div", {
                className: "text-[12px] text-[var(--ink-2)] mt-1.5",
                children: t.plan_name
            }), n.jsx("div", {
                className: "text-[11px] font-mono text-[var(--ink-3)] mt-0.5",
                children: "永久 · 不过期"
            })]
        }), n.jsx("button", {
            type: "button",
            onClick: i,
            className: "self-start text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--accent)] hover:underline",
            children: "充值 / 升级 →"
        })]
    })
}

