function wne({
    onToast: e
}) {
    const [t, r] = p.useState(nf), [s, i] = p.useState(nf), [a, o] = p.useState(null), [u, d] = p.useState(!0), [h, m] = p.useState(!1), x = p.useCallback(async () => {
        d(!0);
        try {
            const j = (await Q("/admin/settings")).find(D => D.key === bP),
                k = CP(j == null ? void 0 : j.value);
            r(k), i(k), o((j == null ? void 0 : j.updated_at) ?? null)
        } catch (y) {
            e({
                message: y instanceof Error ? y.message : "上游错误冻结规则加载失败",
                tone: "err"
            })
        } finally {
            d(!1)
        }
    }, [e]);
    p.useEffect(() => {
        x()
    }, [x]);
    const g = JSON.stringify(t) !== JSON.stringify(s),
        B = (y, j) => {
            r(k => k.map(D => D.id === y ? {
                ...D,
                ...j
            } : D))
        },
        _ = () => {
            if (t.length >= r1) {
                e({
                    message: `最多配置 ${r1} 条上游错误冻结规则`,
                    tone: "err"
                });
                return
            }
            r(y => [...y, {
                id: Cne(),
                name: "自定义规则",
                match: "",
                cooldownMinutes: 1,
                enabled: !0
            }])
        },
        b = async () => {
            const y = t.find(j => j.name.trim() === "" || j.match.trim() === "" || !Number.isInteger(j.cooldownMinutes) || j.cooldownMinutes < 1 || j.cooldownMinutes > n1);
            if (y) {
                e({
                    message: `规则“${y.name||"未命名"}”需要填写匹配文本，冻结分钟数必须为 1-${n1} 的整数`,
                    tone: "err"
                });
                return
            }
            m(!0);
            try {
                const j = t.map(O => ({
                        ...O,
                        name: O.name.trim(),
                        match: O.match.trim()
                    })),
                    k = await Q(`/admin/settings/${bP}`, {
                        method: "PUT",
                        body: JSON.stringify({
                            value: JSON.stringify(j)
                        })
                    }),
                    D = CP(k.value);
                r(D), i(D), o(k.updated_at ?? null), e({
                    message: "上游错误冻结规则已保存，Gateway 最迟 10 秒内生效",
                    tone: "ok"
                })
            } catch (j) {
                e({
                    message: j instanceof Error ? j.message : "上游错误冻结规则保存失败",
                    tone: "err"
                })
            } finally {
                m(!1)
            }
        };
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex flex-wrap items-end justify-between gap-3",
            children: [n.jsxs("div", {
                children: [n.jsx("h2", {
                    className: "font-serif text-[18px] text-[var(--ink)]",
                    children: "上游错误冻结规则"
                }), n.jsx("p", {
                    className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                    children: "匹配上游错误返回后冻结对应 OAuth 账号，并同步数据库、Redis 和全部 Gateway worker。"
                })]
            }), n.jsxs(F, {
                onClick: _,
                disabled: u || h || t.length >= r1,
                children: [n.jsx(a_, {
                    size: 14
                }), "新增规则"]
            })]
        }), n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-x-auto",
            children: n.jsxs("table", {
                className: "w-full min-w-[900px] text-[12px]",
                children: [n.jsx("thead", {
                    className: "bg-[var(--rule-2)] text-[var(--ink-2)]",
                    children: n.jsxs("tr", {
                        children: [n.jsx("th", {
                            className: "text-left font-medium px-3 py-2 w-[90px]",
                            children: "启用"
                        }), n.jsx("th", {
                            className: "text-left font-medium px-3 py-2 w-[220px]",
                            children: "规则名称"
                        }), n.jsx("th", {
                            className: "text-left font-medium px-3 py-2",
                            children: "上游错误包含文本"
                        }), n.jsx("th", {
                            className: "text-left font-medium px-3 py-2 w-[150px]",
                            children: "冻结分钟"
                        }), n.jsx("th", {
                            className: "w-[54px]",
                            "aria-label": "操作"
                        })]
                    })
                }), n.jsxs("tbody", {
                    children: [t.map(y => n.jsxs("tr", {
                        className: "border-t border-[var(--rule)]",
                        children: [n.jsx("td", {
                            className: "px-3 py-2",
                            children: n.jsx(bt, {
                                checked: y.enabled,
                                disabled: u || h,
                                "aria-label": `启用 ${y.name}`,
                                onChange: j => B(y.id, {
                                    enabled: j.target.checked
                                })
                            })
                        }), n.jsx("td", {
                            className: "px-3 py-2",
                            children: n.jsx(ge, {
                                value: y.name,
                                maxLength: 80,
                                disabled: u || h,
                                onChange: j => B(y.id, {
                                    name: j.target.value
                                })
                            })
                        }), n.jsx("td", {
                            className: "px-3 py-2",
                            children: n.jsx(ge, {
                                className: "w-full font-mono",
                                value: y.match,
                                maxLength: 500,
                                disabled: u || h,
                                placeholder: "上游 error.message 中的稳定文本",
                                onChange: j => B(y.id, {
                                    match: j.target.value
                                })
                            })
                        }), n.jsx("td", {
                            className: "px-3 py-2",
                            children: n.jsx(ge, {
                                className: "w-full",
                                type: "number",
                                min: "1",
                                max: n1,
                                step: "1",
                                value: y.cooldownMinutes,
                                disabled: u || h,
                                onChange: j => B(y.id, {
                                    cooldownMinutes: Number(j.target.value)
                                })
                            })
                        }), n.jsx("td", {
                            className: "px-2 py-2 text-right",
                            children: n.jsx(F, {
                                variant: "ghost",
                                size: "sm",
                                className: "text-[var(--err)]",
                                title: `删除 ${y.name}`,
                                "aria-label": `删除 ${y.name}`,
                                disabled: u || h,
                                onClick: () => r(j => j.filter(k => k.id !== y.id)),
                                children: n.jsx(pd, {
                                    size: 14
                                })
                            })
                        })]
                    }, y.id)), !u && t.length === 0 && n.jsx("tr", {
                        className: "border-t border-[var(--rule)]",
                        children: n.jsx("td", {
                            colSpan: 5,
                            className: "px-3 py-8 text-center text-[var(--ink-3)]",
                            children: "当前未配置规则"
                        })
                    })]
                })]
            })
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3",
            children: [n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: a ? `上次更新 ${new Date(a).toLocaleString()}` : "当前使用内置默认规则"
            }), n.jsxs(F, {
                variant: "primary",
                disabled: u || h || !g,
                onClick: b,
                children: [n.jsx(nte, {
                    size: 14
                }), h ? "保存中…" : "保存规则"]
            })]
        })]
    })
}
const wP = "outbound_proxy_auth_failover_enabled";

