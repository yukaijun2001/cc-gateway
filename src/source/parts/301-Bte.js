function Bte({
    value: e,
    templates: t,
    groups: r,
    proxies: s,
    onChange: i,
    onPolicyChange: a,
    onGroupToggle: o
}) {
    const [u, d] = p.useState(null), [h, m] = p.useState(!1), [x, g] = p.useState(""), [B, _] = p.useState(null), b = Vk({
        resumeLatest: !1,
        onFinished: S => {
            k(), _(Jk(S))
        }
    }), y = b.active || b.starting, j = p.useMemo(() => {
        var E, M;
        return ((u == null ? void 0 : u.candidates) ?? []).find(A => A.id === e.assigned_proxy_id) ?? ((M = (E = u == null ? void 0 : u.assignments) == null ? void 0 : E[0]) == null ? void 0 : M.proxy) ?? null
    }, [u, e.assigned_proxy_id]), k = p.useCallback(async () => {
        var S, E;
        m(!0), _(null);
        try {
            const M = await Q("/admin/oauth-accounts/import-by-session-key/proxy-preview", {
                method: "POST",
                body: JSON.stringify({
                    session_key_count: 1
                })
            });
            d(M);
            const A = e.assigned_proxy_id ? M.candidates.find(z => z.id === e.assigned_proxy_id) : (E = (S = M.assignments) == null ? void 0 : S[0]) == null ? void 0 : E.proxy;
            A && A.id !== e.assigned_proxy_id && i({
                ...e,
                assigned_proxy_id: A.id
            }), (M.proxy_pool_size ?? 0) === 0 && _("没有可用自动代理")
        } catch (M) {
            d(null), _(M instanceof Error ? M.message : "生成预绑定失败")
        } finally {
            m(!1)
        }
    }, [i, e]);
    p.useEffect(() => {
        e.proxy_mode === "auto" && (u || h || k())
    }, [u, h, k, e.proxy_mode]);
    const D = S => {
            const E = vte((u == null ? void 0 : u.candidates) ?? [], x, e.assigned_proxy_id, S);
            if (!E) {
                _(x.trim() ? "没有匹配的可用代理" : "没有可用代理");
                return
            }
            i({
                ...e,
                assigned_proxy_id: E.id
            }), _("")
        },
        O = async () => {
            _(null);
            try {
                await b.start({
                    scope: "active"
                })
            } catch (S) {
                _(S instanceof Error ? S.message : "测试全部 IP 失败")
            }
        }, N = async () => {
            try {
                await b.stop()
            } catch (S) {
                _(S instanceof Error ? S.message : "停止测试失败")
            }
        };
    return n.jsxs("div", {
        className: "flex min-w-0 flex-col gap-4",
        children: [n.jsxs("div", {
            className: "grid grid-cols-1 md:grid-cols-3 gap-3",
            children: [n.jsx(te, {
                label: "代理",
                children: n.jsxs(nt, {
                    value: e.proxy_mode,
                    onChange: S => i({
                        ...e,
                        proxy_mode: S.target.value,
                        manual_proxy_id: null,
                        assigned_proxy_id: null
                    }),
                    children: [n.jsx("option", {
                        value: "direct",
                        children: "不选择"
                    }), n.jsx("option", {
                        value: "manual",
                        children: "手动"
                    }), n.jsx("option", {
                        value: "auto",
                        children: "自动"
                    })]
                })
            }), e.proxy_mode === "manual" && n.jsx(te, {
                label: "手动代理",
                children: n.jsxs(nt, {
                    value: e.manual_proxy_id ?? "",
                    onChange: S => i({
                        ...e,
                        manual_proxy_id: S.target.value || null,
                        assigned_proxy_id: null
                    }),
                    children: [n.jsx("option", {
                        value: "",
                        children: "未选择"
                    }), s.map(S => n.jsxs("option", {
                        value: S.id,
                        children: [S.name, " · ", S.display_url, " · ", iS(S)]
                    }, S.id))]
                })
            }), e.proxy_mode === "auto" && n.jsx(te, {
                label: "代理可用性",
                children: n.jsx(bt, {
                    label: "上号前自动测试代理，绑定可用代理",
                    checked: e.test_proxies_before_run,
                    onChange: S => i({
                        ...e,
                        test_proxies_before_run: S.target.checked
                    })
                })
            }), n.jsx(te, {
                label: "伪装模板",
                children: n.jsxs(nt, {
                    value: e.cc_template_id ?? "",
                    onChange: S => i({
                        ...e,
                        cc_template_id: S.target.value || null
                    }),
                    children: [n.jsx("option", {
                        value: "",
                        children: "默认模板"
                    }), t.map(S => n.jsx("option", {
                        value: S.id,
                        children: gy(S)
                    }, S.id))]
                })
            })]
        }), e.proxy_mode === "auto" && n.jsxs("div", {
            className: "border border-[var(--rule)] rounded p-3 flex flex-col gap-3",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-2",
                children: [n.jsx("div", {
                    className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "预绑定代理"
                }), n.jsxs("div", {
                    className: "flex flex-wrap gap-2",
                    children: [n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        onClick: () => void k(),
                        disabled: h || y,
                        children: h ? "生成中" : "重新生成"
                    }), n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        onClick: () => void O(),
                        disabled: h || y,
                        children: y ? "测试中" : "测试全部 IP"
                    })]
                })]
            }), b.run && b.active && n.jsx(Yk, {
                compact: !0,
                run: b.run,
                stopping: b.stopping,
                onStop: () => {
                    N()
                }
            }), B && n.jsx("div", {
                className: "text-[11px] text-[var(--ink-2)] font-mono",
                children: B
            }), n.jsx(ge, {
                value: x,
                onChange: S => g(S.target.value),
                placeholder: "搜索 IP / 名称 / 已绑定账号"
            }), n.jsx("div", {
                className: "border border-[var(--rule)] rounded overflow-hidden",
                children: j ? n.jsxs("div", {
                    className: "p-3 flex flex-col gap-2 text-[12px]",
                    children: [n.jsxs("div", {
                        className: "flex flex-wrap items-start justify-between gap-2",
                        children: [n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsx("div", {
                                className: "font-mono text-[var(--ink)] break-all",
                                children: j.display_url
                            }), n.jsxs("div", {
                                className: "text-[var(--ink-3)]",
                                children: ["已绑定 ", iS(j), j.last_health_latency_ms === null ? "" : ` · ${j.last_health_latency_ms}ms`]
                            })]
                        }), n.jsxs("div", {
                            className: "flex gap-1",
                            children: [n.jsx(F, {
                                size: "sm",
                                variant: "ghost",
                                onClick: () => D(!1),
                                children: "重试最少绑定"
                            }), n.jsx(F, {
                                size: "sm",
                                variant: "ghost",
                                onClick: () => D(!0),
                                children: "换一个"
                            })]
                        })]
                    }), j.bound_accounts.length > 0 && n.jsxs("div", {
                        className: "text-[11px] text-[var(--ink-3)] break-all",
                        children: [j.bound_accounts.slice(0, 5).map(S => `${S.name}(${S.status})`).join(" / "), j.bound_accounts.length > 5 ? ` / +${j.bound_accounts.length-5}` : ""]
                    })]
                }) : n.jsx("div", {
                    className: "px-3 py-4 text-[12px] text-[var(--ink-3)]",
                    children: h ? "加载中..." : "暂无可用预绑定代理"
                })
            })]
        }), n.jsx(p6, {
            groups: r,
            selected: e.group_ids,
            onToggle: o
        }), n.jsx(x6, {
            policy: e.account_policy,
            onChange: a
        }), n.jsx(Pf, {
            authKind: "oauth",
            value: e.account_options,
            onChange: S => i({
                ...e,
                account_options: S
            })
        })]
    })
}

