function Pre() {
    const [e, t] = p.useState(N6), [r, s] = p.useState(""), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState(null), [m, x] = p.useState(!0), [g, B] = p.useState(!1), [_, b] = p.useState(!1), [y, j] = p.useState(!1), [k, D] = p.useState(null), [O, N] = p.useState(null), [S, E] = p.useState(!1), [M, A] = p.useState(null), z = p.useCallback(async () => {
        x(!0);
        try {
            const H = rP(await Q("/admin/log-export/kafka"));
            t(H), s(H.brokers.join(`
`)), a(""), u(H.sasl.username), D(null), E(!1)
        } catch (H) {
            D(H instanceof Error ? H.message : "加载 Kafka 配置失败")
        } finally {
            x(!1)
        }
    }, []), G = p.useCallback(async (H = !1) => {
        H || j(!0);
        try {
            h(Nre(await Q("/admin/log-export/kafka/status"))), N(null)
        } catch (re) {
            N(re instanceof Error ? re.message : "加载运行状态失败")
        } finally {
            H || j(!1)
        }
    }, []);
    p.useEffect(() => {
        z(), G()
    }, [z, G]), p.useEffect(() => {
        const H = window.setInterval(() => void G(!0), 5e3);
        return () => window.clearInterval(H)
    }, [G]);
    const R = p.useMemo(() => e.capture.mandatory_fields.map(H => ({
            key: H,
            label: kre[H] ?? H
        })), [e.capture.mandatory_fields]),
        K = H => {
            t(re => ({
                ...re,
                capture: {
                    ...re.capture,
                    profile: H,
                    fields: H === "key_fields" ? {
                        ...rN
                    } : H === "full" ? {
                        ...Cre
                    } : re.capture.fields
                }
            }))
        },
        P = (H, re) => {
            t(ue => ({
                ...ue,
                capture: {
                    ...ue.capture,
                    fields: {
                        ...ue.capture.fields,
                        [H]: re
                    }
                }
            }))
        },
        I = () => {
            const H = nP(r);
            return e.enabled && H.length === 0 ? "启用日志推送前，请至少填写一个 Kafka Broker" : e.enabled && !e.topic.trim() ? "启用日志推送前，请填写 Kafka Topic" : e.sasl.enabled && !e.sasl.username.trim() ? "启用 SASL 后请填写用户名" : e.sasl.enabled && e.sasl.mechanism === "plain" && !e.tls_enabled ? "SASL PLAIN 必须启用 TLS" : e.sasl.enabled && e.sasl.username.trim() !== o && !i ? "用户名变更后请重新填写密码" : e.sasl.enabled && (!e.sasl.credentials_readable || !e.sasl.password_configured) && !i ? "启用 SASL 后请填写密码" : e.enabled && !e.encryption_ready ? "服务端加密密钥未就绪，暂不能启用日志推送" : e.enabled && !Object.values(e.scopes).some(Boolean) ? "启用日志推送前，请至少选择一个推送范围" : null
        },
        $ = async () => {
            var ue;
            const H = I();
            if (H) {
                A({
                    message: H,
                    tone: "err"
                });
                return
            }
            const re = {
                expected_generation: e.generation,
                enabled: e.enabled,
                brokers: nP(r),
                topic: e.topic.trim(),
                tls_enabled: e.tls_enabled,
                sasl: {
                    enabled: e.sasl.enabled,
                    mechanism: e.sasl.mechanism,
                    username: e.sasl.username.trim(),
                    ...i ? {
                        password: i
                    } : {}
                },
                scopes: e.scopes,
                capture: {
                    profile: e.capture.profile,
                    fields: e.capture.fields
                }
            };
            B(!0);
            try {
                const ye = await Q("/admin/log-export/kafka", {
                        method: "PUT",
                        body: JSON.stringify(re)
                    }),
                    Me = rP(ye),
                    Re = ((ue = Ll(ye)) == null ? void 0 : ue.gateway_reload_notified) === !0;
                t(Me), s(Me.brokers.join(`
`)), a(""), u(Me.sasl.username), E(!1), A(Re ? {
                    message: "Kafka 日志推送配置已保存，Gateway 已收到刷新通知",
                    tone: "ok"
                } : {
                    message: "配置已保存，但即时刷新通知失败；Gateway 将自动重试同步",
                    tone: "err"
                }), await G(!0)
            } catch (ye) {
                ye instanceof Ia && ye.status === 409 && E(!0), A({
                    message: ye instanceof Error ? ye.message : "保存 Kafka 配置失败",
                    tone: "err"
                })
            } finally {
                B(!1)
            }
        }, Y = async () => {
            b(!0);
            try {
                const result = await Q("/admin/log-export/kafka/test", {
                    method: "POST",
                    body: JSON.stringify({
                        generation: e.generation
                    })
                });
                if (result?.ok !== true || result?.queued !== true) throw new Error(typeof result?.error === "string" ? result.error : typeof result?.message === "string" ? result.message : result?.code || "Kafka 未确认接收测试事件");
                A({
                    message: "测试事件已由 Kafka 确认接收",
                    tone: "ok"
                }), await G(!0)
            } catch (H) {
                A({
                    message: H instanceof Error ? H.message : "Kafka 连接测试失败",
                    tone: "err"
                })
            } finally {
                b(!1)
            }
        }, V = ((d == null ? void 0 : d.capture_bytes) ?? 0) + ((d == null ? void 0 : d.queue_bytes) ?? 0) + ((d == null ? void 0 : d.inflight_bytes) ?? 0), W = d != null && d.budget_bytes && d.budget_bytes > 0 ? Math.min(100, Math.max(0, V / d.budget_bytes * 100)) : null, X = (d == null ? void 0 : d.protection_state) ?? null, L = (d == null ? void 0 : d.desired_generation) === e.generation && (d == null ? void 0 : d.active_generation) === e.generation && (d == null ? void 0 : d.enabled) === e.enabled;
    return n.jsxs("div", {
        className: "mx-auto max-w-[1200px] space-y-6",
        children: [n.jsx(Tre, {
            toast: M,
            onClose: () => A(null)
        }), n.jsxs("header", {
            className: "flex flex-wrap items-end justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: "日志推送"
                }), n.jsx("p", {
                    className: "mt-1 max-w-[760px] text-[13px] leading-5 text-[var(--ink-3)]",
                    children: "将一次网关调用的入站请求、改写后的出站尝试和最终响应，以同一 Trace ID 推送到外部 Kafka。 该功能独立于本地请求日志，并采用尽力投递，不保证绝不丢失。"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(F, {
                    size: "sm",
                    disabled: m || g || _ || !!k || S,
                    onClick: () => void Y(),
                    children: _ ? "测试中…" : "测试已保存配置"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: m || g || _ || !!k || S,
                    onClick: () => void $(),
                    children: g ? "保存中…" : "保存配置"
                })]
            })]
        }), n.jsxs("div", {
            className: "rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-4 py-3 text-[12px] leading-5 text-[var(--ink-2)]",
            children: [n.jsx("div", {
                className: "font-medium text-[var(--ink)]",
                children: "敏感信息、留存与使用责任"
            }), n.jsx("p", {
                className: "mt-1",
                children: "推送日志可能包含敏感内容。系统会强制隐藏已知凭证，但无法识别自由文本中的全部敏感信息。 发送后的访问权限、留存期限和删除由您的 Kafka 配置决定，关闭功能不会删除已发送数据；请只采集必要字段并依法使用。 您负责所配置 Kafka 及消费方的访问和留存管理，系统负责本功能承诺的权限控制、脱敏和凭证保护。"
            }), n.jsx("p", {
                className: "mt-1 text-[var(--ink-3)]",
                children: "本系统不会为 Kafka 推送额外持久化请求或响应正文；连接测试只发送合成事件。"
            })]
        }), k && n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: [n.jsxs("span", {
                children: ["加载配置失败：", k, "。为避免覆盖已有配置，重新加载成功前不能保存。"]
            }), n.jsx(F, {
                size: "sm",
                disabled: m,
                onClick: () => void z(),
                children: "重新加载配置"
            })]
        }), S && !k && n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[12px] text-[var(--ink-2)]",
            children: [n.jsx("span", {
                children: "配置已被其他管理员更新。请重新加载后再修改；重新加载会丢弃本页尚未保存的内容。"
            }), n.jsx(F, {
                size: "sm",
                disabled: m,
                onClick: () => void z(),
                children: "重新加载最新配置"
            })]
        }), m ? n.jsx("div", {
            className: "rounded border border-[var(--rule)] bg-[var(--surface)] p-8 text-center text-[12px] text-[var(--ink-3)]",
            children: "Loading…"
        }) : n.jsxs(n.Fragment, {
            children: [n.jsxs(op, {
                title: "Kafka 连接",
                description: "连接与认证信息加密保存。切换配置时，Gateway 会先验证新连接，再替换当前 Producer。",
                aside: n.jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [n.jsx(he, {
                        tone: e.encryption_ready ? "ok" : "err",
                        children: e.encryption_ready ? "凭证加密已就绪" : "凭证加密未就绪"
                    }), n.jsx(bi, {
                        label: "启用推送",
                        checked: e.enabled,
                        onChange: H => t({
                            ...e,
                            enabled: H.target.checked
                        })
                    })]
                }),
                children: [n.jsxs("div", {
                    className: "grid gap-4 lg:grid-cols-2",
                    children: [n.jsx(te, {
                        label: "Broker 地址",
                        hint: "每行或逗号分隔一个 host:port；地址中不要包含用户名或密码。",
                        children: n.jsx("textarea", {
                            rows: 4,
                            spellCheck: !1,
                            value: r,
                            onChange: H => s(H.target.value),
                            placeholder: `kafka-1.example.com:9093
kafka-2.example.com:9093`,
                            className: "w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[12px] leading-5 text-[var(--ink)] transition-shadow focus:border-[var(--ink)] focus:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)]"
                        })
                    }), n.jsxs("div", {
                        className: "space-y-4",
                        children: [n.jsx(te, {
                            label: "Topic",
                            children: n.jsx(ge, {
                                className: "w-full",
                                value: e.topic,
                                onChange: H => t({
                                    ...e,
                                    topic: H.target.value
                                }),
                                placeholder: "gateway.request.completed"
                            })
                        }), n.jsxs("div", {
                            className: "flex flex-wrap gap-x-6 gap-y-2",
                            children: [n.jsx(bi, {
                                label: "启用 TLS",
                                checked: e.tls_enabled,
                                onChange: H => t({
                                    ...e,
                                    tls_enabled: H.target.checked
                                })
                            }), n.jsx(bi, {
                                label: "启用 SASL",
                                checked: e.sasl.enabled,
                                onChange: H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        enabled: H.target.checked
                                    }
                                })
                            })]
                        }), !e.tls_enabled && n.jsx("div", {
                            className: "mt-3 rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[11px] text-[var(--warn)]",
                            children: "TLS 已关闭，日志内容可能以明文传输；仅可用于可信隔离网络，SASL PLAIN 在此状态下禁止保存。"
                        })]
                    })]
                }), e.sasl.enabled && n.jsxs("div", {
                    className: "mt-4 border-t border-[var(--rule)] pt-4",
                    children: [!e.sasl.credentials_readable && e.sasl.username_configured && n.jsx("div", {
                        className: "mb-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[11px] text-[var(--err)]",
                        children: "已保存的 SASL 凭证无法使用当前加密密钥读取，请重新填写用户名和密码后保存。"
                    }), n.jsxs("div", {
                        className: "grid gap-4 md:grid-cols-3",
                        children: [n.jsx(te, {
                            label: "SASL 机制",
                            children: n.jsxs(nt, {
                                value: e.sasl.mechanism,
                                onChange: H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        mechanism: H.target.value
                                    }
                                }),
                                children: [n.jsx("option", {
                                    value: "plain",
                                    children: "PLAIN"
                                }), n.jsx("option", {
                                    value: "scram-sha-256",
                                    children: "SCRAM-SHA-256"
                                }), n.jsx("option", {
                                    value: "scram-sha-512",
                                    children: "SCRAM-SHA-512"
                                })]
                            })
                        }), n.jsx(te, {
                            label: "用户名",
                            children: n.jsx(ge, {
                                className: "w-full",
                                autoComplete: "off",
                                value: e.sasl.username,
                                onChange: H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        username: H.target.value
                                    }
                                })
                            })
                        }), n.jsx(te, {
                            label: "密码",
                            hint: e.sasl.username.trim() !== o ? "用户名已变更，必须重新填写密码。" : e.sasl.password_configured ? "密码已配置；留空表示保持原密码。" : "密码保存后不会再次回显。",
                            children: n.jsx(ge, {
                                className: "w-full",
                                type: "password",
                                autoComplete: "new-password",
                                value: i,
                                onChange: H => a(H.target.value),
                                placeholder: e.sasl.password_configured ? "留空保持现有密码" : "请输入密码"
                            })
                        })]
                    })]
                }), n.jsxs("div", {
                    className: "mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--rule)] pt-3 font-mono text-[10px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["配置代次：", e.generation]
                    }), n.jsxs("span", {
                        children: ["最近更新：", Q0(e.updated_at)]
                    }), n.jsx("span", {
                        children: "测试使用已保存配置，并由实际 Gateway Runtime 发起。"
                    })]
                })]
            }), n.jsx(op, {
                title: "推送范围",
                description: "这些开关仅决定 Kafka 是否采集对应请求，不会改变本地请求日志设置。请求开始时会固定本次使用的范围快照。",
                children: n.jsx("div", {
                    className: "grid gap-3 md:grid-cols-3",
                    children: [
                        ["business", "业务请求", "/v1/messages、/v1/responses 等主要模型调用。"],
                        ["auxiliary", "辅助请求", "Count tokens、Telemetry、Session init 等派生请求。"],
                        ["moderation", "审核请求", "内容审核及其返回结果。"]
                    ].map(([H, re, ue]) => {
                        const ye = H;
                        return n.jsxs("div", {
                            className: "flex items-start gap-3 rounded border border-[var(--rule)] p-3 hover:bg-[var(--rule-2)]",
                            children: [n.jsx(bt, {
                                "aria-label": re,
                                checked: e.scopes[ye],
                                onChange: Me => t({
                                    ...e,
                                    scopes: {
                                        ...e.scopes,
                                        [ye]: Me.target.checked
                                    }
                                })
                            }), n.jsxs("span", {
                                children: [n.jsx("span", {
                                    className: "block text-[12px] font-medium text-[var(--ink)]",
                                    children: re
                                }), n.jsx("span", {
                                    className: "mt-1 block text-[11px] leading-5 text-[var(--ink-3)]",
                                    children: ue
                                })]
                            })]
                        }, H)
                    })
                })
            }), n.jsxs(op, {
                title: "采集模板与字段",
                description: "所选字段是允许采集的最大范围。系统会强制脱敏，并可能在高负载时进一步截断，但不会采集未选择的字段。",
                children: [n.jsx("div", {
                    className: "overflow-x-auto pb-1",
                    children: n.jsx(_r, {
                        value: e.capture.profile,
                        onChange: K,
                        options: wre
                    })
                }), n.jsx("div", {
                    className: "mt-3 rounded bg-[var(--rule-2)] px-3 py-2 text-[11px] leading-5 text-[var(--ink-3)]",
                    children: e.capture.profile === "key_fields" ? "关键配置默认不采集 Messages / Input，适合排查模型、System、Tools 和响应差异。" : e.capture.profile === "full" ? "完整调用链包含对话正文，数据更敏感且体积更大，仍受强制脱敏和大小上限保护。" : "自定义模板允许按需关闭可选内容；请求类字段同时作用于入站请求和全部出站尝试。"
                }), n.jsx("div", {
                    className: "mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
                    children: Sre.map(H => n.jsxs("div", {
                        className: `flex items-start gap-3 rounded border border-[var(--rule)] p-3 ${e.capture.profile==="custom"?"cursor-pointer hover:bg-[var(--rule-2)]":"opacity-75"}`,
                        children: [n.jsx(bt, {
                            "aria-label": H.label,
                            checked: e.capture.fields[H.key],
                            disabled: e.capture.profile !== "custom",
                            onChange: re => P(H.key, re.target.checked)
                        }), n.jsxs("span", {
                            children: [n.jsx("span", {
                                className: "block text-[12px] font-medium text-[var(--ink)]",
                                children: H.label
                            }), n.jsx("span", {
                                className: "mt-1 block text-[10px] leading-4 text-[var(--ink-3)]",
                                children: H.description
                            })]
                        })]
                    }, H.key))
                }), n.jsxs("div", {
                    className: "mt-5 border-t border-[var(--rule)] pt-4",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("h3", {
                            className: "text-[12px] font-medium text-[var(--ink)]",
                            children: "后端强制字段"
                        }), n.jsx(he, {
                            tone: "mute",
                            children: "不可关闭"
                        })]
                    }), n.jsx("p", {
                        className: "mt-1 text-[10px] leading-5 text-[var(--ink-3)]",
                        children: "用于关联、终态判断、计量和截断说明，不受模板或自动保护状态影响。"
                    }), R.length > 0 ? n.jsx("div", {
                        className: "mt-3 flex flex-wrap gap-x-5 gap-y-2",
                        children: R.map(H => n.jsx(bt, {
                            label: H.label,
                            checked: !0,
                            disabled: !0,
                            className: "cursor-not-allowed opacity-70"
                        }, H.key))
                    }) : n.jsx("div", {
                        className: "mt-3 text-[11px] text-[var(--ink-3)]",
                        children: "服务端尚未返回强制字段清单。"
                    })]
                })]
            }), n.jsxs(op, {
                title: "自动保护规则",
                description: "保护由 Gateway 强制执行，不能关闭。系统按当前采集内存、发送队列和 Kafka ACK 速度自适应，不使用固定 RPM 或时间段阈值。",
                aside: n.jsx(he, {
                    tone: Are(X),
                    children: iP(X)
                }),
                children: [n.jsx("div", {
                    className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
                    children: E6.map(H => {
                        const re = X === H.state;
                        return n.jsxs("div", {
                            className: `rounded border p-3 ${re?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)]"}`,
                            children: [n.jsxs("div", {
                                className: "flex items-center justify-between gap-2",
                                children: [n.jsx("span", {
                                    className: "text-[12px] font-medium text-[var(--ink)]",
                                    children: H.label
                                }), re && n.jsx("span", {
                                    className: "font-mono text-[9px] uppercase tracking-wider text-[var(--ink-3)]",
                                    children: "当前"
                                })]
                            }), n.jsx("p", {
                                className: "mt-2 text-[10px] leading-5 text-[var(--ink-3)]",
                                children: H.description
                            })]
                        }, H.state)
                    })
                }), n.jsx("div", {
                    className: "mt-4 text-[11px] leading-5 text-[var(--ink-3)]",
                    children: "错误、阻断、断流和取消请求始终优先于成功请求。高压时可能截断正文、降低成功请求采样率或丢弃最旧成功事件； 降级信息写入事件元数据，被丢弃事件只计入运行统计和后续事件的累计指标。"
                })]
            }), n.jsxs(op, {
                title: "运行状态",
                description: "由 Gateway Cluster 汇总，进程或容器重启后统计可能清零，不作为长期审计数据。",
                aside: n.jsx(F, {
                    size: "sm",
                    disabled: y,
                    onClick: () => void G(),
                    children: y ? "刷新中…" : "刷新"
                }),
                children: [O && n.jsxs("div", {
                    className: "mb-4 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12px] text-[var(--err)]",
                    children: ["读取运行状态失败：", O]
                }), n.jsx("div", {
                    className: "grid grid-cols-2 overflow-hidden rounded border border-[var(--rule)] sm:grid-cols-3 lg:grid-cols-7",
                    children: [
                        ["运行开关", (d == null ? void 0 : d.enabled) == null ? "—" : d.enabled ? "已启用" : "已停用"],
                        ["保护状态", iP(X)],
                        ["有效模板", d != null && d.effective_profile ? jre[d.effective_profile] ?? d.effective_profile : "—"],
                        ["成功采样率", Dre(d == null ? void 0 : d.success_sample_rate)],
                        ["队列条数", sP(d == null ? void 0 : d.queue_count)],
                        ["Kafka ACK", Ere(d == null ? void 0 : d.ack_latency_ms)],
                        ["Worker", Ore(d == null ? void 0 : d.workers)]
                    ].map(([H, re]) => n.jsxs("div", {
                        className: "border-b border-r border-[var(--rule)] px-3 py-3 last:border-r-0 lg:border-b-0",
                        children: [n.jsx("div", {
                            className: "font-mono text-[9px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: H
                        }), n.jsx("div", {
                            className: "mt-1 font-mono text-[15px] tabular-nums text-[var(--ink)]",
                            children: re
                        })]
                    }, H))
                }), n.jsxs("div", {
                    className: "mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]",
                    children: [n.jsxs("div", {
                        className: "rounded border border-[var(--rule)] p-3",
                        children: [n.jsxs("div", {
                            className: "flex items-center justify-between gap-3 text-[11px]",
                            children: [n.jsx("span", {
                                className: "font-medium text-[var(--ink)]",
                                children: "日志推送内存占用"
                            }), n.jsxs("span", {
                                className: "font-mono tabular-nums text-[var(--ink-2)]",
                                children: [lp(V), " / ", lp(d == null ? void 0 : d.budget_bytes)]
                            })]
                        }), n.jsx("div", {
                            className: "mt-2 h-2 overflow-hidden rounded-full bg-[var(--rule-2)]",
                            children: n.jsx("div", {
                                className: "h-full rounded-full bg-[var(--ink)] transition-[width]",
                                style: {
                                    width: `${W??0}%`
                                }
                            })
                        }), n.jsxs("div", {
                            className: "mt-2 font-mono text-[9px] text-[var(--ink-3)]",
                            children: ["采集 ", lp(d == null ? void 0 : d.capture_bytes), " · 队列 ", lp(d == null ? void 0 : d.queue_bytes), " · 发送中 ", lp(d == null ? void 0 : d.inflight_bytes)]
                        }), n.jsx("div", {
                            className: "mt-3 grid grid-cols-4 gap-2 text-center",
                            children: [
                                ["已发送", d == null ? void 0 : d.sent_count],
                                ["失败", d == null ? void 0 : d.failed_count],
                                ["丢弃", d == null ? void 0 : d.dropped_count],
                                ["截断", d == null ? void 0 : d.truncated_count]
                            ].map(([H, re]) => n.jsxs("div", {
                                children: [n.jsx("div", {
                                    className: "font-mono text-[14px] tabular-nums text-[var(--ink)]",
                                    children: sP(re)
                                }), n.jsx("div", {
                                    className: "mt-0.5 text-[9px] text-[var(--ink-3)]",
                                    children: H
                                })]
                            }, String(H)))
                        })]
                    }), n.jsxs("div", {
                        className: "rounded border border-[var(--rule)] p-3 text-[11px]",
                        children: [n.jsxs("dl", {
                            className: "grid grid-cols-[auto_1fr] gap-x-4 gap-y-2",
                            children: [n.jsx("dt", {
                                className: "text-[var(--ink-3)]",
                                children: "配置代次"
                            }), n.jsxs("dd", {
                                className: "font-mono text-right text-[var(--ink-2)]",
                                children: [(d == null ? void 0 : d.active_generation) ?? "—", " / ", (d == null ? void 0 : d.desired_generation) ?? "—", L && n.jsx("span", {
                                    className: "ml-2 text-[var(--ok)]",
                                    children: "已生效"
                                })]
                            }), n.jsx("dt", {
                                className: "text-[var(--ink-3)]",
                                children: "最近成功"
                            }), n.jsx("dd", {
                                className: "text-right text-[var(--ink-2)]",
                                children: Q0(d == null ? void 0 : d.last_success_at)
                            }), n.jsx("dt", {
                                className: "text-[var(--ink-3)]",
                                children: "最近失败"
                            }), n.jsx("dd", {
                                className: "text-right text-[var(--ink-2)]",
                                children: Q0(d == null ? void 0 : d.last_failure_at)
                            })]
                        }), (d == null ? void 0 : d.last_error) && n.jsxs("div", {
                            className: "mt-3 border-t border-[var(--rule)] pt-3",
                            children: [n.jsx("div", {
                                className: "font-mono text-[9px] uppercase tracking-wider text-[var(--err)]",
                                children: "最近错误"
                            }), n.jsx("p", {
                                className: "mt-1 break-words leading-5 text-[var(--err)]",
                                children: d.last_error
                            })]
                        })]
                    })]
                })]
            })]
        })]
    })
}
const Vv = {
        dateFrom: "",
        dateTo: "",
        traceId: "",
        clientId: "",
        decision: "",
        flagged: "",
        model: "",
        errorCode: "",
        upstreamStatus: ""
    },
    Mre = ["config_error", "invalid_input", "unsupported_input", "input_too_large", "upstream_timeout", "upstream_http_error", "invalid_upstream_response", "invalid_result_cardinality", "overall_timeout", "shared_dedupe_timeout", "global_concurrency_timeout", "local_concurrency_timeout", "local_concurrency_queue_full", "circuit_open", "moderation_unavailable"],
    lS = 50;

