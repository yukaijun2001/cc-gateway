function $te() {
    const e = Bk(),
        [t, r] = p.useState([]),
        [s, i] = p.useState(!0),
        [a, o] = p.useState(null),
        [u, d] = p.useState(null),
        [h, m] = p.useState(!1),
        [x, g] = p.useState(""),
        [B, _] = p.useState(""),
        [b, y] = p.useState("medium"),
        [j, k] = p.useState(!0),
        [D, O] = p.useState(""),
        [N, S] = p.useState(!1),
        [E, M] = p.useState(null),
        A = p.useCallback(async () => {
            try {
                const I = await Q("/admin/claude-openai-model-mappings");
                r(I.items ?? [])
            } catch (I) {
                o({
                    message: I instanceof Error ? I.message : "加载失败",
                    tone: "err"
                })
            }
        }, []);
    p.useEffect(() => {
        A().finally(() => i(!1))
    }, [A]);
    const z = () => {
            d(null), g(""), _(""), y("medium"), k(!0), O(""), m(!0)
        },
        G = I => {
            d(I), g(I.source_model_pattern), _(I.target_model), y(I.reasoning_effort), k(I.enabled), O(""), m(!0)
        },
        R = async () => {
            const I = x.trim(),
                $ = B.trim();
            if (!I || !$) {
                O("请填写下游模型前缀和上游模型");
                return
            }
            S(!0), O("");
            try {
                const Y = JSON.stringify({
                    source_model_pattern: I,
                    target_model: $,
                    reasoning_effort: b,
                    enabled: j
                });
                u ? await Q(`/admin/claude-openai-model-mappings/${u.id}`, {
                    method: "PATCH",
                    body: Y
                }) : await Q("/admin/claude-openai-model-mappings", {
                    method: "POST",
                    body: Y
                }), o({
                    message: "映射已保存，网关配置已刷新",
                    tone: "ok"
                }), m(!1), await A()
            } catch (Y) {
                O(Y instanceof Error ? Y.message : "保存失败")
            } finally {
                S(!1)
            }
        }, K = async () => {
            if (E) try {
                await Q(`/admin/claude-openai-model-mappings/${E.id}`, {
                    method: "DELETE"
                }), o({
                    message: "映射已删除，网关配置已刷新",
                    tone: "ok"
                }), M(null), await A()
            } catch (I) {
                o({
                    message: I instanceof Error ? I.message : "删除失败",
                    tone: "err"
                })
            }
        }, P = [{
            key: "source",
            header: "Claude 下游模型前缀",
            render: I => n.jsx("code", {
                className: "text-[12px]",
                children: I.source_model_pattern
            })
        }, {
            key: "target",
            header: "OpenAI 上游模型",
            render: I => n.jsx("code", {
                className: "text-[12px]",
                children: I.target_model
            })
        }, {
            key: "effort",
            header: "Effort",
            render: I => n.jsx(he, {
                tone: "info",
                children: I.reasoning_effort
            })
        }, {
            key: "enabled",
            header: "状态",
            render: I => n.jsx(he, {
                tone: I.enabled ? "ok" : "mute",
                children: I.enabled ? "启用" : "停用"
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            className: "text-right",
            render: I => n.jsxs("div", {
                className: "flex justify-end gap-1.5",
                children: [n.jsx(F, {
                    size: "sm",
                    onClick: () => G(I),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    onClick: () => M(I),
                    children: "删除"
                })]
            })
        }];
    return e ? n.jsxs("div", {
        className: "max-w-[1040px] mx-auto space-y-6",
        children: [n.jsx(Fte, {
            toast: a,
            onClose: () => o(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "GPT模型映射"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "按下游 Claude 模型前缀最长匹配。OpenAI OAuth 账号转换为 Codex 上游模型和推理强度；OpenAI API Key 账号应用模型替换。"
                })]
            }), n.jsx(F, {
                variant: "primary",
                onClick: z,
                children: "新建映射"
            })]
        }), s ? n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: t,
                columns: P,
                emptyLabel: "暂无模型映射。"
            })
        }), n.jsx(ir, {
            open: h,
            title: u ? `编辑 ${u.source_model_pattern}` : "新建模型映射",
            onClose: () => m(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => m(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: N,
                    onClick: R,
                    children: N ? "保存中…" : "保存"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(te, {
                    label: "Claude 下游模型前缀",
                    hint: "例如 claude-sonnet-5；带日期的模型会按前缀匹配",
                    children: n.jsx(ge, {
                        value: x,
                        onChange: I => g(I.target.value),
                        placeholder: "claude-sonnet-5"
                    })
                }), n.jsx(te, {
                    label: "OpenAI 上游模型",
                    children: n.jsx(ge, {
                        value: B,
                        onChange: I => _(I.target.value),
                        placeholder: "gpt-5.6-terra"
                    })
                }), n.jsx(te, {
                    label: "Reasoning effort",
                    children: n.jsx("select", {
                        value: b,
                        onChange: I => y(I.target.value),
                        className: "w-full h-9 px-3 rounded border bg-[var(--surface)] text-[13px] border-[var(--rule)]",
                        children: Ite.map(I => n.jsx("option", {
                            value: I,
                            children: I
                        }, I))
                    })
                }), n.jsxs("label", {
                    className: "flex items-center gap-2 text-[13px]",
                    children: [n.jsx("input", {
                        type: "checkbox",
                        checked: j,
                        onChange: I => k(I.target.checked)
                    }), " 启用此映射"]
                }), D && n.jsx("p", {
                    className: "text-[12px] text-[var(--err)]",
                    children: D
                })]
            })
        }), n.jsx(ir, {
            open: !!E,
            title: "删除模型映射",
            onClose: () => M(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => M(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "danger",
                    onClick: K,
                    children: "删除"
                })]
            }),
            children: n.jsxs("p", {
                className: "text-[13px]",
                children: ["确定删除 ", n.jsx("code", {
                    children: E == null ? void 0 : E.source_model_pattern
                }), " 的映射吗？"]
            })
        })]
    }) : n.jsx("div", {
        className: "max-w-[1040px] mx-auto space-y-6",
        children: n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "GPT模型映射"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "OpenAI 功能已关闭，上号和模型映射均不可用。"
            })]
        })
    })
}
const B6 = "可查看脱敏账号身份与真实运行指标；仅限账号池列表，不能进入详情或执行任何操作。",
    Hte = {
        "5h": "5 小时",
        "1d": "24 小时",
        "7d": "7 天",
        "30d": "30 天"
    },
    HT = {
        new_pool: {
            text: "新开订阅",
            tone: "accent"
        },
        renew_pool: {
            text: "续期",
            tone: "ok"
        },
        upgrade_pool: {
            text: "升级 / 切换",
            tone: "info"
        },
        downgrade_pool: {
            text: "降级",
            tone: "warn"
        },
        new_quota: {
            text: "新开额度",
            tone: "info"
        },
        merge_quota: {
            text: "追加额度",
            tone: "ok"
        }
    },
    _6 = {
        user: "普通用户",
        account_viewer: "账号观察员",
        admin: "管理员"
    },
    y6 = [{
        value: "account_pool_view",
        label: "账号池只读",
        description: B6
    }],
    UT = Object.fromEntries(y6.map(e => [e.value, e.label]));

function b6(e) {
    const t = e === "admin" ? "accent" : e === "account_viewer" ? "info" : "mute";
    return n.jsx(he, {
        tone: t,
        children: _6[e] ?? e
    })
}

function C6(e) {
    const t = (e ?? []).filter(r => UT[r]);
    return t.length === 0 ? null : n.jsx("div", {
        className: "mt-1 flex flex-wrap gap-1",
        children: t.map(r => n.jsx(he, {
            tone: "info",
            children: UT[r]
        }, r))
    })
}

function w6(e) {
    const t = e === "active" ? "ok" : e === "banned" ? "err" : "warn";
    return n.jsx(he, {
        tone: t,
        children: e
    })
}

