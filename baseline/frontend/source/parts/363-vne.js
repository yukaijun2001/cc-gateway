function vne() {
    const [e, t] = p.useState(Qv), [r, s] = p.useState(Qv), [i, a] = p.useState([]), [o, u] = p.useState(0), [d, h] = p.useState(0), [m, x] = p.useState(!1), [g, B] = p.useState(null), [_, b] = p.useState(null), y = p.useMemo(() => JSON.stringify(r), [r]);
    async function j(N, S) {
        x(!0), B(null);
        try {
            const E = new URLSearchParams;
            E.set("limit", String(mne)), E.set("offset", String(N)), r.actor.trim() && E.set("actor", r.actor.trim()), r.action && E.set("action", r.action), r.resource_type && E.set("resource_type", r.resource_type);
            const M = xne(r.since);
            M && E.set("since", M);
            const A = gne(r.until);
            A && E.set("until", A);
            const z = await Q(`/admin/audit?${E.toString()}`);
            u(z.total), h(N + z.items.length), a(S ? z.items : [...i, ...z.items])
        } catch (E) {
            B(E instanceof Error ? E.message : "加载失败")
        } finally {
            x(!1)
        }
    }
    p.useEffect(() => {
        j(0, !0)
    }, [y]);
    const k = () => {
            s({
                ...e
            })
        },
        D = () => {
            t(Qv), s(Qv)
        },
        O = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap text-[var(--ink-2)] tabular-nums",
            render: N => vP(N.created_at)
        }, {
            key: "actor",
            header: "操作人",
            render: N => N.actor_email ?? n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "-"
            })
        }, {
            key: "action",
            header: "动作",
            render: N => {
                const S = gP(N.action),
                    E = S.label.replace(/\s/g, "").length;
                return n.jsx(he, {
                    tone: S.tone,
                    children: n.jsx("span", {
                        className: E <= 4 ? "whitespace-nowrap" : "",
                        children: S.label
                    })
                })
            }
        }, {
            key: "resource",
            header: "资源",
            render: N => n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: N.resource_type ?? "-"
                }), n.jsx("span", {
                    className: "font-mono text-[11px] text-[var(--ink-2)]",
                    title: N.resource_id ?? "",
                    children: pne(N.resource_id)
                })]
            })
        }, {
            key: "summary",
            header: "摘要",
            className: "max-w-[360px]",
            render: N => n.jsx("span", {
                className: "block truncate",
                title: N.summary ?? "",
                children: N.summary ?? n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "-"
                })
            })
        }, {
            key: "ip",
            header: "IP",
            className: "whitespace-nowrap font-mono text-[11px] text-[var(--ink-3)]",
            render: N => N.ip ?? "-"
        }];
    return n.jsxs("div", {
        className: "max-w-[1300px] mx-auto p-6 space-y-5",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[24px] font-semibold text-[var(--ink)]",
                children: "审计日志"
            }), n.jsx("p", {
                className: "mt-1 text-[13px] text-[var(--ink-3)]",
                children: "管理员操作全量记录（操作人 / 动作 / 资源 / 时间窗）。"
            })]
        }), n.jsxs("div", {
            className: "flex gap-6",
            children: [n.jsxs("aside", {
                className: "w-[260px] shrink-0 self-start sticky top-4 border border-[var(--rule)] bg-[var(--surface)] rounded p-4 space-y-4 text-[12px] max-h-[calc(100vh-2rem)] overflow-y-auto",
                children: [n.jsx("h3", {
                    className: "text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
                    children: "过滤条件"
                }), n.jsx(te, {
                    label: "操作人",
                    children: n.jsx(ge, {
                        value: e.actor,
                        onChange: N => t({
                            ...e,
                            actor: N.target.value
                        }),
                        placeholder: "邮箱包含 / UUID"
                    })
                }), n.jsx(te, {
                    label: "动作",
                    children: n.jsxs(nt, {
                        value: e.action,
                        onChange: N => t({
                            ...e,
                            action: N.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部"
                        }), Object.entries(A6).map(([N, S]) => n.jsxs("option", {
                            value: N,
                            children: [S.label, " (", N, ")"]
                        }, N))]
                    })
                }), n.jsx(te, {
                    label: "资源",
                    children: n.jsxs(nt, {
                        value: e.resource_type,
                        onChange: N => t({
                            ...e,
                            resource_type: N.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部"
                        }), fne.map(N => n.jsx("option", {
                            value: N,
                            children: N
                        }, N))]
                    })
                }), n.jsx(te, {
                    label: "开始日期",
                    children: n.jsx(ge, {
                        type: "date",
                        value: e.since,
                        onChange: N => t({
                            ...e,
                            since: N.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "结束日期",
                    children: n.jsx(ge, {
                        type: "date",
                        value: e.until,
                        onChange: N => t({
                            ...e,
                            until: N.target.value
                        })
                    })
                }), n.jsxs("div", {
                    className: "flex flex-col gap-2 pt-1",
                    children: [n.jsx(F, {
                        variant: "primary",
                        onClick: k,
                        disabled: m,
                        children: "搜索"
                    }), n.jsx(F, {
                        variant: "ghost",
                        onClick: D,
                        disabled: m,
                        children: "重置"
                    })]
                })]
            }), n.jsxs("div", {
                className: "flex-1 min-w-0 space-y-5",
                children: [g && n.jsx("div", {
                    className: "border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[12px]",
                    children: g
                }), n.jsx("div", {
                    className: "bg-[var(--surface)] border border-[var(--rule)] rounded",
                    children: n.jsx(Sr, {
                        rows: i,
                        columns: O,
                        onRowClick: N => b(N),
                        emptyLabel: m ? "加载中…" : "暂无数据"
                    })
                }), n.jsxs("div", {
                    className: "flex items-center justify-between text-[12px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["共 ", o, " 条，已加载 ", i.length]
                    }), d < o && n.jsx(F, {
                        variant: "ghost",
                        onClick: () => void j(d, !1),
                        disabled: m,
                        children: m ? "加载中…" : `加载更多（剩余 ${o-d}）`
                    })]
                })]
            })]
        }), n.jsx(ir, {
            open: !!_,
            onClose: () => b(null),
            title: _ ? `${gP(_.action).label} · ${_.resource_type??"-"}` : "详情",
            footer: n.jsx(F, {
                variant: "default",
                onClick: () => b(null),
                children: "关闭"
            }),
            children: _ && n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px]",
                    children: [n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "时间："
                        }), n.jsx("span", {
                            className: "text-[var(--ink)]",
                            children: vP(_.created_at)
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "操作人："
                        }), n.jsx("span", {
                            className: "text-[var(--ink)]",
                            children: _.actor_email ?? "-"
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "Action："
                        }), n.jsx("span", {
                            className: "font-mono text-[var(--ink)]",
                            children: _.action
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "资源："
                        }), n.jsxs("span", {
                            className: "font-mono text-[var(--ink)]",
                            children: [_.resource_type ?? "-", " · ", _.resource_id ?? "-"]
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "IP："
                        }), n.jsx("span", {
                            className: "font-mono text-[var(--ink)]",
                            children: _.ip ?? "-"
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded truncate",
                        title: _.user_agent ?? "",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)]",
                            children: "UA："
                        }), n.jsx("span", {
                            className: "text-[var(--ink)]",
                            children: _.user_agent ?? "-"
                        })]
                    })]
                }), _.summary && n.jsx("div", {
                    className: "text-[12px] text-[var(--ink-2)] bg-[var(--rule-2)] px-3 py-2 rounded",
                    children: _.summary
                }), n.jsxs("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 gap-3",
                    children: [n.jsxs("div", {
                        children: [n.jsx("div", {
                            className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)] mb-1",
                            children: "Before"
                        }), n.jsx("pre", {
                            className: "font-mono text-[11px] text-[var(--ink)] bg-[var(--rule-2)] p-3 rounded max-h-[50vh] overflow-auto whitespace-pre-wrap break-all",
                            children: BP(_.before)
                        })]
                    }), n.jsxs("div", {
                        children: [n.jsx("div", {
                            className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)] mb-1",
                            children: "After"
                        }), n.jsx("pre", {
                            className: "font-mono text-[11px] text-[var(--ink)] bg-[var(--rule-2)] p-3 rounded max-h-[50vh] overflow-auto whitespace-pre-wrap break-all",
                            children: BP(_.after)
                        })]
                    })]
                })]
            })
        })]
    })
}

function AB(e) {
    var t, r;
    return ((t = e == null ? void 0 : e.machineRequestCode) == null ? void 0 : t.trim()) || ((r = e == null ? void 0 : e.machineFingerprint) == null ? void 0 : r.trim()) || ""
}

