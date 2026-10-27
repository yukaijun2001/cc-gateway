function Bne({
    onToast: e
}) {
    const [t, r] = p.useState(_P), [s, i] = p.useState(_P), [a, o] = p.useState(""), [u, d] = p.useState(!1), [h, m] = p.useState(!0), [x, g] = p.useState(!1), B = p.useCallback(async () => {
        m(!0);
        try {
            const j = await Q("/admin/settings/inbound-moderation");
            r(j), i(j), o(""), d(!1)
        } catch (j) {
            e({
                message: j instanceof Error ? j.message : "审核配置加载失败",
                tone: "err"
            })
        } finally {
            m(!1)
        }
    }, [e]);
    p.useEffect(() => {
        B()
    }, [B]);
    const _ = t.enabled !== s.enabled || t.api_base_url !== s.api_base_url || t.model !== s.model || t.endpoint !== s.endpoint || t.policy_mode !== s.policy_mode || t.contextual_relaxation_enabled !== s.contextual_relaxation_enabled || JSON.stringify(t.category_rules) !== JSON.stringify(s.category_rules) || a.trim().length > 0 || u,
        b = async () => {
            g(!0);
            try {
                const j = await Q("/admin/settings/inbound-moderation", {
                    method: "PUT",
                    body: JSON.stringify({
                        enabled: t.enabled,
                        api_base_url: t.api_base_url,
                        model: t.model,
                        endpoint: t.endpoint,
                        policy_mode: t.policy_mode,
                        contextual_relaxation_enabled: t.contextual_relaxation_enabled,
                        category_rules: t.category_rules,
                        api_key: a,
                        clear_api_key: u
                    })
                });
                r(j), i(j), o(""), d(!1), e({
                    message: j.gateway_reload_notified === !1 ? "审核配置已保存；worker 广播失败，将由短缓存自动刷新" : "审核配置已保存并广播到所有 worker",
                    tone: j.gateway_reload_notified === !1 ? "err" : "ok"
                })
            } catch (j) {
                e({
                    message: j instanceof Error ? j.message : "审核配置保存失败",
                    tone: "err"
                })
            } finally {
                g(!1)
            }
        }, y = (j, k) => {
            r(D => ({
                ...D,
                category_rules: {
                    ...D.category_rules,
                    [j]: {
                        ...D.category_rules[j],
                        ...k
                    }
                }
            }))
        };
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            children: [n.jsx("h2", {
                className: "font-serif text-[18px] text-[var(--ink)]",
                children: "进入请求审核"
            }), n.jsx("p", {
                className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                children: "在选择上游账号前调用兼容 OpenAI Moderation 的接口。默认 OpenAI，API Key 默认留空；配置由数据库统一保存并广播给所有 worker。"
            }), n.jsx("p", {
                className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                children: "仅审核 user 文本，以及 tool_result、搜索结果中的文本；图片、文档、文件、音视频等非文本内容不发送到审核服务，也不会阻断请求。"
            })]
        }), n.jsxs("div", {
            className: "border border-[var(--rule)] rounded p-4 space-y-4",
            children: [n.jsx(bt, {
                label: "启用进入请求审核",
                checked: t.enabled,
                disabled: h || x,
                onChange: j => r({
                    ...t,
                    enabled: j.target.checked
                })
            }), n.jsxs("div", {
                className: "flex flex-wrap items-end gap-4",
                children: [n.jsx(te, {
                    label: "API Base URL",
                    className: "w-[300px]",
                    children: n.jsx(ge, {
                        value: t.api_base_url,
                        disabled: h || x,
                        placeholder: "https://api.openai.com",
                        onChange: j => r({
                            ...t,
                            api_base_url: j.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "审核端点",
                    hint: "相对于 Base URL 的路径",
                    className: "w-[220px]",
                    children: n.jsx(ge, {
                        value: t.endpoint,
                        disabled: h || x,
                        placeholder: "/v1/moderations",
                        onChange: j => r({
                            ...t,
                            endpoint: j.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "审核模型",
                    className: "w-[250px]",
                    children: n.jsx(ge, {
                        value: t.model,
                        disabled: h || x,
                        placeholder: "omni-moderation-latest",
                        onChange: j => r({
                            ...t,
                            model: j.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "API Key",
                    hint: s.has_api_key ? `已配置 ${s.api_key_mask??"••••••••"}；留空保持不变` : "尚未配置",
                    className: "w-[280px]",
                    children: n.jsx(ge, {
                        type: "password",
                        autoComplete: "new-password",
                        value: a,
                        disabled: h || x || u,
                        placeholder: s.has_api_key ? "留空保持现有 Key" : "sk-…",
                        onChange: j => {
                            o(j.target.value), j.target.value && d(!1)
                        }
                    })
                })]
            }), n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 space-y-4",
                children: [n.jsxs("div", {
                    className: "flex flex-wrap items-end gap-4",
                    children: [n.jsx(te, {
                        label: "分类策略",
                        className: "w-[260px]",
                        children: n.jsxs(nt, {
                            value: t.policy_mode,
                            disabled: h || x,
                            onChange: j => r({
                                ...t,
                                policy_mode: j.target.value
                            }),
                            children: [n.jsx("option", {
                                value: "category_rules",
                                children: "网关分类规则"
                            }), n.jsx("option", {
                                value: "provider_flagged",
                                children: "完全跟随上游 flagged"
                            })]
                        })
                    }), n.jsx(bt, {
                        label: "历史工具与搜索结果仅执行高风险分类",
                        checked: t.contextual_relaxation_enabled,
                        disabled: h || x || t.policy_mode !== "category_rules",
                        onChange: j => r({
                            ...t,
                            contextual_relaxation_enabled: j.target.checked
                        })
                    })]
                }), t.policy_mode === "category_rules" && n.jsx("div", {
                    className: "overflow-x-auto border border-[var(--rule)] rounded",
                    children: n.jsxs("table", {
                        className: "w-full min-w-[720px] text-[12px]",
                        children: [n.jsx("thead", {
                            className: "bg-[var(--rule-2)] text-[var(--ink-2)]",
                            children: n.jsxs("tr", {
                                children: [n.jsx("th", {
                                    className: "text-left font-medium px-3 py-2",
                                    children: "分类"
                                }), n.jsx("th", {
                                    className: "text-left font-medium px-3 py-2 w-[180px]",
                                    children: "命中动作"
                                }), n.jsx("th", {
                                    className: "text-left font-medium px-3 py-2 w-[240px]",
                                    children: "分数阈值"
                                })]
                            })
                        }), n.jsx("tbody", {
                            children: T6.map(j => {
                                const k = t.category_rules[j] ?? P6[j];
                                return n.jsxs("tr", {
                                    className: "border-t border-[var(--rule)]",
                                    children: [n.jsx("td", {
                                        className: "px-3 py-2 font-mono text-[var(--ink)]",
                                        children: j
                                    }), n.jsx("td", {
                                        className: "px-3 py-2",
                                        children: n.jsxs(nt, {
                                            value: k.action,
                                            disabled: h || x,
                                            onChange: D => y(j, {
                                                action: D.target.value
                                            }),
                                            children: [n.jsx("option", {
                                                value: "block",
                                                children: "阻断"
                                            }), n.jsx("option", {
                                                value: "log",
                                                children: "仅记录"
                                            })]
                                        })
                                    }), n.jsx("td", {
                                        className: "px-3 py-2",
                                        children: n.jsx(ge, {
                                            type: "number",
                                            min: "0",
                                            max: "1",
                                            step: "0.01",
                                            value: k.threshold ?? "",
                                            disabled: h || x || k.action === "log",
                                            placeholder: "留空使用上游分类结果",
                                            onChange: D => y(j, {
                                                threshold: D.target.value === "" ? null : Number(D.target.value)
                                            })
                                        })
                                    })]
                                }, j)
                            })
                        })]
                    })
                })]
            }), n.jsxs("div", {
                className: "flex flex-wrap justify-between items-center gap-3",
                children: [n.jsx("div", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: "审核日志保存网关判定和白名单化的审核上游响应，不保存审核原文、未知响应字段或 API Key。"
                }), n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [s.has_api_key && n.jsx(F, {
                        variant: "default",
                        disabled: h || x,
                        onClick: () => {
                            d(!u), o("")
                        },
                        children: u ? "取消清除 Key" : "清除 Key"
                    }), n.jsx(F, {
                        variant: "primary",
                        disabled: h || x || !_,
                        onClick: b,
                        children: x ? "保存中…" : "保存审核配置"
                    })]
                })]
            })]
        })]
    })
}
const yP = {
    record_derived_requests: !0,
    record_moderation_requests: !0,
    record_message_requests: !0,
    updated_at: null
};

