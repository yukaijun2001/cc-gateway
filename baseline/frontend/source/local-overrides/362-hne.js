function hne() {
    const [e, t] = Ud(), r = e.get("tab"), s = sne(r) ? r : "active", [i, a] = p.useState([]), [o, u] = p.useState([]), [d, h] = p.useState(nne), [m, x] = p.useState([]), [g, B] = p.useState([]), [_, b] = p.useState(!1), [y, j] = p.useState(null), [k, D] = p.useState(null), [O, N] = p.useState(!1), [S, E] = p.useState(null), [M, A] = p.useState(mP), [z, G] = p.useState(!1), [R, K] = p.useState(null), [P, I] = p.useState(pP), [$, Y] = p.useState(null), [V, W] = p.useState(!1), [X, L] = p.useState(null), H = p.useCallback(async () => {
        const [q, pe, ke] = await Promise.all([Q("/admin/alerts/rules"), Q("/admin/alerts/channels"), Q("/admin/groups")]);
        a(Fh(q, ["items", "rules"])), u(Fh(pe, ["items", "channels"])), B(Fh(ke, ["items", "groups"]))
    }, []), re = p.useCallback(async () => {
        const q = await Q("/admin/alerts/channels");
        u(Fh(q, ["items", "channels"]))
    }, []), ue = p.useCallback(async () => {
        var wt;
        const [q, pe] = await Promise.all([Q("/admin/alerts/summary"), Q("/admin/alerts/rules")]), ke = OB((wt = OB(q)) == null ? void 0 : wt.summary);
        h({
            normal: Number((ke == null ? void 0 : ke.normal) ?? 0),
            pending: Number((ke == null ? void 0 : ke.pending) ?? 0),
            firing: Number((ke == null ? void 0 : ke.firing) ?? 0),
            unacknowledged: Number((ke == null ? void 0 : ke.unacknowledged) ?? 0),
            data_unavailable: Number((ke == null ? void 0 : ke.data_unavailable) ?? 0),
            failed_deliveries: Number((ke == null ? void 0 : ke.failed_deliveries) ?? 0)
        }), a(Fh(pe, ["items", "rules"]))
    }, []), ye = p.useCallback(async () => {
        const q = await Q("/admin/alerts/deliveries?limit=100");
        x(Fh(q, ["items", "deliveries"]))
    }, []), Me = p.useCallback(async () => {
        b(!0), j(null);
        try {
            s === "rules" ? await H() : s === "channels" ? await re() : s === "deliveries" ? await ye() : await ue()
        } catch (q) {
            j(q instanceof Error ? q.message : "加载告警数据失败")
        } finally {
            b(!1)
        }
    }, [re, ye, ue, H, s]);
    p.useEffect(() => {
        Me()
    }, [Me]);
    const Re = q => {
            t({
                tab: q
            }, {
                replace: !0
            })
        },
        We = () => {
            E(null), A({
                ...mP,
                channel_ids: []
            }), Y(null), N(!0)
        },
        _e = q => {
            E(q), A({
                name: q.name,
                metric: q.metric,
                scope_type: q.scope_type,
                scope_id: q.scope_id ?? "",
                operator: q.operator,
                threshold: String(q.threshold),
                duration_seconds: String(q.duration_seconds),
                severity: q.severity,
                channel_ids: [...q.channel_ids ?? []],
                enabled: q.enabled
            }), Y(null), N(!0)
        },
        Te = async () => {
            if (!M.threshold.trim()) return Y("请填写阈值");
            if (!M.duration_seconds.trim()) return Y("请填写持续时间");
            const q = Number(M.threshold),
                pe = Number(M.duration_seconds);
            if (!M.name.trim()) return Y("请填写规则名称");
            if (M.scope_type === "group" && !M.scope_id) return Y("请选择账号组");
            if (!Number.isFinite(q) || q < 0) return Y("阈值必须是大于或等于 0 的数字");
            if (!Number.isInteger(pe) || pe < 0) return Y("持续时间必须是大于或等于 0 的整数");
            if (M.channel_ids.length === 0) return Y("请至少选择一个通知渠道");
            if (M.enabled && o.some(ke => M.channel_ids.includes(ke.id) && !ke.enabled)) return Y("启用规则不能使用已停用的通知渠道");
            W(!0), Y(null);
            try {
                const ke = JSON.stringify({
                    name: M.name.trim(),
                    metric: M.metric,
                    scope_type: M.scope_type,
                    scope_id: M.scope_type === "group" ? M.scope_id : null,
                    operator: M.operator,
                    threshold: q,
                    duration_seconds: pe,
                    severity: M.severity,
                    channel_ids: M.channel_ids,
                    enabled: M.enabled
                });
                S ? await Q(`/admin/alerts/rules/${S.id}`, {
                    method: "PUT",
                    body: ke
                }) : await Q("/admin/alerts/rules", {
                    method: "POST",
                    body: ke
                }), N(!1), D({
                    message: S ? "告警规则已更新" : "告警规则已创建",
                    tone: "ok"
                }), await H()
            } catch (ke) {
                Y(ke instanceof Error ? ke.message : "保存规则失败")
            } finally {
                W(!1)
            }
        }, De = async q => {
            if (window.confirm(`确认删除告警规则“${q.name}”？`)) {
                L(q.id);
                try {
                    await Q(`/admin/alerts/rules/${q.id}`, {
                        method: "DELETE"
                    }), D({
                        message: "告警规则已删除",
                        tone: "ok"
                    }), await H()
                } catch (pe) {
                    D({
                        message: pe instanceof Error ? pe.message : "删除规则失败",
                        tone: "err"
                    })
                } finally {
                    L(null)
                }
            }
        }, Z = () => {
            K(null), I({
                ...pP
            }), Y(null), G(!0)
        }, le = q => {
            K(q), I({
                name: q.name,
                type: q.type === "email" ? "email" : "webhook",
                preset: q.preset ?? "custom",
                url: "",
                recipients: "",
                subject: "",
                headers: "",
                body_template: "",
                enabled: q.enabled
            }), Y(null), G(!0)
        }, Ue = q => {
            if (q === "email") { I(ke => ({ ...ke, type: "email", preset: "email", url: "", recipients: "", subject: "{{alert_title}}", headers: "", body_template: "{{alert_content}}" })); return }
            const pe = o_[q];
            I(ke => ({
                ...ke,
                type: "webhook",
                preset: q,
                headers: pe.headers,
                body_template: pe.body
            }))
        }, Ze = async () => {
            if (!P.name.trim()) return Y("请填写渠道名称");
            if (P.type === "email") {
                if (!R && !P.recipients.trim()) return Y("请填写邮件接收地址");
                const payload = { name: P.name.trim(), type: "email", preset: "email", enabled: P.enabled };
                P.subject?.trim() && (payload.subject = P.subject.trim());
                P.body_template?.trim() && (payload.body_template = P.body_template.trim());
                P.recipients.trim() && (payload.recipients = P.recipients.trim());
                W(!0), Y(null);
                try {
                    R ? await Q(`/admin/alerts/channels/${R.id}`, { method: "PUT", body: JSON.stringify(payload) }) : await Q("/admin/alerts/channels", { method: "POST", body: JSON.stringify(payload) });
                    G(!1), D({ message: R ? "邮件渠道已更新" : "邮件渠道已创建", tone: "ok" }), await re()
                } catch (error) { Y(error instanceof Error ? error.message : "保存邮件渠道失败") }
                finally { W(!1) }
                return
            }
            if (!R && !P.url.trim()) return Y("请填写 Webhook 地址");
            if (R && P.url.trim() && (!P.headers.trim() || !P.body_template.trim())) return Y("修改 Webhook 地址时，请同时重新填写请求头和请求体模板，避免旧凭据发送到新地址");
            let q;
            if (P.headers.trim()) try {
                const ke = JSON.parse(P.headers),
                    wt = OB(ke);
                if (!wt) return Y("请求头必须是 JSON 对象");
                q = wt
            } catch {
                return Y("请求头不是有效的 JSON")
            }
            if (P.body_template.trim()) try {
                JSON.parse(P.body_template)
            } catch {
                return Y("请求体模板必须保持有效的 JSON 格式")
            } else if (!R) return Y("请填写请求体模板");
            const pe = {
                name: P.name.trim(),
                type: "webhook",
                preset: P.preset,
                enabled: P.enabled
            };
            P.url.trim() && (pe.url = P.url.trim()), q && (pe.headers = q), P.body_template.trim() && (pe.body_template = P.body_template.trim()), W(!0), Y(null);
            try {
                const ke = JSON.stringify(pe);
                R ? await Q(`/admin/alerts/channels/${R.id}`, {
                    method: "PUT",
                    body: ke
                }) : await Q("/admin/alerts/channels", {
                    method: "POST",
                    body: ke
                }), G(!1), D({
                    message: R ? "通知渠道已更新" : "通知渠道已创建",
                    tone: "ok"
                }), await re()
            } catch (ke) {
                Y(ke instanceof Error ? ke.message : "保存渠道失败")
            } finally {
                W(!1)
            }
        }, $e = async q => {
            L(q.id);
            try {
                const result = await Q(`/admin/alerts/channels/${q.id}/test`, {
                    method: "POST"
                });
                if (!result.ok) throw Error(result.error || "测试通知发送失败");
                D({
                    message: q.type === "email" ? "测试邮件已被 SMTP 服务接受（不代表已进入收件箱）" : `测试消息已成功发送到“${q.name}”`,
                    tone: "ok"
                }), await re()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "测试发送失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, Qe = async q => {
            if (window.confirm(`确认删除通知渠道“${q.name}”？`)) {
                L(q.id);
                try {
                    await Q(`/admin/alerts/channels/${q.id}`, {
                        method: "DELETE"
                    }), D({
                        message: "通知渠道已删除",
                        tone: "ok"
                    }), await re()
                } catch (pe) {
                    D({
                        message: pe instanceof Error ? pe.message : "删除渠道失败",
                        tone: "err"
                    })
                } finally {
                    L(null)
                }
            }
        }, Ct = async q => {
            L(q.id);
            try {
                await Q(`/admin/alerts/rules/${q.id}/ack`, {
                    method: "POST"
                }), D({
                    message: "告警已确认",
                    tone: "ok"
                }), await ue()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "确认告警失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, ve = async q => {
            L(q.id);
            try {
                const result = await Q(`/admin/alerts/deliveries/${q.id}/retry`, {
                    method: "POST"
                });
                if (!result.ok) throw Error(result.error || "重试投递失败");
                D({
                    message: "重试投递成功",
                    tone: "ok"
                }), await ye()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "重试投递失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, dt = [{
            key: "name",
            header: "规则",
            render: q => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "font-medium text-[var(--ink)]",
                    children: q.name
                }), n.jsx("div", {
                    className: "mt-0.5 font-mono text-[10px] text-[var(--ink-3)]",
                    children: q.scope_type === "group" ? q.scope_name ?? "指定分组" : "全部账号池"
                })]
            })
        }, {
            key: "condition",
            header: "触发条件",
            render: q => n.jsxs("span", {
                className: "font-mono tabular-nums",
                children: [ane(q.metric), " ", lne(q.operator), " ", q.threshold, "，持续 ", ine(q.duration_seconds)]
            })
        }, {
            key: "severity",
            header: "级别",
            render: q => xP(q.severity)
        }, {
            key: "channels",
            header: "渠道",
            render: q => {
                var pe;
                return n.jsxs("span", {
                    className: "tabular-nums text-[var(--ink-2)]",
                    children: [((pe = q.channel_ids) == null ? void 0 : pe.length) ?? 0, " 个"]
                })
            }
        }, {
            key: "status",
            header: "状态",
            render: q => une(q)
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            className: "text-right whitespace-nowrap",
            render: q => n.jsxs("div", {
                className: "flex justify-end gap-1.5",
                children: [n.jsx(F, {
                    size: "sm",
                    onClick: () => _e(q),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    disabled: X === q.id,
                    onClick: () => void De(q),
                    children: "删除"
                })]
            })
        }], Ut = [{
            key: "name",
            header: "渠道",
            render: q => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "font-medium text-[var(--ink)]",
                    children: q.name
                }), n.jsx("div", {
                    className: "mt-0.5 font-mono text-[10px] text-[var(--ink-3)]",
                    children: e1[q.preset] ?? "Webhook"
                })]
            })
        }, {
            key: "endpoint",
            header: "地址",
            render: q => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: q.type === "email" ? `${q.recipient_count || 0} 个收件人` : q.url_masked || "已安全配置"
            })
        }, {
            key: "tested",
            header: "最近测试",
            render: q => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[var(--ink-2)]",
                    children: t1(q.last_tested_at)
                }), q.last_error && n.jsx("div", {
                    className: "mt-0.5 max-w-[260px] truncate text-[10px] text-[var(--err)]",
                    title: q.last_error,
                    children: q.last_error
                })]
            })
        }, {
            key: "status",
            header: "状态",
            render: q => q.enabled ? n.jsx(he, {
                tone: "ok",
                children: "已启用"
            }) : n.jsx(he, {
                tone: "mute",
                children: "已停用"
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            className: "text-right whitespace-nowrap",
            render: q => n.jsxs("div", {
                className: "flex justify-end gap-1.5",
                children: [n.jsx(F, {
                    size: "sm",
                    disabled: X === q.id,
                    onClick: () => void $e(q),
                    children: "测试"
                }), n.jsx(F, {
                    size: "sm",
                    onClick: () => le(q),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    disabled: X === q.id,
                    onClick: () => void Qe(q),
                    children: "删除"
                })]
            })
        }], ct = [{
            key: "alert",
            header: "告警",
            render: q => n.jsxs("div", {
                children: [n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [xP(q.severity), n.jsx("span", {
                        className: "font-medium",
                        children: q.name
                    })]
                }), n.jsx("div", {
                    className: "mt-1 text-[10px] text-[var(--ink-3)]",
                    children: q.scope_name ?? "全部账号池"
                })]
            })
        }, {
            key: "value",
            header: "当前值 / 阈值",
            render: q => n.jsxs("div", {
                className: "font-mono tabular-nums",
                children: [n.jsxs("div", {
                    children: [q.data_status === "ok" ? q.last_value ?? "—" : "—", " / ", q.threshold]
                }), q.data_status !== "ok" && q.last_value !== null && q.last_value !== void 0 && n.jsxs("div", {
                    className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                    children: ["上次：", q.last_value]
                })]
            })
        }, {
            key: "firing_since",
            header: "触发时间",
            render: q => n.jsx("span", {
                className: "whitespace-nowrap text-[var(--ink-2)]",
                children: t1(q.firing_since)
            })
        }, {
            key: "status",
            header: "状态",
            render: q => q.data_status !== "ok" ? n.jsx(he, {
                tone: "warn",
                children: "指标不可用"
            }) : q.ack_at ? n.jsx(he, {
                tone: "info",
                children: "已确认"
            }) : n.jsx(he, {
                tone: "err",
                children: "告警中"
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            className: "text-right",
            render: q => q.ack_at ? n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            }) : n.jsx(F, {
                size: "sm",
                disabled: X === q.id,
                onClick: () => void Ct(q),
                children: "确认"
            })
        }], mt = [{
            key: "created_at",
            header: "时间",
            render: q => n.jsx("span", {
                className: "whitespace-nowrap text-[var(--ink-2)]",
                children: t1(q.created_at)
            })
        }, {
            key: "rule",
            header: "告警",
            render: q => q.rule_name ?? "测试消息"
        }, {
            key: "event",
            header: "类型",
            render: q => cne(q.event_type)
        }, {
            key: "channel",
            header: "渠道",
            render: q => q.channel_name ?? "—"
        }, {
            key: "status",
            header: "结果",
            render: q => n.jsx(he, {
                tone: one(q.status),
                children: q.status
            })
        }, {
            key: "attempts",
            header: "尝试",
            render: q => n.jsx("span", {
                className: "font-mono tabular-nums",
                children: q.attempts ?? 0
            })
        }, {
            key: "detail",
            header: "说明",
            className: "max-w-[320px]",
            render: q => n.jsx("span", {
                className: q.last_error ? "block truncate text-[var(--err)]" : "text-[var(--ink-3)]",
                title: q.last_error ?? "",
                children: q.last_error ?? (q.http_status ? `HTTP ${q.http_status}` : "—")
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            className: "text-right",
            render: q => q.status === "failed" && q.retryable ? n.jsx(F, {
                size: "sm",
                disabled: X === q.id,
                onClick: () => void ve(q),
                children: "重试"
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: q.status === "failed" ? "已过期" : "—"
            })
        }];
    return n.jsxs("div", {
        className: "mx-auto max-w-[1200px] space-y-6",
        children: [n.jsx(dne, {
            toast: k,
            onClose: () => D(null)
        }), n.jsxs("header", {
            className: "flex flex-wrap items-end justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: "告警中心"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--ink-3)]",
                    children: "账号池规则、Webhook 渠道与投递结果，仅管理员可见。"
                })]
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsx(F, {
                    size: "sm",
                    onClick: () => void Me(),
                    disabled: _,
                    children: "刷新"
                }), s === "rules" && n.jsx(F, {
                    variant: "primary",
                    onClick: We,
                    children: "新建规则"
                }), s === "channels" && n.jsx(F, {
                    variant: "primary",
                    onClick: Z,
                    children: "新建渠道"
                })]
            })]
        }), n.jsx("div", {
            className: "overflow-x-auto pb-1",
            children: n.jsx(_r, {
                value: s,
                onChange: Re,
                options: tne
            })
        }), y && n.jsxs("div", {
            className: "rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: ["加载告警数据失败：", y]
        }), n.jsx("div", {
            className: "overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]",
            children: _ ? n.jsx("div", {
                className: "p-8 text-center text-[12px] text-[var(--ink-3)]",
                children: "Loading…"
            }) : s === "active" ? n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "grid grid-cols-2 border-b border-[var(--rule)] sm:grid-cols-3 lg:grid-cols-6",
                    children: [
                        ["告警中", d.firing],
                        ["未确认", d.unacknowledged],
                        ["等待触发", d.pending],
                        ["正常规则", d.normal],
                        ["指标未就绪", d.data_unavailable],
                        ["24h 投递失败", d.failed_deliveries]
                    ].map(([q, pe]) => n.jsxs("div", {
                        className: "border-r border-[var(--rule)] px-3 py-3 last:border-r-0",
                        children: [n.jsx("div", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: q
                        }), n.jsx("div", {
                            className: "mt-1 font-mono text-[18px] tabular-nums text-[var(--ink)]",
                            children: pe
                        })]
                    }, String(q)))
                }), n.jsx(Sr, {
                    rows: i.filter(q => q.current_state === "firing"),
                    columns: ct,
                    emptyLabel: "当前没有触发中的告警。",
                    density: "comfortable"
                })]
            }) : s === "rules" ? n.jsx(Sr, {
                rows: i,
                columns: dt,
                emptyLabel: "暂无告警规则。点击“新建规则”开始配置。",
                density: "comfortable"
            }) : s === "channels" ? n.jsx(Sr, {
                rows: o,
                columns: Ut,
                emptyLabel: "暂无通知渠道。点击“新建渠道”配置 Webhook。",
                density: "comfortable"
            }) : n.jsx(Sr, {
                rows: m,
                columns: mt,
                emptyLabel: "暂无投递记录。",
                density: "comfortable"
            })
        }), n.jsxs(ir, {
            open: O,
            title: S ? "编辑告警规则" : "新建告警规则",
            onClose: () => N(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    onClick: () => N(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: V,
                    onClick: () => void Te(),
                    children: V ? "保存中…" : "保存"
                })]
            }),
            children: [n.jsxs("div", {
                className: "grid gap-4 sm:grid-cols-2",
                children: [n.jsx(te, {
                    label: "规则名称",
                    className: "sm:col-span-2",
                    children: n.jsx(ge, {
                        value: M.name,
                        onChange: q => A({
                            ...M,
                            name: q.target.value
                        }),
                        placeholder: "例如：主账号组可用账号不足"
                    })
                }), n.jsx(te, {
                    label: "指标",
                    children: n.jsxs(nt, {
                        value: M.metric,
                        onChange: q => A({
                            ...M,
                            metric: q.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "available_accounts",
                            children: "可用账号数"
                        }), n.jsx("option", {
                            value: "rpm",
                            children: "RPM"
                        })]
                    })
                }), n.jsx(te, {
                    label: "范围",
                    children: n.jsxs(nt, {
                        value: M.scope_type,
                        onChange: q => A({
                            ...M,
                            scope_type: q.target.value,
                            scope_id: ""
                        }),
                        children: [n.jsx("option", {
                            value: "all",
                            children: "全部账号池"
                        }), n.jsx("option", {
                            value: "group",
                            children: "指定账号组"
                        })]
                    })
                }), M.scope_type === "group" && n.jsx(te, {
                    label: "账号组",
                    className: "sm:col-span-2",
                    children: n.jsxs(nt, {
                        value: M.scope_id,
                        onChange: q => A({
                            ...M,
                            scope_id: q.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "请选择账号组"
                        }), g.map(q => n.jsx("option", {
                            value: q.id,
                            children: q.name
                        }, q.id))]
                    })
                }), n.jsx(te, {
                    label: "条件",
                    children: n.jsxs(nt, {
                        value: M.operator,
                        onChange: q => A({
                            ...M,
                            operator: q.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "lt",
                            children: "小于"
                        }), n.jsx("option", {
                            value: "gt",
                            children: "大于"
                        })]
                    })
                }), n.jsx(te, {
                    label: "阈值",
                    children: n.jsx(ge, {
                        type: "number",
                        min: "0",
                        step: "1",
                        value: M.threshold,
                        onChange: q => A({
                            ...M,
                            threshold: q.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "持续时间（秒）",
                    hint: "填 0 表示满足条件后立即触发。",
                    children: n.jsx(ge, {
                        type: "number",
                        min: "0",
                        step: "1",
                        value: M.duration_seconds,
                        onChange: q => A({
                            ...M,
                            duration_seconds: q.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "级别",
                    children: n.jsxs(nt, {
                        value: M.severity,
                        onChange: q => A({
                            ...M,
                            severity: q.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "warning",
                            children: "警告"
                        }), n.jsx("option", {
                            value: "critical",
                            children: "严重"
                        })]
                    })
                }), n.jsx(te, {
                    label: "通知渠道",
                    className: "sm:col-span-2",
                    hint: "每条规则至少选择一个通知渠道。",
                    children: n.jsx("div", {
                        className: "flex min-h-9 flex-wrap gap-x-4 gap-y-2 rounded border border-[var(--rule)] px-3 py-2",
                        children: o.length === 0 ? n.jsx("span", {
                            className: "text-[11px] text-[var(--ink-3)]",
                            children: "暂无渠道，请先到“通知渠道”页签创建。"
                        }) : o.map(q => n.jsx(bt, {
                            label: `${q.name}${q.enabled?"":"（已停用）"}`,
                            checked: M.channel_ids.includes(q.id),
                            disabled: !q.enabled && !M.channel_ids.includes(q.id),
                            onChange: pe => A(ke => ({
                                ...ke,
                                channel_ids: pe.target.checked ? [...ke.channel_ids, q.id] : ke.channel_ids.filter(wt => wt !== q.id)
                            }))
                        }, q.id))
                    })
                }), n.jsx("div", {
                    className: "sm:col-span-2",
                    children: n.jsx(bi, {
                        label: "启用规则",
                        checked: M.enabled,
                        onChange: q => A({
                            ...M,
                            enabled: q.target.checked
                        })
                    })
                })]
            }), $ && n.jsx("div", {
                className: "mt-4 rounded border border-[var(--err)] px-3 py-2 text-[12px] text-[var(--err)]",
                children: $
            })]
        }), n.jsxs(ir, {
            open: z,
            title: R ? "编辑通知渠道" : "新建通知渠道",
            onClose: () => G(!1),
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    onClick: () => G(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: V,
                    onClick: () => void Ze(),
                    children: V ? "保存中…" : "保存"
                })]
            }),
            children: [n.jsxs("div", {
                className: "grid gap-4 sm:grid-cols-2",
                children: [n.jsx(te, {
                    label: "渠道名称",
                    children: n.jsx(ge, {
                        value: P.name,
                        onChange: q => I({
                            ...P,
                            name: q.target.value
                        }),
                        placeholder: "例如：运维手机"
                    })
                }), n.jsx(te, {
                    label: "渠道类型 / Webhook 模板",
                    children: n.jsx(nt, {
                        value: P.preset,
                        onChange: q => Ue(q.target.value),
                        children: Object.keys(e1).map(q => n.jsx("option", {
                            value: q,
                            children: e1[q]
                        }, q))
                    })
                }), P.type === "email" && n.jsx(te, { label: "收件人邮箱", className: "sm:col-span-2", hint: R ? "留空保留现有收件人；重新填写可替换。" : "多个地址用逗号、分号或换行分隔。", children: n.jsx(ge, { type: "text", value: P.recipients, onChange: q => I({ ...P, recipients: q.target.value }), placeholder: R ? "留空保留现有收件人" : "ops@example.com" }) }), P.type === "email" && n.jsx(te, { label: "邮件主题模板", className: "sm:col-span-2", children: n.jsx(ge, { value: P.subject, onChange: q => I({ ...P, subject: q.target.value }) }) }), P.type !== "email" && n.jsx(te, {
                    label: "Webhook 地址",
                    className: "sm:col-span-2",
                    hint: R ? "地址已加密保存且不会回显；留空表示保持原值。" : "Bark Key、机器人 Token 等可放在地址中，保存后不再回显。",
                    children: n.jsx(ge, {
                        type: "password",
                        autoComplete: "new-password",
                        value: P.url,
                        onChange: q => I({
                            ...P,
                            url: q.target.value
                        }),
                        placeholder: R ? "留空保持现有地址" : "https://…"
                    })
                }), P.type !== "email" && n.jsx(te, {
                    label: "请求头 JSON",
                    className: "sm:col-span-2",
                    hint: R ? "可能包含 Token，因此不会回显；留空表示保持原值。" : "如需鉴权，请在此添加 Authorization 等请求头。",
                    children: n.jsx("textarea", {
                        rows: 4,
                        spellCheck: !1,
                        value: P.headers,
                        onChange: q => I({
                            ...P,
                            headers: q.target.value
                        }),
                        placeholder: R ? "留空保持现有请求头" : '{ "Content-Type": "application/json" }',
                        className: "w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                    })
                }), n.jsx(te, {
                    label: "请求体模板",
                    className: "sm:col-span-2",
                    hint: "模板会加密保存且不回显；仅支持白名单变量。编辑时留空表示保持原值。",
                    children: n.jsx("textarea", {
                        rows: 10,
                        spellCheck: !1,
                        value: P.body_template,
                        onChange: q => I({
                            ...P,
                            body_template: q.target.value
                        }),
                        placeholder: R ? "留空保持现有请求体模板" : o_.standard.body,
                        className: "w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[11px] leading-5 text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                    })
                }), n.jsxs("div", {
                    className: "sm:col-span-2 rounded bg-[var(--rule-2)] px-3 py-2 font-mono text-[10px] leading-5 text-[var(--ink-3)]",
                    children: ["可用变量：", "{{event_id}}", " · ", "{{event_type}}", " · ", "{{alert_title}}", " · ", "{{alert_content}}", " · ", "{{severity}}", " · ", "{{rule_name}}", " · ", "{{metric}}", " · ", "{{scope_name}}", " · ", "{{current_value}}", " · ", "{{threshold}}", " · ", "{{opened_at}}", " · ", "{{alert_url}}"]
                }), n.jsx("div", {
                    className: "sm:col-span-2",
                    children: n.jsx(bi, {
                        label: "启用渠道",
                        checked: P.enabled,
                        onChange: q => I({
                            ...P,
                            enabled: q.target.checked
                        })
                    })
                })]
            }), $ && n.jsx("div", {
                className: "mt-4 rounded border border-[var(--err)] px-3 py-2 text-[12px] text-[var(--err)]",
                children: $
            })]
        })]
    })
}
const A6 = {
    "plan.create": {
        label: "创建套餐",
        tone: "accent"
    },
    "plan.update": {
        label: "修改套餐",
        tone: "info"
    },
    "plan.delete": {
        label: "删除套餐",
        tone: "err"
    },
    "plan.assign_user": {
        label: "分配套餐",
        tone: "info"
    },
    "account.create": {
        label: "新增账号",
        tone: "accent"
    },
    "account.update": {
        label: "修改账号",
        tone: "info"
    },
    "account.enable": {
        label: "启用账号",
        tone: "ok"
    },
    "account.disable": {
        label: "禁用账号",
        tone: "warn"
    },
    "account.delete": {
        label: "删除账号",
        tone: "err"
    },
    "account.reset_token": {
        label: "重置 Token",
        tone: "warn"
    },
    "oauth_account.create": {
        label: "新增账号",
        tone: "accent"
    },
    "oauth_account.update": {
        label: "修改账号",
        tone: "info"
    },
    "oauth_account.enable": {
        label: "启用账号",
        tone: "ok"
    },
    "oauth_account.disable": {
        label: "禁用账号",
        tone: "warn"
    },
    "oauth_account.delete": {
        label: "删除账号",
        tone: "err"
    },
    "group.create": {
        label: "创建账号组",
        tone: "accent"
    },
    "group.update": {
        label: "修改账号组",
        tone: "info"
    },
    "group.delete": {
        label: "删除账号组",
        tone: "err"
    },
    "group.assign_account": {
        label: "账号换组",
        tone: "info"
    },
    "group.assign_client": {
        label: "客户端换组",
        tone: "info"
    },
    "user.register": {
        label: "用户注册",
        tone: "mute"
    },
    "user.ban": {
        label: "封禁用户",
        tone: "err"
    },
    "user.unban": {
        label: "解封用户",
        tone: "ok"
    },
    "user.grant_role": {
        label: "提升管理员",
        tone: "warn"
    },
    "user.revoke_role": {
        label: "撤销管理员",
        tone: "warn"
    },
    "user.delete": {
        label: "删除用户",
        tone: "err"
    },
    "subscription.grant": {
        label: "授予订阅",
        tone: "ok"
    },
    "subscription.revoke": {
        label: "撤销订阅",
        tone: "warn"
    },
    "subscription.adjust_balance": {
        label: "调整余额",
        tone: "info"
    },
    "client.create": {
        label: "新建 Client",
        tone: "accent"
    },
    "client.update": {
        label: "修改 Client",
        tone: "info"
    },
    "client.revoke": {
        label: "撤销 Client",
        tone: "warn"
    },
    "client.rotate_key": {
        label: "轮换 Key",
        tone: "warn"
    },
    "client.ip_allowlist_update": {
        label: "修改 IP 白名单",
        tone: "warn"
    },
    "client.delete": {
        label: "删除 Client",
        tone: "err"
    },
    "system.reload": {
        label: "重载配置",
        tone: "mute"
    },
    "license.replace_offline": {
        label: "更换离线签名",
        tone: "warn"
    },
    "system.campaign_create": {
        label: "新建活动",
        tone: "accent"
    },
    "system.campaign_update": {
        label: "修改活动",
        tone: "info"
    },
    "campaign.create": {
        label: "新建活动",
        tone: "accent"
    },
    "campaign.update": {
        label: "修改活动",
        tone: "info"
    },
    "campaign.delete": {
        label: "删除活动",
        tone: "err"
    }
};

function gP(e) {
    return A6[e] ?? {
        label: e,
        tone: "mute"
    }
}
const fne = ["plan", "user", "oauth_account", "group", "subscription", "client", "campaign", "system", "license"],
    Qv = {
        actor: "",
        action: "",
        resource_type: "",
        since: "",
        until: ""
    },
    mne = 50;

function dp(e) {
    return String(e).padStart(2, "0")
}

function vP(e) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${dp(t.getMonth()+1)}-${dp(t.getDate())} ${dp(t.getHours())}:${dp(t.getMinutes())}:${dp(t.getSeconds())}`
}

function pne(e) {
    return e ? e.length <= 16 ? e : `${e.slice(0,8)}…${e.slice(-6)}` : "-"
}

function xne(e) {
    if (!e) return "";
    const t = new Date(`${e}T00:00:00`);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}

function gne(e) {
    if (!e) return "";
    const t = new Date(`${e}T23:59:59.999`);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}

function BP(e) {
    if (e == null) return "—";
    try {
        return JSON.stringify(e, null, 2)
    } catch {
        return String(e)
    }
}

