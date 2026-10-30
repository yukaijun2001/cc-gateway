function _te({
    draft: e,
    tasks: t,
    templates: r,
    groups: s,
    proxies: i,
    workerEnabled: a,
    onChange: o,
    onPolicyChange: u,
    onGroupToggle: d,
    onDeleteTask: h,
    busy: m
}) {
    const [x, g] = p.useState(!1), [B, _] = p.useState(!1), b = p.useRef(null), y = mte(e), j = e.min_available_accounts.trim() !== "", k = e.min_rpm.trim() !== "", D = e.request_concurrency.trim() !== "", O = Number(j) + Number(k) + Number(D), N = e.condition_mode === "all" ? " 且 " : " 或 ", S = z => z === "lt" ? "<" : ">", E = [j ? `可用账号 ${S(e.available_accounts_operator)} ${e.min_available_accounts}` : "", k ? `全局 RPM ${S(e.rpm_operator)} ${e.min_rpm}` : "", D ? `全局并发 ${S(e.request_concurrency_operator)} ${e.request_concurrency}` : ""].filter(Boolean).join(N), M = O > 1 ? `当（${E}）且待上号队列 ≥ ${e.batch_size||"?"} 时，每次上号 ${e.batch_size||"?"} 个` : `当 ${E} 且待上号队列 ≥ ${e.batch_size||"?"} 时，每次上号 ${e.batch_size||"?"} 个`, A = [e.group_ids.length > 0 ? `${e.group_ids.length} 个分组` : "不指定分组", `权重 ${String(e.account_policy.weight??10)}`, `单账号 RPM ${String(e.account_policy.max_rpm??60)}`].join(" · ");
    return p.useEffect(() => {
        if (!x) return;
        const z = window.requestAnimationFrame(() => {
            var G;
            (G = b.current) == null || G.scrollIntoView({
                block: "start",
                behavior: "smooth"
            })
        });
        return () => window.cancelAnimationFrame(z)
    }, [x]), n.jsxs("div", {
        className: "flex min-w-0 flex-col gap-5",
        children: [t.length > 1 && n.jsx(te, {
            label: "当前规则",
            children: n.jsxs(nt, {
                value: e.id ?? "",
                onChange: z => {
                    const G = t.find(R => R.id === z.target.value);
                    o(G ? pte(G) : fte())
                },
                children: [t.map(z => n.jsx("option", {
                    value: z.id,
                    children: z.name
                }, z.id)), n.jsx("option", {
                    value: "",
                    children: "创建新规则"
                })]
            })
        }), n.jsxs("div", {
            className: "grid gap-3 border-y border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-3 sm:grid-cols-[minmax(0,1fr)_180px_220px] sm:items-end",
            children: [n.jsx(te, {
                label: "规则名称",
                children: n.jsx(ge, {
                    "aria-label": "规则名称",
                    value: e.name,
                    onChange: z => o({
                        ...e,
                        name: z.target.value
                    }),
                    placeholder: "例如：低库存自动上号",
                    maxLength: 80
                })
            }), n.jsx(te, {
                label: "检测间隔",
                hint: "每隔多长时间检查一次账号池",
                children: n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx(ge, {
                        "aria-label": "检测间隔",
                        type: "number",
                        min: 10,
                        max: 86400,
                        step: 10,
                        value: e.check_interval_seconds,
                        onChange: z => o({
                            ...e,
                            check_interval_seconds: z.target.value
                        })
                    }), n.jsx("span", {
                        className: "shrink-0 font-mono text-[10px] text-[var(--ink-3)]",
                        children: "秒"
                    })]
                })
            }), n.jsxs("div", {
                className: "flex h-[30px] items-center justify-between gap-3",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "规则状态"
                }), n.jsx(bi, {
                    label: e.enabled ? a ? "规则已启用" : "已启用（执行器关闭）" : "规则已停用",
                    checked: e.enabled,
                    onChange: z => o({
                        ...e,
                        enabled: z.target.checked
                    })
                })]
            }), y && n.jsx("div", {
                className: "text-[10px] text-[var(--err)] sm:col-span-3",
                role: "alert",
                children: y
            })]
        }), n.jsx(z0, {
            number: "01 · Trigger",
            title: "触发条件",
            caption: "满足后执行上号动作",
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "divide-y divide-[var(--rule)] border-y border-[var(--rule)]",
                    children: [n.jsxs("div", {
                        className: "grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3",
                        children: [n.jsx(bi, {
                            "aria-label": "启用可用账号条件",
                            className: "min-h-11 min-w-11 justify-center",
                            checked: j,
                            onChange: z => o({
                                ...e,
                                min_available_accounts: z.target.checked ? e.min_available_accounts || "10" : ""
                            })
                        }), n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsx("div", {
                                className: "text-[12px] font-medium text-[var(--ink)]",
                                children: "可用账号数量"
                            }), n.jsx("div", {
                                className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                                children: "当前可用账号数与阈值比较"
                            })]
                        }), n.jsxs("div", {
                            className: "grid grid-cols-[76px_80px] items-center justify-end gap-2",
                            children: [n.jsxs(nt, {
                                "aria-label": "可用账号比较方式",
                                disabled: !j,
                                value: e.available_accounts_operator,
                                onChange: z => o({
                                    ...e,
                                    available_accounts_operator: z.target.value
                                }),
                                className: "disabled:opacity-40",
                                children: [n.jsx("option", {
                                    value: "lt",
                                    children: "小于"
                                }), n.jsx("option", {
                                    value: "gt",
                                    children: "大于"
                                })]
                            }), n.jsx(ge, {
                                "aria-label": "可用账号阈值",
                                type: "number",
                                min: 0,
                                step: 1,
                                disabled: !j,
                                value: e.min_available_accounts,
                                onChange: z => o({
                                    ...e,
                                    min_available_accounts: z.target.value
                                }),
                                className: "w-20 text-right disabled:opacity-40"
                            })]
                        })]
                    }), n.jsxs("div", {
                        className: "grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3",
                        children: [n.jsx(bi, {
                            "aria-label": "启用 RPM 条件",
                            className: "min-h-11 min-w-11 justify-center",
                            checked: k,
                            onChange: z => o({
                                ...e,
                                min_rpm: z.target.checked ? e.min_rpm || "30" : ""
                            })
                        }), n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsxs("div", {
                                className: "flex flex-wrap items-center gap-2",
                                children: [n.jsx("div", {
                                    className: "text-[12px] font-medium text-[var(--ink)]",
                                    children: "全局请求 RPM"
                                }), n.jsx(he, {
                                    tone: "ok",
                                    children: "实时指标"
                                })]
                            }), n.jsx("div", {
                                className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                                children: "最近 60 秒账号池请求数"
                            })]
                        }), n.jsxs("div", {
                            className: "grid grid-cols-[76px_80px] items-center justify-end gap-2",
                            children: [n.jsxs(nt, {
                                "aria-label": "RPM 比较方式",
                                disabled: !k,
                                value: e.rpm_operator,
                                onChange: z => o({
                                    ...e,
                                    rpm_operator: z.target.value
                                }),
                                className: "disabled:opacity-40",
                                children: [n.jsx("option", {
                                    value: "lt",
                                    children: "小于"
                                }), n.jsx("option", {
                                    value: "gt",
                                    children: "大于"
                                })]
                            }), n.jsx(ge, {
                                "aria-label": "RPM 阈值",
                                type: "number",
                                min: 0,
                                step: 1,
                                disabled: !k,
                                value: e.min_rpm,
                                onChange: z => o({
                                    ...e,
                                    min_rpm: z.target.value
                                }),
                                className: "w-20 text-right disabled:opacity-40"
                            })]
                        })]
                    }), n.jsxs("div", {
                        className: "grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3",
                        children: [n.jsx(bi, {
                            "aria-label": "启用全局请求并发条件",
                            className: "min-h-11 min-w-11 justify-center",
                            checked: D,
                            onChange: z => o({
                                ...e,
                                request_concurrency: z.target.checked ? e.request_concurrency || "20" : ""
                            })
                        }), n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsxs("div", {
                                className: "flex flex-wrap items-center gap-2",
                                children: [n.jsx("div", {
                                    className: "text-[12px] font-medium text-[var(--ink)]",
                                    children: "全局请求并发"
                                }), n.jsx(he, {
                                    tone: "ok",
                                    children: "实时指标"
                                })]
                            }), n.jsx("div", {
                                className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                                children: "账号池当前处理中的请求数"
                            })]
                        }), n.jsxs("div", {
                            className: "grid grid-cols-[76px_80px] items-center justify-end gap-2",
                            children: [n.jsxs(nt, {
                                "aria-label": "全局请求并发比较方式",
                                disabled: !D,
                                value: e.request_concurrency_operator,
                                onChange: z => o({
                                    ...e,
                                    request_concurrency_operator: z.target.value
                                }),
                                className: "disabled:opacity-40",
                                children: [n.jsx("option", {
                                    value: "lt",
                                    children: "小于"
                                }), n.jsx("option", {
                                    value: "gt",
                                    children: "大于"
                                })]
                            }), n.jsx(ge, {
                                "aria-label": "全局请求并发阈值",
                                type: "number",
                                min: 0,
                                step: 1,
                                disabled: !D,
                                value: e.request_concurrency,
                                onChange: z => o({
                                    ...e,
                                    request_concurrency: z.target.value
                                }),
                                className: "w-20 text-right disabled:opacity-40"
                            })]
                        })]
                    })]
                }), O > 1 && n.jsxs("div", {
                    className: "flex flex-wrap items-center justify-between gap-2",
                    children: [n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-2)]",
                        children: "多个条件的关系"
                    }), n.jsx(_r, {
                        value: e.condition_mode,
                        onChange: z => o({
                            ...e,
                            condition_mode: z
                        }),
                        options: [{
                            value: "all",
                            label: "全部满足"
                        }, {
                            value: "any",
                            label: "任一满足"
                        }],
                        className: "[&>button]:min-h-10"
                    })]
                }), n.jsxs("div", {
                    className: `border-l-2 px-3 py-2 text-[11px] ${O>0?"border-[var(--ok)] bg-[var(--ok-weak)] text-[var(--ink-2)]":"border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)]"}`,
                    children: [n.jsx("span", {
                        className: "mr-2 font-mono text-[9px] uppercase tracking-wider opacity-70",
                        children: "触发判断"
                    }), O > 0 ? M : "至少启用一个触发条件"]
                })]
            })
        }), n.jsx(z0, {
            number: "02 · Action",
            title: "执行动作",
            caption: "满足条件后的领取方式",
            children: n.jsxs("div", {
                className: "grid gap-4 sm:grid-cols-2",
                children: [n.jsx(te, {
                    label: "每次上号数量",
                    hint: "待上号队列不足该数量时不触发",
                    children: n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx(ge, {
                            "aria-label": "每次上号数量",
                            type: "number",
                            min: 1,
                            max: 500,
                            step: 1,
                            value: e.batch_size,
                            onChange: z => o({
                                ...e,
                                batch_size: z.target.value
                            }),
                            className: "min-w-0 flex-1 text-right"
                        }), n.jsx("span", {
                            className: "shrink-0 text-[11px] text-[var(--ink-3)]",
                            children: "个账号"
                        })]
                    })
                }), n.jsx(te, {
                    label: "代理方式",
                    children: n.jsx(_r, {
                        value: e.proxy_mode,
                        onChange: z => o({
                            ...e,
                            proxy_mode: z,
                            manual_proxy_id: ""
                        }),
                        className: "w-full [&>button]:min-h-10 [&>button]:flex-1",
                        options: [{
                            value: "direct",
                            label: "直连"
                        }, {
                            value: "auto",
                            label: "自动选择"
                        }, {
                            value: "manual",
                            label: "指定代理"
                        }]
                    })
                }), e.proxy_mode === "manual" && n.jsx(te, {
                    label: "指定代理",
                    children: n.jsxs(nt, {
                        "aria-label": "指定代理",
                        value: e.manual_proxy_id,
                        onChange: z => o({
                            ...e,
                            manual_proxy_id: z.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "未选择"
                        }), i.map(z => n.jsxs("option", {
                            value: z.id,
                            children: [z.name, " · ", z.display_url, " · ", iS(z)]
                        }, z.id))]
                    })
                }), e.proxy_mode === "auto" && n.jsx(te, {
                    label: "代理可用性",
                    children: n.jsx("div", {
                        className: "flex min-h-[30px] items-center",
                        children: n.jsx(bi, {
                            label: "上号前自动测试代理，绑定可用代理",
                            checked: e.test_proxies_before_run,
                            onChange: z => o({
                                ...e,
                                test_proxies_before_run: z.target.checked
                            })
                        })
                    })
                }), n.jsx(te, {
                    label: "伪装模板",
                    children: n.jsxs(nt, {
                        "aria-label": "伪装模板",
                        value: e.cc_template_id,
                        onChange: z => o({
                            ...e,
                            cc_template_id: z.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "使用默认模板"
                        }), r.map(z => n.jsx("option", {
                            value: z.id,
                            children: gy(z)
                        }, z.id))]
                    })
                })]
            })
        }), n.jsx(z0, {
            number: "03 · Account",
            title: "上号后的账号配置",
            caption: "仅写入新账号，不参与触发判断",
            children: n.jsxs("div", {
                ref: b,
                className: "scroll-mt-4",
                children: [n.jsxs("button", {
                    type: "button",
                    "aria-expanded": x,
                    onClick: () => g(z => !z),
                    className: "group grid min-h-11 w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                    children: [n.jsx("span", {
                        className: "grid size-7 place-items-center text-[var(--ink-3)]",
                        children: n.jsx(m6, {
                            size: 15
                        })
                    }), n.jsxs("span", {
                        className: "min-w-0",
                        children: [n.jsxs("span", {
                            className: "flex flex-wrap items-center gap-2",
                            children: [n.jsx("span", {
                                className: "text-[12px] font-medium text-[var(--ink)]",
                                children: "账号池与请求参数"
                            }), n.jsx(he, {
                                tone: "mute",
                                children: "不参与触发"
                            })]
                        }), n.jsx("span", {
                            className: "mt-1 block truncate font-mono text-[10px] text-[var(--ink-3)]",
                            children: A
                        })]
                    }), n.jsxs("span", {
                        className: "flex items-center gap-1 font-mono text-[10px] text-[var(--ink-3)] group-hover:text-[var(--ink)]",
                        children: [x ? "收起设置" : "展开设置", x ? n.jsx(sS, {
                            size: 16
                        }) : n.jsx(i_, {
                            size: 16
                        })]
                    })]
                }), x && n.jsxs("div", {
                    className: "space-y-5 border-x border-b border-[var(--rule)] px-3 py-4",
                    children: [n.jsxs("div", {
                        children: [n.jsx("h4", {
                            className: "text-[12px] font-medium text-[var(--ink)]",
                            children: "账号池参数"
                        }), n.jsx("p", {
                            className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                            children: "分组、权重、限流与并发"
                        })]
                    }), n.jsx(p6, {
                        groups: s,
                        selected: e.group_ids,
                        onToggle: d
                    }), n.jsx(x6, {
                        policy: e.account_policy,
                        onChange: u
                    }), n.jsxs("div", {
                        className: "border-t border-[var(--rule)] pt-4",
                        children: [n.jsxs("button", {
                            type: "button",
                            "aria-expanded": B,
                            onClick: () => _(z => !z),
                            className: "group flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                            children: [n.jsxs("span", {
                                children: [n.jsx("span", {
                                    className: "block text-[12px] font-medium text-[var(--ink)]",
                                    children: "请求兼容参数"
                                }), n.jsx("span", {
                                    className: "mt-0.5 block text-[10px] text-[var(--ink-3)]",
                                    children: "身份、提示词、工具与请求重写"
                                })]
                            }), n.jsxs("span", {
                                className: "flex items-center gap-1 font-mono text-[10px] text-[var(--ink-3)] group-hover:text-[var(--ink)]",
                                children: [B ? "收起设置" : "展开设置", B ? n.jsx(sS, {
                                    size: 16
                                }) : n.jsx(i_, {
                                    size: 16
                                })]
                            })]
                        }), B && n.jsx("div", {
                            className: "mt-4",
                            children: n.jsx(Pf, {
                                authKind: "oauth",
                                value: e.account_options,
                                onChange: z => o({
                                    ...e,
                                    account_options: z
                                })
                            })
                        })]
                    })]
                })]
            })
        }), e.id && n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4",
            children: [n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[11px] font-medium text-[var(--ink)]",
                    children: "删除自动上号规则"
                }), n.jsx("div", {
                    className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                    children: "不会删除已导入账号或队列记录"
                })]
            }), n.jsxs(F, {
                size: "sm",
                variant: "danger",
                disabled: m,
                onClick: () => void h(),
                children: [n.jsx(pd, {
                    size: 13
                }), "删除规则"]
            })]
        })]
    })
}

