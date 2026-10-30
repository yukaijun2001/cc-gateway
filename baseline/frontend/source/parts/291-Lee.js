function Lee() {
    const e = Or(P => P.user),
        t = yl(e) || Eu(e),
        [r, s] = p.useState([]),
        [i, a] = p.useState({
            query: "",
            owner: "",
            created_from: "",
            created_to: ""
        }),
        [o, u] = p.useState(i),
        [d, h] = p.useState(1),
        [m, x] = p.useState(20),
        [g, B] = p.useState(0),
        [_, b] = p.useState(null),
        [y, j] = p.useState(!1),
        [k, D] = p.useState(""),
        [O, N] = p.useState(null),
        [S, E] = p.useState(!1),
        [M, A] = p.useState(""),
        z = p.useRef(0);
    p.useEffect(() => {
        ++z.current, N(null), A(""), s([]);
        const P = {
            query: "",
            owner: "",
            created_from: "",
            created_to: ""
        };
        a(P), u(P), h(1)
    }, [e == null ? void 0 : e.id]), p.useEffect(() => {
        if (!t) return;
        let P = !1;
        return Q("/admin/archived-accounts/owners").then(I => {
            P || s(I.items)
        }).catch(() => {}), () => {
            P = !0
        }
    }, [t, e == null ? void 0 : e.id]), p.useEffect(() => {
        const P = new AbortController;
        let I = !1;
        j(!0), D(""), b(null);
        const $ = new URLSearchParams({
            page: String(d),
            page_size: String(m),
            ...o
        });
        return Q(`/admin/archived-accounts?${$}`, {
            signal: P.signal
        }).then(Y => {
            I || b(Y)
        }).catch(Y => {
            I || D(Y instanceof Error ? Y.message : "归档账号加载失败")
        }).finally(() => {
            I || j(!1)
        }), () => {
            I = !0, P.abort()
        }
    }, [o, d, m, g, e == null ? void 0 : e.id]);
    const G = P => {
            P.preventDefault(), u({
                ...i
            }), h(1)
        },
        R = () => {
            ++z.current, N(null), A(""), E(!1)
        },
        K = async P => {
            const I = ++z.current;
            N(P), E(!0), A("");
            try {
                const $ = await Q(`/admin/archived-accounts/${P.id}`);
                I === z.current && N($)
            } catch ($) {
                I === z.current && (N(null), A($ instanceof Error ? $.message : "详情读取失败"))
            } finally {
                I === z.current && E(!1)
            }
        };
    return n.jsxs("div", {
        className: "mx-auto w-full min-w-0 max-w-[1400px] space-y-5",
        children: [n.jsxs("header", {
            className: "flex items-center justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px]",
                    children: "已归档账号"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--mute)]",
                    children: "查询已归档账号及基础信息 · 时间均为北京时间"
                })]
            }), n.jsx(F, {
                disabled: y,
                onClick: () => B(P => P + 1),
                children: "刷新"
            })]
        }), n.jsx("form", {
            onSubmit: G,
            children: n.jsxs(Ga, {
                children: [n.jsx(te, {
                    label: "名称 / 邮箱",
                    children: n.jsx(ge, {
                        value: i.query,
                        maxLength: 200,
                        "aria-label": "搜索归档账号",
                        onChange: P => a({
                            ...i,
                            query: P.target.value
                        })
                    })
                }), t && n.jsx(te, {
                    label: "归属",
                    children: n.jsxs(nt, {
                        value: i.owner,
                        onChange: P => a({
                            ...i,
                            owner: P.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部可见归属"
                        }), yl(e) ? n.jsx("option", {
                            value: "__platform__",
                            children: "平台自有"
                        }) : n.jsx("option", {
                            value: e == null ? void 0 : e.id,
                            children: "仅我的账号"
                        }), r.map(P => n.jsx("option", {
                            value: P.id,
                            children: P.username
                        }, P.id))]
                    })
                }), n.jsx(te, {
                    label: "添加日期起",
                    children: n.jsx(ge, {
                        type: "date",
                        value: i.created_from,
                        max: i.created_to || void 0,
                        "aria-label": "添加开始日期",
                        onChange: P => a({
                            ...i,
                            created_from: P.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "添加日期止（含当天）",
                    children: n.jsx(ge, {
                        type: "date",
                        value: i.created_to,
                        min: i.created_from || void 0,
                        "aria-label": "添加结束日期",
                        onChange: P => a({
                            ...i,
                            created_to: P.target.value
                        })
                    })
                }), n.jsx(F, {
                    type: "submit",
                    disabled: y,
                    children: "查询"
                }), n.jsx(F, {
                    type: "button",
                    variant: "ghost",
                    onClick: () => {
                        const P = {
                            query: "",
                            owner: "",
                            created_from: "",
                            created_to: ""
                        };
                        a(P), u(P), h(1)
                    },
                    children: "重置"
                })]
            })
        }), k && n.jsx("p", {
            role: "alert",
            className: "text-[var(--err)] text-sm",
            children: k
        }), M && n.jsx("p", {
            role: "alert",
            className: "text-[var(--err)] text-sm",
            children: M
        }), n.jsx("div", {
            className: "overflow-x-auto rounded border border-[var(--rule)]",
            children: n.jsxs("table", {
                className: "w-full text-left text-[12px]",
                children: [n.jsx("thead", {
                    className: "bg-[var(--surface)]",
                    children: n.jsx("tr", {
                        children: ["账号", "归属", "添加时间", "归档时间", "最后异常", "操作"].map(P => n.jsx("th", {
                            className: "px-3 py-3 font-normal whitespace-nowrap",
                            children: P
                        }, P))
                    })
                }), n.jsxs("tbody", {
                    children: [y && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "p-6 text-center",
                            children: "加载中…"
                        })
                    }), !y && !k && !(_ != null && _.items.length) && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "p-6 text-center text-[var(--mute)]",
                            children: "没有匹配的归档账号"
                        })
                    }), _ == null ? void 0 : _.items.map(P => n.jsxs("tr", {
                        className: "border-t border-[var(--rule)]",
                        children: [n.jsxs("td", {
                            className: "px-3 py-3",
                            children: [n.jsx("div", {
                                children: P.name
                            }), n.jsx("div", {
                                className: "text-[var(--mute)]",
                                children: P.email
                            })]
                        }), n.jsx("td", {
                            className: "px-3 py-3",
                            children: P.owner_name || "平台自有"
                        }), n.jsx("td", {
                            className: "px-3 py-3 whitespace-nowrap",
                            children: ep(P.created_at)
                        }), n.jsx("td", {
                            className: "px-3 py-3 whitespace-nowrap",
                            children: ep(P.deleted_at)
                        }), n.jsx("td", {
                            className: "px-3 py-3 max-w-[320px] truncate",
                            title: P.last_error ?? void 0,
                            children: P.last_error || "—"
                        }), n.jsx("td", {
                            className: "px-3 py-3",
                            children: n.jsx(F, {
                                variant: "ghost",
                                size: "sm",
                                onClick: () => void K(P),
                                children: "详情"
                            })
                        })]
                    }, P.id))]
                })]
            })
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center justify-end gap-3 text-[12px]",
            children: [n.jsx("span", {
                children: _ ? `共 ${_.pagination.total_rows} 条 · 第 ${d} / ${_.pagination.total_pages} 页` : "—"
            }), n.jsx("div", {
                className: "w-32",
                children: n.jsx(nt, {
                    "aria-label": "每页条数",
                    value: m,
                    onChange: P => {
                        x(Number(P.target.value)), h(1)
                    },
                    children: [20, 50, 100].map(P => n.jsxs("option", {
                        value: P,
                        children: [P, " 条 / 页"]
                    }, P))
                })
            }), n.jsx(F, {
                disabled: y || d <= 1,
                onClick: () => h(P => P - 1),
                children: "上一页"
            }), n.jsx(F, {
                disabled: y || !_ || d >= _.pagination.total_pages,
                onClick: () => h(P => P + 1),
                children: "下一页"
            })]
        }), n.jsx(ir, {
            open: O !== null,
            title: "归档账号详情",
            onClose: R,
            children: S ? n.jsx("p", {
                children: "加载中…"
            }) : O && n.jsx("dl", {
                className: "space-y-3 text-sm",
                children: [
                    ["账号", O.name],
                    ["邮箱", O.email],
                    ["归属", O.owner_name || "平台自有"],
                    ["提供方 / 类型", `${O.provider} / ${O.auth_kind} / ${O.account_type}`],
                    ["添加时间", ep(O.created_at)],
                    ["归档时间", ep(O.deleted_at)],
                    ["最后使用", ep(O.last_used_at)],
                    ["健康状态", O.health_status],
                    ["最后异常", O.last_error]
                ].map(([P, I]) => n.jsxs("div", {
                    children: [n.jsx("dt", {
                        className: "text-[var(--mute)]",
                        children: P
                    }), n.jsx("dd", {
                        className: "mt-1 break-words whitespace-pre-wrap",
                        children: I || "—"
                    })]
                }, P))
            })
        })]
    })
}

