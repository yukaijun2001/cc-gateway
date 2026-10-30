function KW({
    plan: e,
    recommended: t,
    onBuy: r
}) {
    return n.jsxs("div", {
        className: `border bg-[var(--surface)] rounded p-5 flex flex-col min-w-[200px] flex-shrink-0 ${t?"border-[var(--accent)]":"border-[var(--rule)]"}`,
        children: [n.jsx("div", {
            className: "flex items-center justify-between gap-2",
            children: n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [n.jsx(qB, {
                    children: "quota · 按量"
                }), t && n.jsx(KB, {
                    tone: "accent",
                    children: "推荐"
                })]
            })
        }), n.jsx("div", {
            className: "mt-2 font-serif text-[22px] text-[var(--ink)]",
            children: e.name
        }), n.jsxs("div", {
            className: "mt-4 flex items-baseline gap-1",
            children: [n.jsx("span", {
                className: "text-[12px] font-mono text-[var(--ink-3)]",
                children: "¥"
            }), n.jsx("span", {
                className: "font-serif text-[36px] text-[var(--ink)] tabular-nums leading-none",
                children: parseFloat(e.price).toFixed(0)
            })]
        }), e.quota_amount && parseFloat(e.quota_amount) > 0 && n.jsxs("div", {
            className: "mt-3 flex items-baseline justify-between pt-3 border-t border-[var(--rule)]",
            children: [n.jsx("span", {
                className: "text-[11px] text-[var(--ink-3)] font-mono",
                children: "可用额度"
            }), n.jsxs("span", {
                className: "text-[13px] font-mono tabular-nums text-[var(--ink)]",
                children: ["$", parseFloat(e.quota_amount).toFixed(2)]
            })]
        }), e.description && n.jsx("p", {
            className: "mt-3 text-[12px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), n.jsx("div", {
            className: "flex-1"
        }), n.jsx("button", {
            onClick: r,
            className: `mt-4 w-full py-2 text-[12px] font-mono uppercase tracking-[0.08em] rounded-sm border ${t?"border-[var(--accent)] bg-[var(--accent)] text-[var(--surface)] hover:opacity-90":"border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)]"}`,
            children: "购买 →"
        })]
    })
}

