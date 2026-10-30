function Aee({
    open: e,
    selectedRows: t,
    authKind: r,
    backend: s,
    provider: i,
    policy: a,
    options: o,
    busy: u,
    onPolicyChange: d,
    onOptionsChange: h,
    onClose: m,
    onSave: x,
    groups: g,
    groupOverride: B,
    groupIds: _,
    groupSelectionRequired: b,
    groupError: y,
    vendorLimited: j,
    onGroupOverrideChange: k,
    onToggleGroup: D
}) {
    const O = new Set(t.map(N => `${N.auth_kind??"oauth"}:${Gi(N.inference_backend)}`));
    return n.jsx(ir, {
        open: e,
        title: "统一覆盖策略",
        size: "lg",
        onClose: m,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                onClick: m,
                disabled: u,
                children: "取消"
            }), n.jsxs(F, {
                variant: "primary",
                onClick: x,
                disabled: u || t.length === 0 || !j && !!Ed(o.clean.systemRewriteRules),
                children: ["覆盖 ", t.length, " 个账号"]
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4",
            children: [j ? n.jsxs("section", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between gap-3",
                    children: [n.jsx("h3", {
                        className: "font-serif text-[18px] text-[var(--ink)]",
                        children: "策略"
                    }), n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                        children: "仅可调整 RPM、TPM、并发与最大会话"
                    })]
                }), n.jsxs("div", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: ["已选 ", t.length, " 个 · 类型 ", Array.from(O).join(" / ") || "-"]
                }), n.jsx(hx, {
                    value: a,
                    onChange: d,
                    backend: s,
                    provider: i,
                    vendorLimited: j
                })]
            }) : n.jsxs(n.Fragment, {
                children: [n.jsxs("div", {
                    className: "border border-[var(--warn)] bg-[color-mix(in_srgb,var(--warn)_8%,transparent)] p-3 rounded text-[12px] text-[var(--ink)] leading-relaxed",
                    children: ["将以当前表单的账号池参数和完整请求兼容参数覆盖全部选中账号。初始值来自第一条选中账号；OAuth / API Key 及 Native / Docker 均需按类型分开操作。", n.jsxs("div", {
                        className: "font-mono text-[11px] text-[var(--ink-3)] mt-1",
                        children: ["已选 ", t.length, " 个 · 类型 ", Array.from(O).join(" / ") || "-"]
                    })]
                }), n.jsxs("section", {
                    className: "space-y-3",
                    children: [n.jsxs("div", {
                        children: [n.jsx("h3", {
                            className: "text-[12px] font-medium text-[var(--ink)]",
                            children: "账号池参数"
                        }), n.jsx("p", {
                            className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                            children: "与策略模板一致：账号类型、权重、RPM、TPM、并发、会话、冷却、重试和日配额"
                        })]
                    }), n.jsx(hx, {
                        value: a,
                        onChange: d,
                        backend: s,
                        provider: i
                    })]
                })]
            }), !j && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-3",
                children: [n.jsxs("label", {
                    className: "flex items-center gap-2 cursor-pointer",
                    children: [n.jsx(bt, {
                        checked: B,
                        onChange: N => k(N.target.checked)
                    }), n.jsxs("span", {
                        className: "text-[12px] text-[var(--ink)]",
                        children: ["同时覆盖分组到选中账号", b ? " *" : ""]
                    })]
                }), B && n.jsxs("div", {
                    className: "mt-2",
                    children: [n.jsx("div", {
                        className: "border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]",
                        children: g.length === 0 ? n.jsx("div", {
                            className: "text-[11px] text-[var(--ink-3)] px-1 py-1",
                            children: "暂无可选分组。"
                        }) : g.map(N => n.jsxs("label", {
                            className: "flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded",
                            children: [n.jsx(bt, {
                                checked: _.includes(N.id),
                                onChange: () => D(N.id)
                            }), n.jsx("span", {
                                className: "text-[12px] text-[var(--ink)]",
                                children: N.name
                            })]
                        }, N.id))
                    }), n.jsx("div", {
                        className: `mt-1 text-[11px] ${y?"text-[var(--err)]":"text-[var(--ink-3)]"}`,
                        children: y || (b ? "供应商账号至少需要绑定一个分组" : "未勾选任何分组 = 移入共享池（清空分组）")
                    })]
                })]
            }), !j && n.jsxs("section", {
                className: "space-y-3 border-t border-[var(--rule)] pt-3",
                children: [n.jsxs("div", {
                    children: [n.jsx("h3", {
                        className: "text-[12px] font-medium text-[var(--ink)]",
                        children: "请求兼容参数"
                    }), n.jsx("p", {
                        className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                        children: "入站校验、请求清洗、身份覆盖、提示词环境、事件和计费补偿"
                    })]
                }), n.jsx(Pf, {
                    authKind: r,
                    provider: i,
                    value: o,
                    onChange: h
                })]
            })]
        })
    })
}

