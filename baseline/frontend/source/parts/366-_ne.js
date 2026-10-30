function _ne({
    onToast: e
}) {
    const [t, r] = p.useState(yP), [s, i] = p.useState(yP), [a, o] = p.useState(!0), [u, d] = p.useState(!1), [h, m] = p.useState(!1), x = p.useCallback(async () => {
        o(!0), m(!1);
        try {
            const _ = await Q("/admin/settings/request-log-categories");
            r(_), i(_), m(!0)
        } catch (_) {
            e({
                message: _ instanceof Error ? _.message : "日志类别设置加载失败",
                tone: "err"
            })
        } finally {
            o(!1)
        }
    }, [e]);
    p.useEffect(() => {
        x()
    }, [x]);
    const g = t.record_derived_requests !== s.record_derived_requests || t.record_moderation_requests !== s.record_moderation_requests || t.record_message_requests !== s.record_message_requests,
        B = async () => {
            if (!h) {
                e({
                    message: "日志类别设置未加载，禁止保存",
                    tone: "err"
                });
                return
            }
            d(!0);
            try {
                const _ = await Q("/admin/settings/request-log-categories", {
                    method: "PUT",
                    body: JSON.stringify({
                        record_derived_requests: t.record_derived_requests,
                        record_moderation_requests: t.record_moderation_requests,
                        record_message_requests: t.record_message_requests
                    })
                });
                r(_), i(_), e({
                    message: _.gateway_reload_notified === !1 ? "日志类别已保存；worker 广播失败，将由短缓存自动刷新" : "日志类别已保存并广播到所有 worker",
                    tone: _.gateway_reload_notified === !1 ? "err" : "ok"
                })
            } catch (_) {
                e({
                    message: _ instanceof Error ? _.message : "日志类别设置保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        };
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded p-4 space-y-3",
        children: [n.jsxs("div", {
            className: "flex flex-wrap items-center gap-x-6 gap-y-3",
            children: [n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [n.jsx(bt, {
                    label: "记录派生请求",
                    checked: t.record_derived_requests,
                    disabled: a || u || !h,
                    onChange: _ => r({
                        ...t,
                        record_derived_requests: _.target.checked
                    })
                }), n.jsxs("details", {
                    className: "relative",
                    children: [n.jsx("summary", {
                        className: "list-none cursor-pointer w-5 h-5 rounded-full border border-[var(--rule)] text-[11px] text-center leading-[18px] text-[var(--ink-3)]",
                        children: "?"
                    }), n.jsxs("div", {
                        className: "absolute z-40 left-0 mt-2 w-[560px] max-w-[85vw] max-h-[65vh] overflow-y-auto rounded border border-[var(--rule)] bg-[var(--surface)] p-3 text-[11px] text-[var(--ink-2)] shadow-lg",
                        children: [n.jsx("div", {
                            className: "font-medium text-[var(--ink)] mb-1.5",
                            children: "派生请求完整类型"
                        }), n.jsx("div", {
                            className: "font-mono text-[10px] text-[var(--ink-3)] mt-2 mb-1",
                            children: "[outbound] event_batch · event_logging_batch"
                        }), n.jsx("div", {
                            className: "grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 pl-2",
                            children: ["tengu_started", "tengu_startup_telemetry", "tengu_startup_manual_model_config", "tengu_api_before_normalize", "tengu_api_after_normalize", "tengu_tool_search_mode_decision", "tengu_sysprompt_boundary_found", "tengu_sysprompt_missing_boundary_marker", "tengu_sysprompt_block", "tengu_api_cache_breakpoints", "tengu_api_query", "tengu_api_success", "tengu_startup_v2", "tengu_oauth_start", "tengu_oauth_auth_code_received", "tengu_oauth_success", "tengu_identity_fetched"].map(_ => n.jsx("code", {
                                children: _
                            }, _))
                        }), n.jsx("div", {
                            className: "font-mono text-[10px] text-[var(--ink-3)] mt-3 mb-1",
                            children: "[outbound] session_init · endpoint / profile"
                        }), n.jsxs("ul", {
                            className: "list-disc pl-5 space-y-1",
                            children: [n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/api/eval/*"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/api/eval/*"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/api/oauth/account/settings"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/api/oauth/account/settings"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/api/claude_code_grove"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/api/claude_code_grove"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/api/claude_cli/bootstrap"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/api/claude_cli/bootstrap"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/api/claude_code_penguin_mode"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/api/claude_code_penguin_mode"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/v1/mcp_servers"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/v1/mcp_servers"
                                })]
                            }), n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/mcp-registry/v0/servers"
                                }), " · ", n.jsx("code", {
                                    children: "session_init:/mcp-registry/v0/servers"
                                })]
                            })]
                        }), n.jsx("div", {
                            className: "font-mono text-[10px] text-[var(--ink-3)] mt-3 mb-1",
                            children: "其他派生请求"
                        }), n.jsx("ul", {
                            className: "list-disc pl-5 space-y-1",
                            children: n.jsxs("li", {
                                children: [n.jsx("code", {
                                    children: "/v1/messages/count_tokens"
                                }), "：Haiku probe、compact 预估、通用 token 计数"]
                            })
                        })]
                    })]
                })]
            }), n.jsx(bt, {
                label: "记录审核请求",
                checked: t.record_moderation_requests,
                disabled: a || u || !h,
                onChange: _ => r({
                    ...t,
                    record_moderation_requests: _.target.checked
                })
            }), n.jsx(bt, {
                label: "记录 message 请求",
                checked: t.record_message_requests,
                disabled: a || u || !h,
                onChange: _ => r({
                    ...t,
                    record_message_requests: _.target.checked
                })
            }), n.jsx(F, {
                variant: "primary",
                disabled: a || u || !h || !g,
                onClick: B,
                children: u ? "保存中…" : "保存记录范围"
            }), !a && !h && n.jsx(F, {
                variant: "default",
                disabled: u,
                onClick: x,
                children: "重新加载"
            })]
        }), n.jsxs("p", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: ["Message 包含所有外部入站 ", n.jsx("code", {
                children: "/v1/messages"
            }), " 请求（", n.jsx("code", {
                children: "/count_tokens"
            }), " 除外）；关闭后由网关在系统层面跳过对应日志写入，不只是隐藏管理页面中的记录。"]
        }), n.jsxs("p", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: ["审核请求开关同时控制 ", n.jsx("code", {
                children: "request_logs"
            }), " 中脱敏的 ", n.jsx("code", {
                children: "/v1/moderations"
            }), " 上游调用和专用审核结果；不会保存审核原文、Authorization 或未知上游字段，详情模式可保存白名单化审核结果。"]
        })]
    })
}

