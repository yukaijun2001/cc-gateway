function Sbe() {
    var le, Ue, Ze;
    const e = Or($e => $e.user),
        t = wk(e),
        r = Eu(e),
        s = ai(),
        [i, a] = Ud(),
        o = i.get("query_id") ?? "",
        u = i.get("owner_user_id") ?? "",
        d = p.useMemo(() => AI("7"), []),
        [h, m] = p.useState("7"),
        [x, g] = p.useState(d.start),
        [B, _] = p.useState(d.end),
        [b, y] = p.useState("day"),
        [j, k] = p.useState([]),
        [D, O] = p.useState(null),
        [N, S] = p.useState(),
        [E, M] = p.useState(!1),
        [A, z] = p.useState(!1),
        [G, R] = p.useState(""),
        [K, P] = p.useState(1),
        [I, $] = p.useState(1),
        [Y, V] = p.useState(0),
        [W, X] = p.useState(Date.now()),
        L = (D == null ? void 0 : D.status) === "queued" || (D == null ? void 0 : D.status) === "running";
    p.useEffect(() => {
        if (!t) return;
        let $e = !0;
        return Q("/admin/vendors").then(Qe => {
            $e && k(Qe.items ?? [])
        }).catch(Qe => {
            $e && R(Qe instanceof Error ? Qe.message : "供应商列表加载失败")
        }), () => {
            $e = !1
        }
    }, [t]), p.useEffect(() => {
        if (!o) {
            O(null), S(void 0);
            return
        }
        const $e = new AbortController;
        let Qe;
        const Ct = async () => {
            z(!0);
            try {
                const ve = await Q(`/admin/vendor-usage/queries/${o}?page=${K}&account_page=${I}`, {
                    signal: $e.signal
                });
                if ($e.signal.aborted) return;
                O(ve.task), S(ve.result), R(""), (ve.task.status === "queued" || ve.task.status === "running") && (Qe = setTimeout(() => void Ct(), 2e3))
            } catch (ve) {
                if ($e.signal.aborted) return;
                R(ve instanceof Error ? ve.message : "查询状态加载失败"), ve instanceof Ia && [401, 403, 404].includes(ve.status) && (S(void 0), O(null)), (!(ve instanceof Ia) || ve.status >= 500) && (Qe = setTimeout(() => void Ct(), 3e3))
            } finally {
                $e.signal.aborted || z(!1)
            }
        };
        return Ct(), () => {
            $e.abort(), Qe && clearTimeout(Qe)
        }
    }, [o, K, I, Y, e == null ? void 0 : e.id]), p.useEffect(() => {
        if (!L) return;
        X(Date.now());
        const $e = setInterval(() => X(Date.now()), 1e3);
        return () => clearInterval($e)
    }, [L]);

    function H($e) {
        const Qe = new URLSearchParams(i);
        $e ? Qe.set("owner_user_id", $e) : Qe.delete("owner_user_id"), a(Qe, {
            replace: !0
        })
    }

    function re($e) {
        if (m($e), $e === "all") return;
        const Qe = AI($e);
        g(Qe.start), _(Qe.end)
    }
    async function ue() {
        var Ct;
        const $e = vf(x),
            Qe = vf(B);
        if (h !== "all" && (!$e || !Qe)) {
            R("请填写有效的开始时间和结束时间");
            return
        }
        M(!0), R("");
        try {
            const ve = await Q("/admin/vendor-usage/queries", {
                method: "POST",
                body: JSON.stringify({
                    ...h === "all" ? {
                        range: "all"
                    } : {
                        since: $e,
                        until: Qe
                    },
                    granularity: b,
                    ...t && u ? {
                        owner_user_id: u
                    } : {}
                })
            });
            O(ve.task), S(void 0), P(1), $(1);
            const dt = new URLSearchParams(i);
            dt.set("query_id", ve.task.id), a(dt, {
                replace: !0
            })
        } catch (ve) {
            R(ve instanceof Error ? ve.message : "提交查询失败");
            const dt = ve instanceof Ia ? (Ct = ve.detail) == null ? void 0 : Ct.task_id : void 0;
            if (dt) {
                const Ut = new URLSearchParams(i);
                Ut.set("query_id", dt), a(Ut, {
                    replace: !0
                }), V(ct => ct + 1)
            }
        } finally {
            M(!1)
        }
    }
    async function ye() {
        if (o) try {
            await Q(`/admin/vendor-usage/queries/${o}`, {
                method: "DELETE"
            }), V($e => $e + 1)
        } catch ($e) {
            R($e instanceof Error ? $e.message : "取消失败")
        }
    }

    function Me() {
        D && (m(D.input.range === "all" ? "all" : "7"), g(Kp(D.input.since)), _(Kp(D.input.until)), y(D.input.granularity), H(D.input.owner_user_id ?? ""))
    }
    const Re = N == null ? void 0 : N.totals,
        We = (D == null ? void 0 : D.input.granularity) ?? b,
        _e = ((le = j.find($e => $e.id === (D == null ? void 0 : D.input.owner_user_id))) == null ? void 0 : le.username) ?? ((D == null ? void 0 : D.input.owner_user_id) === (e == null ? void 0 : e.id) ? "仅我的账号" : r ? "我和直属子账号" : (e == null ? void 0 : e.role) === "admin" ? "全部供应商与平台账号" : "我的账号"),
        Te = D ? `${D.input.range==="all"?"全部历史":Kp(D.input.since).replace("T"," ")} ~ ${Kp(D.input.until).replace("T"," ")}` : "提交查询后显示统计",
        De = D ? Math.max(0, Math.floor(((D.completed_at ? Date.parse(D.completed_at) : W) - Date.parse(D.created_at)) / 1e3)) : 0,
        Z = Math.max(1, ...((N == null ? void 0 : N.days) ?? []).map($e => ay($e.requests)));
    return n.jsxs("div", {
        className: "mx-auto max-w-[1200px] space-y-6",
        children: [n.jsxs("header", {
            className: "flex flex-wrap items-end justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: "用量统计"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--mute)]",
                    children: "提交查询任务，查看归属账号的请求、Token 与成本"
                })]
            }), n.jsx(F, {
                variant: "default",
                onClick: () => s(CK(i.toString())),
                children: "返回"
            })]
        }), n.jsxs("div", {
            className: "space-y-3 rounded border border-[var(--rule)] bg-[var(--surface)] p-3",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-end gap-3",
                children: [t && n.jsx(te, {
                    label: "供应商筛选",
                    className: "min-w-[240px] max-w-[420px] flex-1",
                    children: n.jsx($B, {
                        "aria-label": "搜索供应商",
                        value: u,
                        onChange: H,
                        emptyLabel: r ? "我和直属子账号" : "全部供应商与平台账号",
                        searchPlaceholder: "搜索供应商",
                        options: [...r && (e != null && e.id) ? [{
                            value: e.id,
                            label: "仅我的账号",
                            identity: "供应商管理员",
                            parent: "无上级"
                        }] : [], ...j.map($e => py($e))]
                    })
                }), n.jsx(te, {
                    label: "开始时间（北京时间）",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        step: 1,
                        value: h === "all" ? "" : x,
                        onChange: $e => {
                            m("7"), g($e.target.value)
                        }
                    })
                }), n.jsx(te, {
                    label: "结束时间（含该秒）",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        step: 1,
                        value: h === "all" ? "" : B,
                        onChange: $e => {
                            m("7"), _($e.target.value)
                        }
                    })
                })]
            }), n.jsxs("div", {
                className: "flex flex-wrap items-center gap-3",
                children: [n.jsx(_r, {
                    options: wbe,
                    value: h,
                    onChange: re
                }), n.jsx(te, {
                    label: "统计粒度",
                    children: n.jsx(_r, {
                        options: Ww,
                        value: b,
                        onChange: y
                    })
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: E || L,
                    onClick: () => void ue(),
                    children: E ? "提交中…" : "提交查询"
                }), L && n.jsx(F, {
                    onClick: () => void ye(),
                    children: "取消查询"
                })]
            }), n.jsx("p", {
                className: "text-xs text-[var(--ink-3)]",
                children: "支持全部已保留数据，也可自定义任意时间范围。查询在后台执行，刷新页面可继续查看；结果保留 24 小时。"
            })]
        }), G && n.jsxs("div", {
            role: "alert",
            className: "rounded border border-[var(--err)] p-3 text-sm text-[var(--err)]",
            children: [G, n.jsx(F, {
                size: "sm",
                onClick: () => V($e => $e + 1),
                children: "重试加载"
            })]
        }), D && n.jsxs("div", {
            role: "status",
            className: "rounded border border-[var(--rule)] p-3 text-sm",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-2",
                children: [n.jsxs("span", {
                    children: [jbe[D.status], " · 已用时 ", De, " 秒"]
                }), n.jsx(F, {
                    size: "sm",
                    onClick: Me,
                    children: "使用本次查询条件"
                })]
            }), n.jsxs("p", {
                className: "mt-1 text-xs text-[var(--ink-3)]",
                children: [_e, " · ", Te, " · ", (Ue = Ww.find($e => $e.value === D.input.granularity)) == null ? void 0 : Ue.label]
            }), L && n.jsx("p", {
                className: "mt-1 text-xs",
                children: "任务完成后自动显示结果，单次查询最长 10 分钟。"
            }), D.error && n.jsx("p", {
                className: "mt-2 text-[var(--err)]",
                children: D.error
            })]
        }), n.jsxs("div", {
            className: "grid grid-cols-1 overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)] sm:grid-cols-5",
            children: [n.jsx(Ap, {
                label: "请求数",
                value: Re ? cd(Re.requests) : "—",
                hint: "本次查询全部请求"
            }), n.jsx(Ap, {
                label: "Tokens",
                value: Re ? cd(Re.tokens) : "—",
                hint: "输入与输出合计"
            }), n.jsx(Ap, {
                label: "成本",
                value: Re ? Jw(Re.cost) : "—",
                hint: "实际计费记录汇总"
            }), n.jsx(Ap, {
                label: "Opus 已用额度",
                value: pl(Re == null ? void 0 : Re.model_usage.opus),
                hint: "缓存补偿前"
            }), n.jsx(Ap, {
                label: "Fable 已用额度",
                value: pl(Re == null ? void 0 : Re.model_usage.fable),
                hint: "缓存补偿前"
            })]
        }), n.jsxs("section", {
            className: "rounded border border-[var(--rule)] bg-[var(--surface)]",
            children: [n.jsxs("div", {
                className: "border-b border-[var(--rule)] px-4 py-3",
                children: [n.jsxs("h2", {
                    className: "font-serif text-[17px]",
                    children: [(Ze = Ww.find($e => $e.value === We)) == null ? void 0 : Ze.label, "趋势"]
                }), n.jsx("p", {
                    className: "text-xs text-[var(--ink-3)]",
                    children: "请求数、Tokens 与成本 · 北京时间"
                })]
            }), n.jsx("div", {
                className: "overflow-x-auto",
                children: n.jsxs("table", {
                    className: "w-full min-w-[640px] text-left text-xs",
                    children: [n.jsx("thead", {
                        children: n.jsxs("tr", {
                            children: [n.jsx("th", {
                                className: "px-4 py-2",
                                children: "时间"
                            }), n.jsx("th", {
                                className: "w-[42%] px-4 py-2",
                                children: "请求数"
                            }), n.jsx("th", {
                                className: "px-4 py-2 text-right",
                                children: "Tokens"
                            }), n.jsx("th", {
                                className: "px-4 py-2 text-right",
                                children: "成本"
                            })]
                        })
                    }), n.jsxs("tbody", {
                        children: [N == null ? void 0 : N.days.map($e => n.jsxs("tr", {
                            className: "border-t border-[var(--rule)]",
                            children: [n.jsx("td", {
                                className: "whitespace-nowrap px-4 py-3 font-mono",
                                children: Cbe($e.day, We)
                            }), n.jsx("td", {
                                className: "px-4 py-3",
                                children: n.jsxs("div", {
                                    className: "flex items-center gap-3",
                                    children: [n.jsx("div", {
                                        className: "h-1.5 flex-1 bg-[var(--rule-2)]",
                                        children: n.jsx("div", {
                                            className: "h-full bg-[var(--accent)]",
                                            style: {
                                                width: `${Math.max(2,ay($e.requests)/Z*100)}%`
                                            }
                                        })
                                    }), n.jsx("span", {
                                        className: "w-16 text-right",
                                        children: cd($e.requests)
                                    })]
                                })
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: cd($e.tokens)
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: Jw($e.cost)
                            })]
                        }, $e.day)), !(N != null && N.days.length) && n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 4,
                                className: "px-4 py-10 text-center text-[var(--ink-3)]",
                                children: L ? "查询任务执行中…" : N ? "所选范围内暂无用量记录" : "提交查询后显示结果"
                            })
                        })]
                    })]
                })
            }), N && n.jsx(TI, {
                loading: A,
                page: N.page,
                count: N.bucket_count,
                size: N.page_size,
                onChange: P
            })]
        }), n.jsxs("section", {
            className: "rounded border border-[var(--rule)] bg-[var(--surface)]",
            children: [n.jsxs("div", {
                className: "border-b border-[var(--rule)] px-4 py-3",
                children: [n.jsx("h2", {
                    className: "font-serif text-[17px]",
                    children: "按账号明细"
                }), n.jsx("p", {
                    className: "text-xs text-[var(--ink-3)]",
                    children: "按成本从高到低排列"
                })]
            }), n.jsx("div", {
                className: "overflow-x-auto",
                children: n.jsxs("table", {
                    className: "w-full min-w-[640px] text-xs",
                    children: [n.jsx("thead", {
                        children: n.jsx("tr", {
                            children: ["账号", "Opus 已用额度", "Fable 已用额度", "请求数", "Tokens", "成本"].map(($e, Qe) => n.jsx("th", {
                                className: `px-4 py-2 ${Qe?"text-right":"text-left"}`,
                                children: $e
                            }, $e))
                        })
                    }), n.jsxs("tbody", {
                        children: [N == null ? void 0 : N.accounts.map($e => n.jsxs("tr", {
                            className: "border-t border-[var(--rule)]",
                            children: [n.jsxs("td", {
                                className: "px-4 py-3",
                                children: [n.jsx("div", {
                                    children: $e.name || "未命名账号"
                                }), n.jsx("div", {
                                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                                    children: $e.account_id
                                })]
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: pl($e.model_usage.opus)
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: pl($e.model_usage.fable)
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: cd($e.requests)
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: cd($e.tokens)
                            }), n.jsx("td", {
                                className: "px-4 py-3 text-right",
                                children: Jw($e.cost)
                            })]
                        }, $e.account_id)), !(N != null && N.accounts.length) && n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 6,
                                className: "px-4 py-10 text-center text-[var(--ink-3)]",
                                children: L ? "查询任务执行中…" : N ? "所选范围内暂无账号用量" : "提交查询后显示结果"
                            })
                        })]
                    })]
                })
            }), N && n.jsx(TI, {
                loading: A,
                page: N.account_page,
                count: N.account_count,
                size: N.page_size,
                onChange: $
            })]
        })]
    })
}

