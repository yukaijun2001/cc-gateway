function ute() {
    const [e, t] = p.useState([]), [r, s] = p.useState([]), [i, a] = p.useState(!0), [o, u] = p.useState(!1), [d, h] = p.useState(null), [m, x] = p.useState(null), [g, B] = p.useState(!1), [_, b] = p.useState(null), y = p.useCallback(async () => {
        a(!0), b(null);
        try {
            const [S, E] = await Promise.all([Q("/admin/account-policy-templates"), Q("/admin/groups")]);
            t(S.items ?? []), s(E.items ?? [])
        } catch (S) {
            b(S instanceof Error ? S.message : "策略模板加载失败")
        } finally {
            a(!1)
        }
    }, []);
    p.useEffect(() => {
        y()
    }, [y]);
    const j = S => {
            x({
                id: S.id,
                name: S.name,
                description: S.description ?? "",
                group_ids: [...S.group_ids ?? []],
                policy: {
                    ...S.policy
                },
                account_options: zd(S.account_options)
            }), B(!1)
        },
        k = () => {
            x(ote()), B(!1)
        },
        D = async () => {
            if (m != null && m.name.trim()) {
                u(!0), b(null);
                try {
                    await Q(m.id ? `/admin/account-policy-templates/${m.id}` : "/admin/account-policy-templates", {
                        method: m.id ? "PATCH" : "POST",
                        body: JSON.stringify({
                            name: m.name.trim(),
                            description: m.description.trim() || null,
                            group_ids: m.group_ids,
                            policy: m.policy,
                            account_options: m.account_options
                        })
                    }), x(null), await y()
                } catch (S) {
                    b(S instanceof Error ? S.message : "策略模板保存失败")
                } finally {
                    u(!1)
                }
            }
        }, O = async S => {
            if (await At.confirm(`删除策略模板「${S.name}」？已创建账号不会受到影响。`, {
                    danger: !0
                })) try {
                await Q(`/admin/account-policy-templates/${S.id}`, {
                    method: "DELETE"
                }), await y()
            } catch (M) {
                b(M instanceof Error ? M.message : "策略模板删除失败")
            }
        }, N = async S => {
            if (!S.is_default) {
                h(S.id), b(null);
                try {
                    await Q(`/admin/account-policy-templates/${S.id}/set-default`, {
                        method: "POST"
                    }), await y()
                } catch (E) {
                    b(E instanceof Error ? E.message : "设置默认策略模板失败")
                } finally {
                    h(null)
                }
            }
        };
    return n.jsxs("div", {
        className: "mx-auto max-w-[1200px] space-y-6",
        children: [n.jsxs("header", {
            className: "flex flex-wrap items-start justify-between gap-3",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: "策略模板"
                }), n.jsx("p", {
                    className: "mt-1 text-[12px] text-[var(--ink-3)]",
                    children: "集中维护账号调度、速率、会话和冷却策略；默认模板会在新建账号时自动套用，仍可手动改选。"
                })]
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsxs(F, {
                    variant: "default",
                    onClick: () => void y(),
                    disabled: i,
                    children: [n.jsx(f6, {
                        size: 14
                    }), "刷新"]
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: k,
                    children: [n.jsx(a_, {
                        size: 14
                    }), "新增模板"]
                })]
            })]
        }), _ && n.jsx("div", {
            className: "rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: _
        }), n.jsx("div", {
            className: "overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)]",
            children: i ? n.jsx("div", {
                className: "grid h-40 place-items-center text-[12px] text-[var(--ink-3)]",
                children: "加载中…"
            }) : e.length === 0 ? n.jsx("div", {
                className: "grid h-40 place-items-center text-center text-[12px] text-[var(--ink-3)]",
                children: n.jsxs("div", {
                    children: [n.jsx("p", {
                        children: "暂无策略模板"
                    }), n.jsx("p", {
                        className: "mt-1 text-[10px]",
                        children: "新增后可在新建账号向导中选择。"
                    })]
                })
            }) : e.map(S => {
                var E;
                return n.jsxs("div", {
                    className: "flex flex-wrap items-center gap-3 border-t border-[var(--rule)] px-4 py-3 first:border-t-0",
                    children: [n.jsxs("div", {
                        className: "min-w-0 flex-1",
                        children: [n.jsxs("div", {
                            className: "flex items-center gap-2",
                            children: [n.jsx("span", {
                                className: "text-[13px] font-medium text-[var(--ink)]",
                                children: S.name
                            }), n.jsx(he, {
                                tone: "mute",
                                children: S.policy.account_type
                            }), S.is_default && n.jsx(he, {
                                tone: "accent",
                                children: "默认"
                            })]
                        }), S.description && n.jsx("p", {
                            className: "mt-1 text-[11px] text-[var(--ink-2)]",
                            children: S.description
                        }), n.jsx("p", {
                            className: "mt-1 font-mono text-[10px] text-[var(--ink-3)]",
                            children: cte(S.policy)
                        }), n.jsxs("p", {
                            className: "mt-1 text-[10px] text-[var(--ink-3)]",
                            children: [(E = S.group_ids) != null && E.length ? `${S.group_ids.length} 个账号组` : "共享账号池", " · 已保存请求兼容参数"]
                        })]
                    }), n.jsxs(F, {
                        variant: S.is_default ? "default" : "ghost",
                        disabled: S.is_default || d === S.id,
                        onClick: () => void N(S),
                        children: [n.jsx(Qee, {
                            size: 14
                        }), S.is_default ? "默认模板" : d === S.id ? "设置中…" : "设为默认"]
                    }), n.jsxs(F, {
                        variant: "ghost",
                        onClick: () => j(S),
                        children: [n.jsx(rte, {
                            size: 14
                        }), "编辑"]
                    }), n.jsxs(F, {
                        variant: "ghost",
                        className: "text-[var(--err)]",
                        onClick: () => void O(S),
                        children: [n.jsx(pd, {
                            size: 14
                        }), "删除"]
                    })]
                }, S.id)
            })
        }), n.jsx(ir, {
            open: !!m,
            onClose: () => !o && x(null),
            title: m != null && m.id ? "编辑策略模板" : "新增策略模板",
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: o,
                    onClick: () => x(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: o || !(m != null && m.name.trim()),
                    onClick: () => void D(),
                    children: o ? "保存中…" : "保存模板"
                })]
            }),
            children: m && n.jsxs("div", {
                className: "space-y-5",
                children: [n.jsxs("div", {
                    className: "grid gap-3 sm:grid-cols-2",
                    children: [n.jsx(te, {
                        label: "模板名称 *",
                        children: n.jsx(ge, {
                            value: m.name,
                            maxLength: 80,
                            onChange: S => x({
                                ...m,
                                name: S.target.value
                            }),
                            placeholder: "例如：Max 高吞吐"
                        })
                    }), n.jsx(te, {
                        label: "说明",
                        children: n.jsx(ge, {
                            value: m.description,
                            maxLength: 500,
                            onChange: S => x({
                                ...m,
                                description: S.target.value
                            }),
                            placeholder: "适用场景或使用约定"
                        })
                    })]
                }), n.jsxs("section", {
                    className: "space-y-4 border-t border-[var(--rule)] pt-4",
                    children: [n.jsxs("div", {
                        className: "grid grid-cols-[28px_minmax(0,1fr)] items-center gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-3",
                        children: [n.jsx("span", {
                            className: "grid size-7 place-items-center text-[var(--ink-3)]",
                            children: n.jsx(m6, {
                                size: 15
                            })
                        }), n.jsxs("span", {
                            children: [n.jsxs("span", {
                                className: "flex flex-wrap items-center gap-2",
                                children: [n.jsx("span", {
                                    className: "text-[12px] font-medium text-[var(--ink)]",
                                    children: "上号后的账号配置"
                                }), n.jsx(he, {
                                    tone: "mute",
                                    children: "仅写入新账号"
                                })]
                            }), n.jsx("span", {
                                className: "mt-1 block text-[10px] text-[var(--ink-3)]",
                                children: "与自动上号规则一致：账号组、账号池参数和请求兼容参数会一起保存并套用。"
                            })]
                        })]
                    }), n.jsxs("div", {
                        children: [n.jsx("h3", {
                            className: "text-[12px] font-medium text-[var(--ink)]",
                            children: "账号池参数"
                        }), n.jsx("p", {
                            className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                            children: "分组、权重、限流、并发、会话和冷却策略"
                        })]
                    }), n.jsx(te, {
                        label: "所属分组",
                        hint: "不勾选即进入共享池；可同时归入多个账号组",
                        children: r.length === 0 ? n.jsx("div", {
                            className: "rounded-[4px] border border-dashed border-[var(--rule)] px-3 py-3 text-[11px] text-[var(--ink-3)]",
                            children: "暂无可选账号组，套用后将进入共享池。"
                        }) : n.jsx("div", {
                            className: "flex flex-wrap gap-2 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] p-3",
                            children: r.map(S => n.jsx(bt, {
                                label: S.name,
                                checked: m.group_ids.includes(S.id),
                                onChange: E => x({
                                    ...m,
                                    group_ids: E.target.checked ? [...m.group_ids, S.id] : m.group_ids.filter(M => M !== S.id)
                                })
                            }, S.id))
                        })
                    }), n.jsx(hx, {
                        value: m.policy,
                        onChange: S => x({
                            ...m,
                            policy: S
                        })
                    }), n.jsxs("div", {
                        className: "border-t border-[var(--rule)] pt-4",
                        children: [n.jsxs("button", {
                            type: "button",
                            "aria-expanded": g,
                            onClick: () => B(S => !S),
                            className: "group flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                            children: [n.jsxs("span", {
                                children: [n.jsx("span", {
                                    className: "block text-[12px] font-medium text-[var(--ink)]",
                                    children: "请求兼容参数"
                                }), n.jsx("span", {
                                    className: "mt-0.5 block text-[10px] text-[var(--ink-3)]",
                                    children: "入站校验、请求清洗、身份覆盖、提示词环境、事件和计费补偿"
                                })]
                            }), n.jsxs("span", {
                                className: "flex items-center gap-1 font-mono text-[10px] text-[var(--ink-3)] group-hover:text-[var(--ink)]",
                                children: [g ? "收起设置" : "展开设置", g ? n.jsx(sS, {
                                    size: 16
                                }) : n.jsx(i_, {
                                    size: 16
                                })]
                            })]
                        }), g && n.jsx("div", {
                            className: "mt-4 border-l-2 border-[var(--rule)] pl-3",
                            children: n.jsx(Pf, {
                                authKind: "oauth",
                                value: m.account_options,
                                onChange: S => x({
                                    ...m,
                                    account_options: S
                                })
                            })
                        })]
                    })]
                })]
            })
        })]
    })
}
const eN = {
    account_type: "max",
    weight: 10,
    max_rpm: 60,
    max_tpm: 8e6,
    max_concurrent: 5,
    max_sessions: 10,
    session_ttl_seconds: 3600,
    cooldown_seconds: 60,
    max_retries: 2,
    max_daily_req: 0,
    max_daily_tok: 0,
    max_daily_cost: 0
};

function dte(e) {
    return !!e && typeof e == "object" && !Array.isArray(e)
}

function hte(e) {
    return zd(e)
}

