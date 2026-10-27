function KZ({
    data: e,
    templates: t,
    onClear: r,
    onBind: s,
    busy: i,
    notice: a,
    onNoticeClose: o
}) {
    const [u, d] = p.useState("");
    if (!e) return n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)]",
        children: "加载中…"
    });
    if (e.status === "no_identity") return n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)]",
        children: "账号未同步身份信息，无法启用伪装"
    });
    const h = e.status === "learned" && !!e.template_id,
        m = t ?? [],
        x = h ? m.find(B => B.id === e.template_id) : null,
        g = e.template_source ? Rk(e.template_source) : null;
    return n.jsxs("div", {
        className: "space-y-4 text-[12px]",
        children: [h ? n.jsxs("div", {
            className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-3 space-y-2",
            children: [n.jsxs("div", {
                className: "flex items-center gap-2 flex-wrap",
                children: [n.jsx("span", {
                    className: "font-medium text-[var(--ink)]",
                    children: e.template_name ?? (x == null ? void 0 : x.name) ?? "未命名"
                }), g && n.jsx(he, {
                    tone: g.tone,
                    children: g.label
                }), (x == null ? void 0 : x.is_default) && n.jsx(he, {
                    tone: "info",
                    children: "默认"
                })]
            }), e.template_description && n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: e.template_description
            }), n.jsxs("div", {
                className: "flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--ink-2)]",
                children: [e.source_ua && n.jsxs("span", {
                    children: ["UA: ", e.source_ua]
                }), e.learned_at && n.jsxs("span", {
                    children: ["学习于 ", fo(e.learned_at)]
                }), n.jsxs("span", {
                    children: ["工具 ", e.tools_count ?? 0]
                }), n.jsxs("span", {
                    children: ["system 块 ", e.system_blocks_count ?? 0]
                })]
            }), e.tool_names && e.tool_names.length > 0 && n.jsx("div", {
                className: "flex flex-wrap gap-1",
                children: e.tool_names.map(B => n.jsx("span", {
                    className: "font-mono text-[10px] bg-[var(--surface)] border border-[var(--rule)] px-1.5 py-0.5 rounded",
                    children: B
                }, B))
            })]
        }) : n.jsx("div", {
            className: "text-[12px]",
            style: {
                color: "var(--err)"
            },
            children: "尚未绑定模板 · 上游将拒绝转发（防止指纹泄漏），请立即手动绑定"
        }), n.jsxs("div", {
            children: [a && n.jsx("div", {
                className: "mb-2",
                children: n.jsx(id, {
                    notice: a,
                    onClose: o
                })
            }), n.jsx("div", {
                className: "text-[10px] font-semibold text-[var(--ink-3)] uppercase tracking-wider mb-1.5",
                children: h ? "切换为已存模板" : "绑定已存模板"
            }), t === null ? n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: "加载模板中…"
            }) : m.length === 0 ? n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: "暂无可用模板"
            }) : n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsxs("select", {
                    value: u,
                    onChange: B => d(B.target.value),
                    disabled: i,
                    className: "flex-1 h-8 px-2 border border-[var(--rule)] bg-[var(--surface)] text-[12px] rounded",
                    children: [n.jsx("option", {
                        value: "",
                        children: "选择模板…"
                    }), m.map(B => n.jsx("option", {
                        value: B.id,
                        disabled: B.id === e.template_id,
                        children: gy(B, e.template_id)
                    }, B.id))]
                }), n.jsx(F, {
                    variant: "primary",
                    size: "sm",
                    onClick: () => u && s(u),
                    disabled: i || !u || u === e.template_id,
                    children: "绑定"
                })]
            })]
        }), h && n.jsx("div", {
            children: n.jsx(F, {
                variant: "ghost",
                size: "sm",
                onClick: r,
                disabled: i,
                children: "解除绑定"
            })
        })]
    })
}

