function bre() {
    const [e, t] = p.useState(() => X0()), [r, s] = p.useState(() => X0()), [i, a] = p.useState(() => typeof window > "u" ? !0 : window.matchMedia("(min-width: 768px)").matches), [o, u] = p.useState([]), [d, h] = p.useState([]), [m, x] = p.useState(1), [g] = p.useState(50), [B, _] = p.useState([null]), [b, y] = p.useState(null), [j, k] = p.useState(!0), [D, O] = p.useState(null), [N, S] = p.useState(!1), [E, M] = p.useState(null), [A, z] = p.useState(null), [G, R] = p.useState(!1), [K, P] = p.useState(null), [I, $] = p.useState(XT), [Y, V] = p.useState(null), [W, X] = p.useState("request"), L = async (Z, le) => {
        k(!0), O(null);
        try {
            const Ue = gre(Z, g, le),
                Ze = await Q(`/admin/request-logs?${Ue}`),
                $e = Ze.logs ?? Ze.items ?? [];
            h($e), y(Ze.cursor ?? null)
        } catch (Ue) {
            O(Ue instanceof Error ? Ue.message : "加载失败")
        } finally {
            k(!1)
        }
    }, H = async (Z, le) => {
        M(Z), z(null), R(!0), P(null), $({
            ...XT
        }), V(null), X("request");
        try {
            const Ue = await Q(`/admin/request-logs/${Z}?created_at=${encodeURIComponent(le)}`);
            z(Ue)
        } catch (Ue) {
            P(Ue instanceof Error ? Ue.message : "加载详情失败")
        } finally {
            R(!1)
        }
    };
    p.useEffect(() => {
        L(r, B[m - 1] ?? null)
    }, [r, B, m, g]), p.useEffect(() => {
        let Z = !1;
        return (async () => {
            try {
                const le = await Q("/admin/groups");
                Z || u(le.items ?? [])
            } catch {}
        })(), () => {
            Z = !0
        }
    }, []), p.useEffect(() => {
        if (!N) return;
        const Z = window.setInterval(() => {
            L(r, B[m - 1] ?? null)
        }, 15e3);
        return () => window.clearInterval(Z)
    }, [N, r, B, m, g]);
    const re = !!(E || G || K);
    p.useEffect(() => {
        if (!re) return;
        const Z = document.body.style.overflow;
        return document.body.style.overflow = "hidden", () => {
            document.body.style.overflow = Z
        }
    }, [re]);
    const ue = () => {
            _([null]), y(null), x(1), s({
                ...e
            })
        },
        ye = () => {
            const Z = X0();
            t(Z), _([null]), y(null), x(1), s(Z)
        },
        Me = async () => {
            if (await At.confirm("确定清空所有请求日志？此操作不可恢复。", {
                    danger: !0
                })) try {
                const Z = await Q("/admin/request-logs", {
                    method: "DELETE"
                });
                await At.alert(`已清空 ${Z.deleted} 条日志`), L(r, B[m - 1] ?? null)
            } catch (Z) {
                await At.alert("清空失败: " + (Z instanceof Error ? Z.message : String(Z)))
            }
        }, Re = () => {
            M(null), z(null), P(null), R(!1), V(null), X("request")
        };
    p.useEffect(() => {
        if (!re) return;
        const Z = le => {
            le.key === "Escape" && (le.stopPropagation(), Re())
        };
        return window.addEventListener("keydown", Z), () => window.removeEventListener("keydown", Z)
    }, [re]);
    const We = Z => {
            $(le => ({
                ...le,
                [Z]: !le[Z]
            }))
        },
        _e = async (Z, le) => {
            const Ue = k6(le);
            Ue && (await Tf(Ue), V(Z), window.setTimeout(() => {
                V(Ze => Ze === Z ? null : Ze)
            }, 1500))
        }, Te = () => {
            b && (_(Z => {
                const le = Z.slice(0, m);
                return le[m] = b, le
            }), x(Z => Z + 1))
        }, De = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap tabular-nums text-[var(--ink-2)]",
            render: Z => QT(Z.created_at)
        }, {
            key: "client",
            header: "客户端",
            render: Z => Z.client_name || n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "-"
            })
        }, {
            key: "account",
            header: "账号",
            render: Z => Z.oauth_account_name || n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "-"
            })
        }, {
            key: "group",
            header: "分组",
            className: "whitespace-nowrap",
            style: {
                minWidth: "96px"
            },
            render: Z => n.jsx(Su, {
                id: Z.selected_group_id,
                name: Z.selected_group_name,
                color: Z.selected_group_color
            })
        }, {
            key: "operation",
            header: "操作 / 形态",
            className: "max-w-[260px]",
            render: Z => n.jsxs("div", {
                className: "flex flex-col gap-1 min-w-0",
                children: [n.jsxs("div", {
                    className: "flex items-center gap-1",
                    children: [n.jsx(he, {
                        tone: Z.is_root ? "info" : "mute",
                        children: Z.is_root ? "root" : "child"
                    }), (Z.request_family_out || Z.request_family_in) && n.jsx("span", {
                        className: "font-mono text-[10px] text-[var(--ink-2)]",
                        children: Z.request_family_out || Z.request_family_in
                    })]
                }), n.jsx("span", {
                    className: "truncate text-[11px] text-[var(--ink-2)]",
                    title: ZT(Z),
                    children: ZT(Z)
                }), Z.operation_id && n.jsx("span", {
                    className: "truncate font-mono text-[10px] text-[var(--ink-3)]",
                    title: Z.operation_id,
                    children: Z.operation_id
                })]
            })
        }, {
            key: "path",
            header: "方法 + 路径",
            className: "max-w-[420px]",
            render: Z => n.jsxs("div", {
                className: "flex items-center gap-2 min-w-0",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)] shrink-0",
                    children: Z.method || "-"
                }), Z.streaming === !0 ? n.jsx("span", {
                    className: "font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--ink-2)] text-[var(--ink)] shrink-0",
                    title: "流式响应",
                    children: "流"
                }) : Z.streaming === !1 ? n.jsx("span", {
                    className: "font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] shrink-0",
                    title: "非流式",
                    children: "静"
                }) : null, n.jsx("span", {
                    className: "truncate text-[var(--ink)]",
                    title: Z.path || "",
                    children: mre(Z.path)
                })]
            })
        }, {
            key: "model",
            header: "模型",
            className: "max-w-[220px]",
            render: Z => n.jsx("span", {
                className: "block truncate",
                title: Z.request_model || "",
                children: Z.request_model || n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "-"
                })
            })
        }, {
            key: "status",
            header: "状态",
            render: Z => n.jsxs("div", {
                className: "flex items-center gap-1",
                children: [tP(Z), Z.block_source === "gw" && n.jsx("span", {
                    title: "网关拦截",
                    children: n.jsx(he, {
                        tone: "warn",
                        children: "网关"
                    })
                }), Z.block_source === "up" && n.jsx("span", {
                    title: "上游拦截",
                    children: n.jsx(he, {
                        tone: "err",
                        children: "上游"
                    })
                }), Z.block_reason && n.jsx("span", {
                    className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)]",
                    title: Z.block_reason,
                    children: _re[Z.block_reason] ?? Z.block_reason
                })]
            })
        }, {
            key: "latency",
            header: "延迟",
            className: "whitespace-nowrap tabular-nums",
            render: Z => Z.latency_ms !== null ? `${Z.latency_ms} ms` : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "-"
            })
        }, {
            key: "error",
            header: "错误",
            className: "max-w-[280px]",
            render: Z => n.jsx("span", {
                className: "block truncate text-[var(--err)]",
                title: Z.error_message || "",
                children: Z.error_message ? fre(Z.error_message, 60) : n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "-"
                })
            })
        }];
    return n.jsxs("div", {
        className: "max-w-[1440px] mx-auto p-4 md:p-6 space-y-5",
        children: [n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[24px] font-semibold text-[var(--ink)]",
                    children: "请求日志"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--ink-3)]",
                    children: "按时间查看请求记录、状态、延迟与入/出站完整报文。"
                })]
            }), n.jsx(bt, {
                label: "自动刷新",
                checked: N,
                onChange: Z => S(Z.target.checked)
            })]
        }), n.jsxs("div", {
            className: "flex flex-col md:flex-row gap-4 md:gap-6",
            children: [n.jsxs("aside", {
                className: "w-full md:w-[260px] md:shrink-0 md:self-start md:sticky md:top-4 border border-[var(--rule)] bg-[var(--surface)] rounded p-4 space-y-4 text-[12px] md:max-h-[calc(100vh-2rem)] md:overflow-y-auto",
                children: [n.jsxs("button", {
                    type: "button",
                    className: "md:hidden w-full flex items-center justify-between text-[var(--ink-2)]",
                    onClick: () => a(Z => !Z),
                    "aria-expanded": i,
                    children: [n.jsx("span", {
                        className: "text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
                        children: "过滤条件"
                    }), n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                        children: i ? "收起 ▴" : "展开 ▾"
                    })]
                }), n.jsx("h3", {
                    className: "hidden md:block text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
                    children: "过滤条件"
                }), n.jsxs("div", {
                    className: `${i?"flex":"hidden"} md:flex flex-col gap-4`,
                    children: [n.jsx(te, {
                        label: "搜索",
                        children: n.jsx(ge, {
                            value: e.search,
                            onChange: Z => t(le => ({
                                ...le,
                                search: Z.target.value
                            })),
                            onKeyDown: Z => {
                                Z.key === "Enter" && ue()
                            },
                            placeholder: "路径、错误或 2026-06-22 12:34:56"
                        })
                    }), n.jsx(te, {
                        label: "用户邮箱",
                        children: n.jsx(ge, {
                            value: e.user_email,
                            onChange: Z => t(le => ({
                                ...le,
                                user_email: Z.target.value
                            })),
                            placeholder: "模糊匹配"
                        })
                    }), n.jsx(te, {
                        label: "客户端",
                        children: n.jsx(ge, {
                            value: e.client_name,
                            onChange: Z => t(le => ({
                                ...le,
                                client_name: Z.target.value
                            })),
                            placeholder: "客户端名称"
                        })
                    }), n.jsx(te, {
                        label: "OAuth 账号",
                        children: n.jsx(ge, {
                            value: e.oauth_account_name,
                            onChange: Z => t(le => ({
                                ...le,
                                oauth_account_name: Z.target.value
                            })),
                            placeholder: "账号名"
                        })
                    }), n.jsx(te, {
                        label: "分组",
                        children: n.jsxs(nt, {
                            value: e.group_id,
                            onChange: Z => t(le => ({
                                ...le,
                                group_id: Z.target.value
                            })),
                            children: [n.jsx("option", {
                                value: "",
                                children: "全部"
                            }), n.jsx("option", {
                                value: "__none__",
                                children: "共享池（无分组）"
                            }), o.map(Z => n.jsx("option", {
                                value: Z.id,
                                children: Z.name
                            }, Z.id))]
                        })
                    }), n.jsx(te, {
                        label: "模型",
                        children: n.jsx(ge, {
                            value: e.model,
                            onChange: Z => t(le => ({
                                ...le,
                                model: Z.target.value
                            })),
                            placeholder: "模型名包含"
                        })
                    }), n.jsx(te, {
                        label: "状态",
                        children: n.jsx(_r, {
                            options: are,
                            value: e.status,
                            onChange: Z => t(le => ({
                                ...le,
                                status: Z
                            }))
                        })
                    }), n.jsx(te, {
                        label: "来源",
                        children: n.jsx(_r, {
                            options: lre,
                            value: e.block_source,
                            onChange: Z => t(le => ({
                                ...le,
                                block_source: Z
                            }))
                        })
                    }), n.jsx(te, {
                        label: "流式",
                        children: n.jsx(_r, {
                            options: ore,
                            value: e.streaming,
                            onChange: Z => t(le => ({
                                ...le,
                                streaming: Z
                            }))
                        })
                    }), n.jsx(te, {
                        label: "拦截原因",
                        children: n.jsx("div", {
                            className: "flex flex-wrap gap-1",
                            children: ire.map(Z => {
                                const le = e.block_reason.includes(Z.value);
                                return n.jsx("button", {
                                    type: "button",
                                    onClick: () => t(Ue => ({
                                        ...Ue,
                                        block_reason: le ? Ue.block_reason.filter(Ze => Ze !== Z.value) : [...Ue.block_reason, Z.value]
                                    })),
                                    className: `px-2 py-0.5 rounded-[3px] text-[11px] font-mono border transition-colors ${le?"bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]":"bg-[var(--surface)] text-[var(--ink-2)] border-[var(--rule)] hover:bg-[var(--rule-2)]"}`,
                                    children: Z.label
                                }, Z.value)
                            })
                        })
                    }), n.jsx(te, {
                        label: "开始时间",
                        children: n.jsx(ge, {
                            type: "datetime-local",
                            value: e.since,
                            onChange: Z => t(le => ({
                                ...le,
                                since: Z.target.value
                            }))
                        })
                    }), n.jsx(te, {
                        label: "结束时间",
                        children: n.jsx(ge, {
                            type: "datetime-local",
                            value: e.until,
                            onChange: Z => t(le => ({
                                ...le,
                                until: Z.target.value
                            }))
                        })
                    }), n.jsxs("div", {
                        className: "flex flex-col gap-2 pt-1",
                        children: [n.jsx(F, {
                            variant: "primary",
                            onClick: ue,
                            disabled: j,
                            children: "搜索"
                        }), n.jsx(F, {
                            variant: "ghost",
                            onClick: ye,
                            disabled: j,
                            children: "重置"
                        }), n.jsx(F, {
                            variant: "danger",
                            onClick: Me,
                            disabled: j,
                            children: "清空日志"
                        })]
                    })]
                })]
            }), n.jsxs("div", {
                className: "flex-1 min-w-0 space-y-5",
                children: [D && n.jsx("div", {
                    className: "border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[12px]",
                    children: D
                }), n.jsx("div", {
                    className: "bg-[var(--surface)] border border-[var(--rule)] rounded overflow-x-auto",
                    children: n.jsx(Sr, {
                        rows: d,
                        columns: De,
                        onRowClick: Z => void H(Z.id, Z.created_at),
                        emptyLabel: j ? "加载中…" : "暂无数据"
                    })
                }), n.jsxs("div", {
                    className: "flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["第 ", m, " 页，本页 ", d.length, " 条", b ? "，还有更多" : ""]
                    }), n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx(F, {
                            variant: "ghost",
                            size: "sm",
                            onClick: () => x(Z => Math.max(1, Z - 1)),
                            disabled: j || m <= 1,
                            children: "上一页"
                        }), n.jsx(F, {
                            variant: "ghost",
                            size: "sm",
                            onClick: Te,
                            disabled: j || !b,
                            children: "下一页"
                        })]
                    })]
                })]
            })]
        }), (E || G || K) && n.jsx("div", {
            className: "fixed inset-0 z-50 bg-[var(--scrim)] overflow-hidden overscroll-contain",
            onClick: Re,
            onWheel: Z => Z.stopPropagation(),
            onTouchMove: Z => Z.stopPropagation(),
            children: n.jsxs("div", {
                className: "relative w-[96vw] h-[94vh] sm:w-[94vw] sm:h-[92vh] mx-auto my-[3vh] bg-[var(--surface)] border border-[var(--rule)] rounded shadow-[var(--shadow-pop)] flex flex-col overflow-hidden",
                onClick: Z => Z.stopPropagation(),
                children: [n.jsxs("header", {
                    className: "shrink-0 px-5 py-3 border-b border-[var(--rule)] bg-[var(--surface)] flex items-center justify-between gap-4",
                    children: [n.jsxs("div", {
                        className: "flex items-baseline gap-3 min-w-0",
                        children: [n.jsx("strong", {
                            className: "font-serif font-normal text-[16px] text-[var(--ink)] shrink-0",
                            children: "请求详情"
                        }), (A == null ? void 0 : A.trace_id) && n.jsx("button", {
                            type: "button",
                            onClick: () => void _e("traceId", A.trace_id),
                            className: "font-mono text-[11px] text-[var(--ink-3)] hover:text-[var(--ink)] truncate",
                            title: "点击复制 trace_id",
                            children: Y === "traceId" ? "已复制" : A.trace_id
                        })]
                    }), n.jsx(F, {
                        variant: "ghost",
                        size: "sm",
                        onClick: Re,
                        children: "关闭"
                    })]
                }), n.jsx("div", {
                    className: "flex-1 overflow-hidden flex flex-col bg-[var(--bg)]",
                    children: G ? n.jsx("div", {
                        className: "flex-1 flex items-center justify-center text-[14px] text-[var(--ink-3)]",
                        children: "加载详情中..."
                    }) : K ? n.jsx("div", {
                        className: "flex-1 flex items-center justify-center text-[14px] text-[var(--err)]",
                        children: K
                    }) : A ? n.jsxs(n.Fragment, {
                        children: [n.jsx("div", {
                            className: "shrink-0 px-5 py-3 border-b border-[var(--rule)] bg-[var(--surface)] overflow-x-auto",
                            children: n.jsxs("div", {
                                className: "flex items-stretch gap-2 min-w-max text-[12px]",
                                children: [n.jsx(rs, {
                                    label: "方法 + 路径",
                                    wide: !0,
                                    children: n.jsxs("div", {
                                        className: "flex items-center gap-2 min-w-0",
                                        children: [n.jsx("span", {
                                            className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--ink-2)] border border-[var(--rule)] shrink-0",
                                            children: A.method || "-"
                                        }), n.jsx("span", {
                                            className: "text-[var(--ink)] truncate font-mono",
                                            title: A.path || "",
                                            children: A.path || "-"
                                        })]
                                    })
                                }), n.jsx(rs, {
                                    label: "状态",
                                    children: tP(A)
                                }), n.jsx(rs, {
                                    label: "流完整性",
                                    children: n.jsxs("div", {
                                        className: "flex flex-col gap-0.5",
                                        children: [n.jsx("span", {
                                            children: A.stream_terminal_state ?? "旧记录 / 无诊断"
                                        }), n.jsx("span", {
                                            className: "font-mono text-[10px] text-[var(--ink-3)]",
                                            children: A.stream_saw_message_stop === null ? "message_stop: -" : `message_stop: ${A.stream_saw_message_stop?"已发送":"未发送"}`
                                        }), A.stream_error_code && n.jsx("span", {
                                            className: "font-mono text-[10px] text-[var(--err)]",
                                            children: A.stream_error_code
                                        })]
                                    })
                                }), n.jsx(rs, {
                                    label: "延迟",
                                    children: n.jsx("span", {
                                        className: "text-[var(--ink)] font-mono tabular-nums",
                                        children: A.latency_ms !== null ? `${A.latency_ms} ms` : "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "模型",
                                    children: n.jsx("span", {
                                        className: "text-[var(--ink)] truncate",
                                        title: A.request_model || "",
                                        children: A.request_model || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "客户端",
                                    children: n.jsx("span", {
                                        className: "text-[var(--ink)] truncate",
                                        title: A.client_name || "",
                                        children: A.client_name || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "账号",
                                    children: n.jsx("span", {
                                        className: "text-[var(--ink)] truncate",
                                        title: A.oauth_account_name || "",
                                        children: A.oauth_account_name || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "分组",
                                    children: n.jsx(Su, {
                                        id: A.selected_group_id,
                                        name: A.selected_group_name,
                                        color: A.selected_group_color
                                    })
                                }), n.jsx(rs, {
                                    label: "Operation",
                                    wide: !0,
                                    children: n.jsx("div", {
                                        className: "font-mono break-all",
                                        children: A.operation_id || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "关系",
                                    children: n.jsxs("div", {
                                        className: "flex items-center gap-2",
                                        children: [n.jsx(he, {
                                            tone: A.is_root ? "info" : "mute",
                                            children: A.is_root ? "root" : "child"
                                        }), n.jsx("span", {
                                            className: "font-mono text-[11px]",
                                            children: A.parent_trace_id || "-"
                                        })]
                                    })
                                }), n.jsx(rs, {
                                    label: "Shape In",
                                    children: n.jsx("span", {
                                        className: "font-mono text-[11px]",
                                        children: A.shape_profile_in || A.request_family_in || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "System 重写",
                                    wide: !0,
                                    children: n.jsx("span", {
                                        className: "text-[11px]",
                                        children: cre(A.shape_reason)
                                    })
                                }), n.jsx(rs, {
                                    label: "Shape Out",
                                    children: n.jsx("span", {
                                        className: "font-mono text-[11px]",
                                        children: A.shape_profile_out || A.request_family_out || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "时间",
                                    children: n.jsx("span", {
                                        className: "text-[var(--ink)] font-mono whitespace-nowrap",
                                        children: QT(A.created_at)
                                    })
                                }), n.jsx(rs, {
                                    label: "Root Trace",
                                    wide: !0,
                                    children: n.jsx("div", {
                                        className: "font-mono break-all",
                                        children: A.root_trace_id || "-"
                                    })
                                }), n.jsx(rs, {
                                    label: "Session Key",
                                    wide: !0,
                                    children: n.jsx("div", {
                                        className: "font-mono break-all",
                                        children: A.session_key || "-"
                                    })
                                })]
                            })
                        }), A.stream_diagnostics && n.jsxs("div", {
                            className: "shrink-0 px-5 py-3 border-b border-[var(--rule)] bg-[var(--surface)]",
                            children: [n.jsx("h3", {
                                className: "text-[11px] font-medium text-[var(--ink-2)] uppercase tracking-[0.14em] mb-2",
                                children: "流完整性"
                            }), n.jsxs("div", {
                                className: "grid grid-cols-2 md:grid-cols-5 gap-2 text-[11px] font-mono",
                                children: [n.jsx(rs, {
                                    label: "终止状态",
                                    children: String(A.stream_diagnostics.terminal_state ?? "-")
                                }), n.jsx(rs, {
                                    label: "最后上游",
                                    children: String(A.stream_diagnostics.last_upstream_event ?? "-")
                                }), n.jsx(rs, {
                                    label: "最后客户端",
                                    children: String(A.stream_diagnostics.last_client_event ?? "-")
                                }), n.jsx(rs, {
                                    label: "上游字节",
                                    children: Number(A.stream_diagnostics.bytes_from_upstream ?? 0).toLocaleString()
                                }), n.jsx(rs, {
                                    label: "客户端字节",
                                    children: Number(A.stream_diagnostics.bytes_to_client ?? 0).toLocaleString()
                                }), n.jsx(rs, {
                                    label: "最后上游事件时间",
                                    children: typeof A.stream_diagnostics.last_upstream_event_ms == "number" ? `${A.stream_diagnostics.last_upstream_event_ms} ms` : "-"
                                })]
                            }), n.jsx(D4, {
                                value: A.stream_diagnostics.first_content
                            }), n.jsx(nre, {
                                value: A.stream_diagnostics.transport
                            })]
                        }), n.jsxs("div", {
                            className: "flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 p-3 sm:p-5 overflow-auto md:overflow-hidden",
                            children: [n.jsxs("div", {
                                className: "flex flex-col gap-3 md:overflow-hidden md:min-h-0",
                                children: [n.jsx(lu, {
                                    title: "入站请求头（Client → Gateway）",
                                    open: I.requestHeadersIn,
                                    onToggle: () => We("requestHeadersIn"),
                                    children: n.jsx(fu, {
                                        value: A.request_headers_in
                                    })
                                }), n.jsx(lu, {
                                    title: "入站请求体（Client → Gateway）",
                                    open: I.requestBodyIn,
                                    onToggle: () => We("requestBodyIn"),
                                    action: n.jsx(F, {
                                        variant: "ghost",
                                        size: "sm",
                                        onClick: () => void _e("requestBodyIn", A.request_body),
                                        children: Y === "requestBodyIn" ? "已复制" : "复制"
                                    }),
                                    children: n.jsx(fu, {
                                        value: A.request_body
                                    })
                                })]
                            }), n.jsxs("div", {
                                className: "flex flex-col gap-3 md:overflow-hidden md:min-h-0",
                                children: [n.jsx(lu, {
                                    title: "出站请求头（Gateway → Anthropic）",
                                    open: I.requestHeadersOut,
                                    onToggle: () => We("requestHeadersOut"),
                                    children: n.jsx(fu, {
                                        value: A.request_headers_out
                                    })
                                }), n.jsx(lu, {
                                    title: "出站请求体（Gateway → Anthropic，改写后）",
                                    open: I.requestBodyOut,
                                    onToggle: () => We("requestBodyOut"),
                                    action: n.jsx(F, {
                                        variant: "ghost",
                                        size: "sm",
                                        onClick: () => void _e("requestBodyOut", A.request_body_out),
                                        children: Y === "requestBodyOut" ? "已复制" : "复制"
                                    }),
                                    children: n.jsx(yre, {
                                        inbound: A.request_body,
                                        outbound: A.request_body_out
                                    })
                                })]
                            })]
                        }), n.jsxs("div", {
                            className: "px-5 pb-3 shrink-0",
                            children: [n.jsx(_r, {
                                className: "mb-3",
                                value: W,
                                onChange: X,
                                options: [{
                                    value: "request",
                                    label: A.block_source === "gw" ? "网关响应" : "模型上游响应"
                                }, {
                                    value: "moderation",
                                    label: `审核链路 (${A.moderation_decisions.length})`
                                }]
                            }), n.jsx("div", {
                                className: "grid grid-cols-1 md:grid-cols-2 gap-4 h-[32vh]",
                                children: W === "request" ? n.jsxs(n.Fragment, {
                                    children: [n.jsx(lu, {
                                        title: A.block_source === "gw" ? "网关响应头（Gateway → Client）" : "模型上游响应头（Upstream → Gateway）",
                                        open: I.responseHeaders,
                                        onToggle: () => We("responseHeaders"),
                                        children: n.jsx(fu, {
                                            value: A.response_headers
                                        })
                                    }), n.jsx(lu, {
                                        title: A.block_source === "gw" ? "网关响应体（Gateway → Client）" : "模型上游响应体（Upstream → Gateway）",
                                        open: I.responseBody,
                                        onToggle: () => We("responseBody"),
                                        action: n.jsx(F, {
                                            variant: "ghost",
                                            size: "sm",
                                            onClick: () => void _e("responseBody", A.response_body),
                                            children: Y === "responseBody" ? "已复制" : "复制"
                                        }),
                                        children: n.jsx(fu, {
                                            value: A.response_body
                                        })
                                    })]
                                }) : n.jsxs(n.Fragment, {
                                    children: [n.jsx(lu, {
                                        title: "审核判定（Gateway Policy）",
                                        open: I.moderationDecision,
                                        onToggle: () => We("moderationDecision"),
                                        children: n.jsx(fu, {
                                            value: A.moderation_decisions
                                        })
                                    }), n.jsx(lu, {
                                        title: "审核上游响应（Moderation Provider → Gateway）",
                                        open: I.moderationResponse,
                                        onToggle: () => We("moderationResponse"),
                                        children: A.moderation_observability_error ? n.jsx("div", {
                                            className: "p-3 text-[12px] text-[var(--err)]",
                                            children: "审核链路读取失败，请查看管理 API 日志"
                                        }) : A.moderation_requests.length > 0 ? n.jsx(fu, {
                                            value: A.moderation_requests
                                        }) : A.moderation_decisions.some(Z => Z.cache_hit) ? n.jsx("div", {
                                            className: "p-3 text-[12px] text-[var(--ink-2)]",
                                            children: "缓存命中，本次未请求审核上游"
                                        }) : n.jsx("div", {
                                            className: "p-3 text-[12px] text-[var(--ink-3)]",
                                            children: "本次没有审核上游请求记录"
                                        })
                                    })]
                                })
                            })]
                        }), A.error_message && n.jsx("div", {
                            className: "sticky bottom-0 bg-[var(--err-weak)] border-t border-[var(--err)] text-[var(--err)] font-mono text-[11px] px-5 py-3 whitespace-pre-wrap break-all",
                            children: A.error_message
                        })]
                    }) : null
                })]
            })
        })]
    })
}
const rN = {
        headers: !0,
        request_parameters: !0,
        system: !0,
        tools: !0,
        messages: !1,
        response_headers: !0,
        response_body: !0
    },
    Cre = {
        ...rN,
        messages: !0
    },
    N6 = {
        enabled: !1,
        brokers: [],
        topic: "",
        tls_enabled: !0,
        sasl: {
            enabled: !1,
            mechanism: "scram-sha-256",
            username: "",
            username_configured: !1,
            password_configured: !1,
            credentials_readable: !0
        },
        scopes: {
            business: !0,
            auxiliary: !1,
            moderation: !1
        },
        capture: {
            profile: "key_fields",
            fields: rN,
            mandatory_fields: []
        },
        generation: 0,
        updated_at: null,
        encryption_ready: !1
    },
    wre = [{
        value: "key_fields",
        label: "关键配置"
    }, {
        value: "full",
        label: "完整调用链"
    }, {
        value: "custom",
        label: "自定义"
    }],
    jre = {
        key_fields: "关键配置",
        full: "完整调用链",
        custom: "自定义"
    },
    Sre = [{
        key: "headers",
        label: "请求头",
        description: "入站请求和各次出站尝试的请求头"
    }, {
        key: "request_parameters",
        label: "请求基础参数",
        description: "模型、流式开关、最大 Token 等参数"
    }, {
        key: "system",
        label: "System / Instructions",
        description: "改写前后的系统提示配置"
    }, {
        key: "tools",
        label: "Tools",
        description: "工具定义与出站工具配置"
    }, {
        key: "messages",
        label: "Messages / Input",
        description: "对话正文，可能包含大量敏感内容"
    }, {
        key: "response_headers",
        label: "响应头",
        description: "最终返回客户端的响应头"
    }, {
        key: "response_body",
        label: "响应体",
        description: "流式响应聚合后的最终语义内容"
    }],
    kre = {
        schema_version: "Schema 版本",
        event_type: "事件类型",
        event_id: "事件 ID",
        trace_id: "Trace ID",
        "request.started_at": "请求开始时间",
        "request.ended_at": "请求结束时间",
        "request.method": "HTTP 方法",
        "request.path": "请求路径",
        "request.model": "模型",
        "request.streaming": "是否流式",
        "identity.client_id": "客户端 ID",
        "identity.client_name": "客户端名称",
        "identity.account_id": "账号 ID",
        "identity.account_name": "账号名称",
        "identity.group_id": "分组 ID",
        "identity.group_name": "分组名称",
        "response.terminal_state": "最终状态",
        "response.http_status": "HTTP 状态码",
        "metrics.latency_ms": "总耗时",
        "metrics.first_token_ms": "首 Token 耗时",
        "metrics.retry_count": "重试次数",
        "metrics.usage": "Token 用量",
        "metrics.cost": "费用信息",
        "error.type": "错误类型",
        "error.message": "脱敏错误信息",
        "error.block_reason": "阻断原因",
        "capture.truncated": "是否截断",
        "capture.original_bytes": "原始大小",
        "capture.truncated_fields": "截断字段",
        started_at: "请求开始时间",
        completed_at: "请求结束时间",
        method: "HTTP 方法",
        path: "请求路径",
        model: "模型",
        client_id: "客户端标识",
        account_id: "账号标识",
        group_id: "分组标识",
        stream: "是否流式",
        outcome: "最终结果",
        status_code: "HTTP 状态码",
        duration_ms: "总耗时",
        first_token_ms: "首 Token 耗时",
        retry_count: "重试次数",
        usage: "Token 用量",
        cost: "费用信息",
        error: "阻断与错误信息",
        truncation: "截断与原始大小信息"
    },
    E6 = [{
        state: "normal",
        label: "正常",
        description: "按所选模板采集成功与错误请求。"
    }, {
        state: "busy",
        label: "繁忙",
        description: "缩小成功请求的可选正文上限，错误请求仍优先保留。"
    }, {
        state: "protect",
        label: "保护",
        description: "成功请求降级为关键配置，省略对话及大响应正文。"
    }, {
        state: "overload",
        label: "过载",
        description: "确定性采样成功请求，并优先丢弃最旧成功事件。"
    }];

function Ll(e) {
    return e && typeof e == "object" && !Array.isArray(e) ? e : null
}