function cp(e) {
    return String(e).padStart(2, "0")
}

function Lre(e) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${cp(t.getMonth()+1)}-${cp(t.getDate())} ${cp(t.getHours())}:${cp(t.getMinutes())}:${cp(t.getSeconds())}`
}

function aP(e) {
    if (!e) return "";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}

function lP(e, t = 8, r = 6) {
    return e ? e.length <= t + r + 1 ? e : `${e.slice(0,t)}…${e.slice(-r)}` : "-"
}

function Rre(e) {
    return e === "allow" ? "ok" : e === "block" ? "err" : "warn"
}

function Ire(e) {
    return e.decision === "allow" ? e.flagged === !1 ? "允许 · safe" : "允许 · 仅记录" : e.decision === "block" ? e.flagged === !0 ? "拦截 · flagged" : "拦截" : "错误"
}

function Fre(e) {
    if (!Array.isArray(e) || e.length === 0) return "—";
    const t = e.filter(s => typeof s == "string" && s.length > 0);
    if (t.length === 0) return "—";
    const r = t.slice(0, 3).join(", ");
    return t.length > 3 ? `${r} +${t.length-3}` : r
}

function $re(e, t) {
    const r = new URLSearchParams;
    r.set("limit", String(lS)), t && (r.set("cursor_at", t.at), r.set("cursor_id", t.id));
    const s = aP(e.dateFrom),
        i = aP(e.dateTo);
    s && r.set("date_from", s), i && r.set("date_to", i), e.traceId.trim() && r.set("trace_id", e.traceId.trim()), e.clientId.trim() && r.set("client_id", e.clientId.trim()), e.decision && r.set("decision", e.decision), e.flagged && r.set("flagged", e.flagged), e.model.trim() && r.set("model", e.model.trim()), e.errorCode && r.set("error_code", e.errorCode);
    const a = Number(e.upstreamStatus);
    return Number.isInteger(a) && a >= 100 && a <= 599 && r.set("upstream_status", String(a)), r
}

