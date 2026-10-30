function Ote() {
    const [e, t] = p.useState([]), [r, s] = p.useState(!0), [i, a] = p.useState(null), [o, u] = p.useState(""), [d, h] = p.useState("all"), [m, x] = p.useState(!1), [g, B] = p.useState(null), [_, b] = p.useState("create"), [y, j] = p.useState(""), [k, D] = p.useState(""), [O, N] = p.useState("manual"), [S, E] = p.useState(""), [M, A] = p.useState(""), [z, G] = p.useState(""), [R, K] = p.useState(""), [P, I] = p.useState(!1), [$, Y] = p.useState(!1), [V, W] = p.useState([]), [X, L] = p.useState(""), [H, re] = p.useState(null), [ue, ye] = p.useState(!1), [Me, Re] = p.useState(null), We = p.useCallback(async () => {
        try {
            const ve = await Q("/admin/cc-disguise-templates");
            t(Array.isArray(ve == null ? void 0 : ve.items) ? ve.items : [])
        } catch (ve) {
            a({
                message: ve instanceof Error ? ve.message : "加载失败",
                tone: "err"
            }), t([])
        }
    }, []);
    p.useEffect(() => {
        We().finally(() => s(!1))
    }, [We]), p.useEffect(() => {
        Q("/admin/tls-profiles").then(ve => W(ve.profiles ?? [])).catch(() => W([]))
    }, []);
    const _e = p.useMemo(() => $V(e, d, o), [e, o, d]),
        Te = p.useMemo(() => IV(e), [e]),
        De = () => {
            b("create"), B(null), j(""), D(""), N("manual"), E("claude-cli/2.1.132 (external, cli)"), A(`[
  {
    "name": "Bash",
    "description": "Execute bash commands",
    "input_schema": {"type": "object", "properties": {}}
  }
]`), G("[]"), K(""), L(""), x(!0)
        },
        Z = async () => {
            Y(!0), K("");
            try {
                const ve = await Q("/admin/cc-disguise-templates/system/default");
                j(ve.name), D(ve.description ?? ""), N(ve.source), E(ve.source_ua ?? ""), A(JSON.stringify(ve.tools ?? [], null, 2)), G(JSON.stringify(ve.system_blocks ?? [], null, 2))
            } catch (ve) {
                K(ve instanceof Error ? ve.message : "系统模板加载失败")
            } finally {
                Y(!1)
            }
        }, le = async ve => {
            try {
                const dt = await Q(`/admin/cc-disguise-templates/${ve.id}`);
                b("edit"), B(dt), j(dt.name), D(dt.description ?? ""), N(dt.source), E(dt.source_ua ?? ""), A(JSON.stringify(dt.tools ?? [], null, 2)), G(JSON.stringify(dt.system_blocks ?? [], null, 2)), K(""), L(dt.tls_profile_id ?? ""), x(!0)
            } catch (dt) {
                a({
                    message: dt instanceof Error ? dt.message : "加载详情失败",
                    tone: "err"
                })
            }
        }, Ue = async () => {
            const ve = y.trim();
            if (!ve) {
                K("请填写名称");
                return
            }
            let dt, Ut;
            try {
                dt = JSON.parse(M)
            } catch {
                K("tools 不是合法 JSON");
                return
            }
            try {
                Ut = z.trim() ? JSON.parse(z) : []
            } catch {
                K("system_blocks 不是合法 JSON");
                return
            }
            const ct = {
                name: ve,
                description: k.trim() || null,
                source_ua: S.trim() || null,
                tools: dt,
                system_blocks: Ut,
                tls_profile_id: X || null
            };
            _ === "create" && (ct.source = O), I(!0), K("");
            try {
                _ === "edit" && g ? (await Q(`/admin/cc-disguise-templates/${g.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(ct)
                }), a({
                    message: `已更新 ${ve}`,
                    tone: "ok"
                })) : (await Q("/admin/cc-disguise-templates", {
                    method: "POST",
                    body: JSON.stringify(ct)
                }), a({
                    message: `已创建 ${ve}`,
                    tone: "ok"
                })), x(!1), await We()
            } catch (mt) {
                K(mt instanceof Error ? mt.message : "保存失败")
            } finally {
                I(!1)
            }
        }, Ze = async ve => {
            try {
                await Q(`/admin/cc-disguise-templates/${ve.id}/clone`, {
                    method: "POST",
                    body: JSON.stringify({})
                }), a({
                    message: `已克隆 ${ve.name}`,
                    tone: "ok"
                }), await We()
            } catch (dt) {
                a({
                    message: dt instanceof Error ? dt.message : "克隆失败",
                    tone: "err"
                })
            }
        }, $e = async ve => {
            if (!(ve.is_default || Me)) {
                Re(ve.id);
                try {
                    await Q(`/admin/cc-disguise-templates/${ve.id}/set-default`, {
                        method: "POST"
                    }), a({
                        message: `已将 ${ve.name} 设为默认模板`,
                        tone: "ok"
                    }), await We()
                } catch (dt) {
                    a({
                        message: dt instanceof Error ? dt.message : "设置默认模板失败",
                        tone: "err"
                    })
                } finally {
                    Re(null)
                }
            }
        }, Qe = async () => {
            if (H) {
                ye(!0);
                try {
                    const ve = await Q(`/admin/cc-disguise-templates/${H.id}`, {
                            method: "DELETE"
                        }),
                        dt = ve.unbound_accounts > 0 ? `，解绑 ${ve.unbound_accounts} 个账号` : "";
                    a({
                        message: `已删除 ${H.name}${dt}`,
                        tone: "ok"
                    }), re(null), await We()
                } catch (ve) {
                    a({
                        message: ve instanceof Error ? ve.message : "删除失败",
                        tone: "err"
                    })
                } finally {
                    ye(!1)
                }
            }
        }, Ct = [{
            key: "name",
            header: "名称",
            render: ve => {
                const dt = Rk(ve.source);
                return n.jsxs("div", {
                    className: "flex flex-col gap-0.5",
                    children: [n.jsxs("span", {
                        className: "inline-flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "text-[13px] text-[var(--ink)] font-medium",
                            children: ve.name
                        }), n.jsx(he, {
                            tone: dt.tone,
                            children: dt.label
                        }), ve.is_default && n.jsx(he, {
                            tone: "info",
                            children: "默认"
                        })]
                    }), ve.description && n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-3)]",
                        children: ve.description
                    })]
                })
            }
        }, {
            key: "source_ua",
            header: "UA",
            render: ve => ve.source_ua ? n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: ve.source_ua
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "tools",
            header: "工具",
            render: ve => {
                const dt = ve.tool_names.slice(0, 3).join(", "),
                    Ut = ve.tool_names.length > 3 ? ` +${ve.tool_names.length-3}` : "";
                return n.jsxs("div", {
                    className: "flex flex-col gap-0.5",
                    children: [n.jsx("span", {
                        className: "tabular-nums text-[var(--ink)]",
                        children: ve.tools_count
                    }), dt && n.jsxs("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)] truncate max-w-[220px]",
                        children: [dt, Ut]
                    })]
                })
            }
        }, {
            key: "system",
            header: "system",
            render: ve => n.jsx("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: ve.system_blocks_count
            })
        }, {
            key: "used_by",
            header: "绑定账号",
            render: ve => n.jsx("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: ve.used_by
            })
        }, {
            key: "updated",
            header: "更新",
            render: ve => n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: Dte(ve.updated_at)
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: ve => n.jsxs("div", {
                className: "flex items-center gap-1.5 justify-end",
                children: [n.jsx(F, {
                    size: "sm",
                    variant: ve.is_default ? "default" : "primary",
                    disabled: ve.is_default || Me !== null,
                    onClick: () => void $e(ve),
                    children: ve.is_default ? "默认模板" : Me === ve.id ? "设置中…" : "设为默认"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "default",
                    onClick: () => le(ve),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "default",
                    onClick: () => Ze(ve),
                    children: "克隆"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    onClick: () => re(ve),
                    children: "删除"
                })]
            }),
            className: "text-right"
        }];
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsx(Ete, {
            toast: i,
            onClose: () => a(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "CC 伪装模板"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "账号的 CC 指纹基线（tools + system blocks）。模板仅能从真实 CC 2.1.132+ 的 HAR 导入，或在现有模板上克隆/手动编辑。未显式绑定模板的 OAuth 账号会使用默认模板；未设置默认模板时才会被拒绝转发。"
                }), n.jsxs("p", {
                    className: "text-[12px] text-[var(--ink-3)] mt-1",
                    children: ["导入时会把 ", n.jsx("span", {
                        className: "font-mono",
                        children: "# Environment"
                    }), " 段里的 PII 替换为 ", n.jsx("span", {
                        className: "font-mono",
                        children: "{{CWD}} {{PLATFORM}} {{SHELL}} {{OS_VERSION}} {{MODEL_MARKETING}} {{MODEL_ID}} {{CUTOFF}}"
                    }), ' 占位符，请求时网关再从账号的 identity_profile 回填。CC 2.1.132 的原文（如 "Claude 4.X" / "Fast mode for..."）逐字保留。']
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => {
                        s(!0), We().finally(() => s(!1))
                    },
                    children: "刷新"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: De,
                    children: "新建模板"
                })]
            })]
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center gap-2",
            children: [FV(Te).map(ve => n.jsx("button", {
                onClick: () => h(ve.k),
                className: `px-2.5 py-1 rounded text-[11px] border transition-colors ${d===ve.k?"border-[var(--accent)] bg-[var(--accent-weak)] text-[var(--ink)] font-medium":"border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--ink-3)]"}`,
                children: ve.label
            }, ve.k)), n.jsx("div", {
                className: "ml-auto w-[240px]",
                children: n.jsx(ge, {
                    value: o,
                    onChange: ve => u(ve.target.value),
                    placeholder: "搜索名称 / UA / 工具 / 账号"
                })
            })]
        }), r ? n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: _e,
                columns: Ct,
                emptyLabel: e.length === 0 ? "暂无模板 — 请从真实 CC 2.1.132 的 HAR 导入一个。" : "无匹配结果。"
            })
        }), n.jsx(ir, {
            open: m,
            title: _ === "edit" ? `编辑 ${(g==null?void 0:g.name)??""}` : "新建 CC 伪装模板",
            onClose: () => x(!1),
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => x(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: Ue,
                    disabled: P || !y.trim(),
                    children: P ? "保存中…" : "保存"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [R && n.jsx("div", {
                    className: "border border-[var(--err)] rounded px-3 py-2 text-[12px] text-[var(--err)]",
                    children: R
                }), _ === "create" && n.jsxs("div", {
                    className: "flex items-center justify-between gap-3 border border-[var(--rule)] rounded px-3 py-2 bg-[var(--surface)]",
                    children: [n.jsxs("div", {
                        children: [n.jsx("div", {
                            className: "text-[12px] text-[var(--ink)] font-medium",
                            children: "从系统模板创建"
                        }), n.jsx("div", {
                            className: "text-[11px] text-[var(--ink-3)]",
                            children: "使用内置 CC 2.1.280 的 tools 和 system blocks 预填充表单，确认后点击保存创建。"
                        })]
                    }), n.jsx(F, {
                        variant: "default",
                        onClick: Z,
                        disabled: $,
                        children: $ ? "填充中…" : "填充"
                    })]
                }), n.jsx(te, {
                    label: "名称",
                    hint: "deployment 内唯一",
                    children: n.jsx(ge, {
                        value: y,
                        onChange: ve => {
                            j(ve.target.value), K("")
                        }
                    })
                }), n.jsx(te, {
                    label: "描述",
                    children: n.jsx(ge, {
                        value: k,
                        onChange: ve => D(ve.target.value)
                    })
                }), n.jsx(te, {
                    label: "TLS 指纹 profile",
                    hint: "账号出站时使用的 TLS 指纹；不选则不伪装",
                    children: n.jsxs("select", {
                        value: X,
                        onChange: ve => L(ve.target.value),
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] w-full",
                        children: [n.jsx("option", {
                            value: "",
                            children: "不伪装（默认）"
                        }), V.map(ve => n.jsx("option", {
                            value: ve.id,
                            children: ve.name
                        }, ve.id))]
                    })
                }), n.jsx(te, {
                    label: "来源 UA",
                    hint: "claude-cli/2.1.132 ... — 用于显示，不影响校验",
                    children: n.jsx(ge, {
                        value: S,
                        onChange: ve => E(ve.target.value)
                    })
                }), n.jsx(te, {
                    label: "Tools (JSON 数组)",
                    hint: "至少包含 3 个 CC 核心工具 [Task, Agent, Bash, Edit, Read, Write, Glob, Grep]",
                    children: n.jsx("textarea", {
                        value: M,
                        onChange: ve => A(ve.target.value),
                        rows: 12,
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] resize-vertical w-full",
                        spellCheck: !1
                    })
                }), n.jsx(te, {
                    label: "System blocks (JSON 数组，可选)",
                    hint: "运行时会把 {{CWD}} / {{PLATFORM}} / {{SHELL}} / {{OS_VERSION}} / {{MODEL_MARKETING}} / {{MODEL_ID}} / {{CUTOFF}} 替换为绑定账号的 identity_profile 值。billing-header 会自动过滤。",
                    children: n.jsx("textarea", {
                        value: z,
                        onChange: ve => G(ve.target.value),
                        rows: 6,
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] resize-vertical w-full",
                        spellCheck: !1
                    })
                }), (() => {
                    const ve = Nte(z),
                        dt = Object.values(ve.found).some(ct => ct.count > 0),
                        Ut = sx.filter(ct => ve.found[ct].count === 0);
                    return !dt && ve.unknown.length === 0 ? n.jsx("div", {
                        className: "text-[11px] text-[var(--warn)] border border-[var(--warn)] rounded px-2.5 py-2",
                        children: '此模板未检测到任何占位符 —— 通常说明它是老版 `# Environment` 剥离版（会在请求中露出"没有 Environment 段"这个负指纹），或手动填写时漏了占位符。建议从最新 HAR 重新导入。'
                    }) : n.jsxs("div", {
                        className: "border border-[var(--rule)] rounded px-2.5 py-2 space-y-1.5",
                        children: [n.jsx("div", {
                            className: "text-[11px] text-[var(--ink-3)]",
                            children: "已识别的占位符（runtime 由 identity_profile / body.model 填充，失败回退到下面的默认值）"
                        }), n.jsx("div", {
                            className: "flex flex-col gap-1",
                            children: sx.map(ct => {
                                const mt = ve.found[ct],
                                    q = mt.count > 0;
                                return n.jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [n.jsxs("span", {
                                        title: kte[ct],
                                        className: `font-mono text-[10px] px-1.5 py-[2px] rounded border ${q?"border-[var(--ok)] text-[var(--ok)] bg-[var(--ok-weak,rgba(0,128,0,0.08))]":"border-[var(--rule)] text-[var(--ink-3)]"}`,
                                        children: [`{{${ct}}}`, q && mt.count > 1 ? ` ×${mt.count}` : ""]
                                    }), q && mt.defaults.length > 0 && n.jsxs("span", {
                                        className: "font-mono text-[10px] text-[var(--ink-3)] truncate",
                                        title: mt.defaults.join(" / "),
                                        children: ["默认 → ", mt.defaults[0], mt.defaults.length > 1 ? ` (+${mt.defaults.length-1})` : ""]
                                    }), q && mt.defaults.length === 0 && n.jsx("span", {
                                        className: "text-[10px] text-[var(--warn)]",
                                        children: "无默认值 → runtime 失败时会丢弃该占位符"
                                    })]
                                }, ct)
                            })
                        }), Ut.length > 0 && n.jsxs("div", {
                            className: "text-[11px] text-[var(--warn)]",
                            children: ["模板缺少：", Ut.map(ct => `{{${ct}}}`).join(" "), " —— 这些字段不会在请求中出现（CC 版本指纹缺口）。"]
                        }), ve.missingDefaults.length > 0 && n.jsxs("div", {
                            className: "text-[11px] text-[var(--warn)]",
                            children: ["无默认值占位符：", ve.missingDefaults.map(ct => `{{${ct}}}`).join(" "), " —— 建议改为 ", "{", "{", "KEY|fallback", "}", "}", "  的形式。"]
                        }), ve.unknown.length > 0 && n.jsxs("div", {
                            className: "text-[11px] text-[var(--err)]",
                            children: ["未知占位符 ", ve.unknown.map(ct => `{{${ct}}}`).join(" "), " —— 网关不会替换，会原样发出去。检查拼写或更新网关端列表。"]
                        })]
                    })
                })(), _ === "edit" && g && g.bound_accounts.length > 0 && n.jsx(te, {
                    label: "已绑定账号",
                    hint: "编辑后下次 gateway reload 生效",
                    children: n.jsx("div", {
                        className: "flex flex-wrap gap-1.5",
                        children: g.bound_accounts.map(ve => n.jsx("span", {
                            className: "font-mono text-[11px] px-2 py-[2px] rounded bg-[var(--mute-bg)] text-[var(--ink-2)] border border-[var(--rule)]",
                            children: ve.name
                        }, ve.id))
                    })
                })]
            })
        }), n.jsx(ir, {
            open: !!H,
            title: "删除模板",
            onClose: () => re(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => re(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "danger",
                    onClick: Qe,
                    disabled: ue,
                    children: ue ? "删除中…" : "确认删除"
                })]
            }),
            children: n.jsxs("div", {
                className: "text-[13px] text-[var(--ink-2)] space-y-2",
                children: [n.jsxs("p", {
                    children: ["即将删除 ", n.jsx("span", {
                        className: "font-mono text-[var(--ink)]",
                        children: H == null ? void 0 : H.name
                    }), "。"]
                }), H && H.used_by > 0 && n.jsxs("p", {
                    className: "text-[12px] text-[var(--warn)]",
                    children: ["当前有 ", H.used_by, " 个账号绑定到此模板 — 删除后会解绑，这些账号在重新绑定模板前会 503。"]
                })]
            })
        })]
    })
}
const RT = "bg-card rounded-[14px] shadow-[var(--shadow-elev)] p-5",
    zv = "w-full px-3 py-2 border border-border rounded-lg text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[var(--color-blue)]/30 focus:border-[var(--color-blue)] transition-colors",
    IT = "px-4 py-2 bg-[var(--color-blue)] text-white text-[13px] font-medium rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors",
    Gv = "px-3 py-1.5 text-[12px] font-medium text-[var(--color-blue)] bg-[var(--color-blue)]/5 rounded-lg hover:bg-[var(--color-blue)]/10 transition-colors",
    Ate = "px-3 py-1.5 text-[12px] font-medium text-[var(--color-red)] bg-[var(--color-red)]/5 rounded-lg hover:bg-[var(--color-red)]/10 transition-colors",
    FT = [{
        key: "cipher_suites",
        label: "密码套件"
    }, {
        key: "curves",
        label: "曲线"
    }, {
        key: "point_formats",
        label: "点格式"
    }, {
        key: "signature_algorithms",
        label: "签名算法"
    }, {
        key: "alpn_protocols",
        label: "ALPN"
    }, {
        key: "supported_versions",
        label: "TLS 版本"
    }, {
        key: "key_share_groups",
        label: "key share 组"
    }, {
        key: "psk_modes",
        label: "PSK 模式"
    }, {
        key: "extensions",
        label: "扩展"
    }],
    Tte = ["cipher_suites", "curves", "point_formats", "signature_algorithms", "alpn_protocols", "supported_versions", "key_share_groups", "psk_modes", "extensions"];

