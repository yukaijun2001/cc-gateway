function WW({
    plan: e,
    recommended: t,
    onBuy: r
}) {
    const s = zW.map(i => ({
        label: i.label,
        cadence: i.cadence,
        value: GW(e[i.key])
    })).filter(i => i.value !== null && i.value > 0);
    return n.jsxs("div", {
        className: `border bg-[var(--surface)] rounded p-5 flex flex-col ${t?"border-[var(--accent)]":"border-[var(--rule)]"}`,
        children: [n.jsxs("div", {
            className: "flex items-center justify-between gap-2",
            children: [n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [n.jsx(qB, {
                    children: "pool · 订阅"
                }), t && n.jsx(KB, {
                    tone: "accent",
                    children: "推荐"
                })]
            }), e.subtype && n.jsx(KB, {
                tone: "mute",
                children: HW[e.subtype] ?? e.subtype
            })]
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
            }), n.jsx("span", {
                className: "text-[12px] font-mono text-[var(--ink-3)]",
                children: UW[e.subtype ?? ""] ?? ""
            })]
        }), e.description && n.jsx("p", {
            className: "mt-3 text-[12px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), s.length > 0 ? n.jsxs("div", {
            className: "mt-4 pt-3 border-t border-[var(--rule)] space-y-1",
            children: [n.jsx("div", {
                className: "text-[10px] uppercase tracking-[0.12em] font-mono text-[var(--ink-3)] mb-1.5",
                children: "用量上限"
            }), s.map(i => n.jsxs("div", {
                className: "text-[11px]",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between",
                    children: [n.jsx("span", {
                        className: "font-mono text-[var(--ink-3)]",
                        children: i.label
                    }), n.jsxs("span", {
                        className: "font-mono tabular-nums text-[var(--ink)]",
                        children: ["$", i.value.toFixed(2)]
                    })]
                }), n.jsx("div", {
                    className: "text-[10px] font-mono text-[var(--ink-3)] mt-0.5",
                    children: i.cadence
                })]
            }, i.label))]
        }) : n.jsx("div", {
            className: "mt-4 pt-3 border-t border-[var(--rule)] text-[11px] font-mono text-[var(--ink-3)]",
            children: "未设置用量上限"
        }), e.features && e.features.length > 0 && n.jsx("div", {
            className: "mt-3 flex flex-wrap gap-1",
            children: e.features.map((i, a) => n.jsx("span", {
                className: "px-1.5 py-[1px] border border-[var(--rule)] text-[10px] font-mono text-[var(--ink-2)] rounded-sm",
                children: i
            }, a))
        }), n.jsxs("div", {
            className: "mt-3 pt-3 border-t border-[var(--rule)] flex items-baseline justify-between text-[11px]",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink-3)]",
                children: "有效期"
            }), n.jsx("span", {
                className: "font-mono tabular-nums text-[var(--ink)]",
                children: e.duration_days != null && e.duration_days > 0 ? `${e.duration_days} 天` : "永久"
            })]
        }), e.max_concurrent != null && e.max_concurrent > 1 && n.jsxs("div", {
            className: "flex items-baseline justify-between text-[11px]",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink-3)]",
                children: "并发数"
            }), n.jsx("span", {
                className: "font-mono tabular-nums text-[var(--ink)]",
                children: e.max_concurrent
            })]
        }), n.jsx("div", {
            className: "flex-1"
        }), n.jsx("button", {
            onClick: r,
            className: `mt-4 w-full py-2 text-[12px] font-mono uppercase tracking-[0.08em] rounded-sm border ${t?"border-[var(--accent)] bg-[var(--accent)] text-[var(--surface)] hover:opacity-90":"border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)]"}`,
            children: "立即购买 →"
        })]
    })
}
const u0 = {
    pool: null,
    quota: null,
    consumption_order: "pool_first"
};

