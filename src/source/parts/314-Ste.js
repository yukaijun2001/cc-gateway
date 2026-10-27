function Ste() {
    const [e, t] = p.useState("queue"), [r, s] = p.useState("all"), [i, a] = p.useState("all"), [o, u] = p.useState(""), [d, h] = p.useState(""), [m, x] = p.useState([]), [g, B] = p.useState(1), [_, b] = p.useState(0), [y, j] = p.useState(0), [k, D] = p.useState(OT), [O, N] = p.useState([]), [S, E] = p.useState([]), [M, A] = p.useState([]), [z, G] = p.useState([]), [R, K] = p.useState([]), [P, I] = p.useState([]), [$, Y] = p.useState(!1), [V, W] = p.useState(!0), [X, L] = p.useState(!1), [H, re] = p.useState(null), [ue, ye] = p.useState(null), [Me, Re] = p.useState(!1), [We, _e] = p.useState(""), [Te, De] = p.useState(""), [Z, le] = p.useState(null), [Ue, Ze] = p.useState(() => mT(null)), [$e, Qe] = p.useState(!1), [Ct, ve] = p.useState(() => pT()), [dt, Ut] = p.useState(""), [ct, mt] = p.useState(new Set), [q, pe] = p.useState(null), [ke, wt] = p.useState(!1), kt = p.useMemo(() => s6(We), [We]), it = p.useMemo(() => XZ(We), [We]), Cn = kt.length - it.length, xt = p.useMemo(() => O.find(se => se.id === Te) ?? null, [Te, O]), Hr = p.useMemo(() => yte(r, i), [i, r]), ht = p.useCallback(async (se = !1) => {
        se || W(!0), re(null);
        try {
            const st = d ? `&q=${encodeURIComponent(d)}` : "",
                [yt, pr, os, Tr, Qn, Ur, zr] = await Promise.all([Q(`/admin/sk-onboarding/queue?status=${Hr.join(",")}&page=${g}&page_size=100${st}`), Q("/admin/sk-onboarding/tasks"), Q("/admin/sk-onboarding/runs?limit=200"), Q("/admin/sk-onboarding/queue-events?limit=200"), Q("/admin/groups"), Q("/admin/cc-disguise-templates").catch(() => ({
                    items: []
                })), Q("/admin/outbound-proxies?limit=1000&available_for_binding=1").catch(() => ({
                    proxies: []
                }))]);
            x(yt.items ?? []), b(yt.total ?? 0), j(yt.total_pages ?? 0), D({
                ...OT,
                ...yt.status_counts ?? {}
            }), yt.total_pages > 0 && yt.page > yt.total_pages && B(yt.total_pages), N(pr.items ?? []), E(os.items ?? []), A(Tr.items ?? []), Y(pr.automatic_worker_enabled === !0), G(Qn.items ?? []), K(Ur.items ?? []), I(zr.proxies ?? [])
        } catch (st) {
            re(st instanceof Error ? st.message : "自动上号数据加载失败")
        } finally {
            se || W(!1)
        }
    }, [g, d, Hr]);
    p.useEffect(() => {
        const se = window.setTimeout(() => {
            h(o.trim()), B(1), mt(new Set)
        }, 300);
        return () => window.clearTimeout(se)
    }, [o]), p.useEffect(() => {
        ht();
        const se = window.setInterval(() => void ht(!0), 15e3);
        return () => window.clearInterval(se)
    }, [ht]), p.useEffect(() => {
        Ze(mT(Z))
    }, [Z]), p.useEffect(() => {
        Te && !O.some(se => se.id === Te) && De("")
    }, [Te, O]), p.useEffect(() => {
        const se = new Set(m.filter(st => st.status !== "running").map(st => st.id));
        mt(st => new Set([...st].filter(yt => se.has(yt))))
    }, [m]);
    const zt = m,
        Wt = p.useMemo(() => zt.filter(se => np.has(se.status)), [zt]),
        Ne = p.useMemo(() => zt.filter(se => se.status !== "running"), [zt]),
        rt = p.useMemo(() => m.filter(se => ct.has(se.id) && np.has(se.status)).map(se => se.id), [m, ct]),
        jt = p.useMemo(() => Ne.filter(se => ct.has(se.id)).length, [ct, Ne]),
        Yt = Ne.length > 0 && jt === Ne.length,
        Bt = p.useMemo(() => ({
            all: G0(k, "all"),
            pending: k.pending,
            running: k.running,
            failed: G0(k, "failed"),
            invalid: k.sk_invalid,
            duplicate: k.duplicate,
            imported: k.imported
        }), [k]),
        at = () => {
            re(null), ye(null)
        },
        Yr = () => {
            if (at(), !Te) {
                const se = O.filter(st => st.enabled);
                se.length === 1 && De(se[0].id)
            }
            Re(!0)
        },
        Tt = async () => {
            if (it.length !== 0) {
                L(!0), at();
                try {
                    const se = await Q("/admin/sk-onboarding/queue", {
                            method: "POST",
                            body: JSON.stringify({
                                session_keys: it,
                                task_id: Te || null
                            })
                        }),
                        st = xt ? `，关联规则「${xt.name}」` : "，未关联规则";
                    ye(`已入队 ${se.inserted} 个，重复 ${se.duplicate} 个，无效 ${se.invalid} 个${st}`), _e(""), Re(!1), t("queue"), s("pending"), a("all"), B(1), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "Session Key 入队失败")
                } finally {
                    L(!1)
                }
            }
        }, mr = async se => {
            L(!0), at();
            try {
                const st = await Q(`/admin/sk-onboarding/queue/${se.id}/prebind`, {
                    method: "POST"
                });
                st.item.status === "proxy_failed" ? re(st.item.last_error ?? `${se.session_key_hint} 预绑定失败`) : ye(`${se.session_key_hint} 已完成预绑定：${Up(st.item)}`), await ht(!0)
            } catch (st) {
                re(st instanceof Error ? st.message : "预绑定失败")
            } finally {
                L(!1)
            }
        }, Nt = se => {
            const st = Array.from(new Set(se)).filter(yt => m.some(pr => pr.id === yt && np.has(pr.status)));
            st.length !== 0 && (at(), wt(!1), pe(st))
        }, Xn = async () => {
            if (!(!q || q.length === 0)) {
                L(!0), at();
                try {
                    const se = await Q("/admin/sk-onboarding/queue/retry", {
                        method: "POST",
                        body: JSON.stringify({
                            ids: q,
                            rebind_proxy: ke
                        })
                    });
                    pe(null), mt(new Set), se.proxy_failed > 0 ? re(`已提交 ${se.retried} 条，其中 ${se.proxy_failed} 条未找到新的可用代理`) : ye(`已提交 ${se.queued} 条重试${ke?"，并换绑新的代理 IP":""}`), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "重试失败")
                } finally {
                    L(!1)
                }
            }
        }, Fr = (se, st) => {
            mt(yt => {
                const pr = new Set(yt);
                return st ? pr.add(se) : pr.delete(se), pr
            })
        }, on = se => {
            mt(st => {
                const yt = new Set(st);
                for (const pr of Ne) se ? yt.add(pr.id) : yt.delete(pr.id);
                return yt
            })
        }, br = async () => {
            const se = [...ct];
            if (!(se.length === 0 || !await At.confirm(`批量删除队列项？本次将删除 ${se.length} 条非运行记录，删除后无法恢复。`, {
                    danger: !0
                }))) {
                L(!0), at();
                try {
                    const yt = await Q("/admin/sk-onboarding/queue/delete", {
                        method: "POST",
                        body: JSON.stringify({
                            ids: se
                        })
                    });
                    mt(new Set), ye(`已删除 ${yt.deleted} 条${yt.not_deleted>0?`，${yt.not_deleted} 条正在运行或不存在`:""}`), await ht(!0)
                } catch (yt) {
                    re(yt instanceof Error ? yt.message : "批量删除失败")
                } finally {
                    L(!1)
                }
            }
        }, cr = async se => {
            if (await At.confirm(`删除队列项「${se.session_key_hint}」？`, {
                    danger: !0
                })) {
                L(!0), at();
                try {
                    await Q(`/admin/sk-onboarding/queue/${se.id}`, {
                        method: "DELETE"
                    }), (Z == null ? void 0 : Z.id) === se.id && le(null), ye("队列项已删除"), await ht(!0)
                } catch (yt) {
                    re(yt instanceof Error ? yt.message : "删除失败")
                } finally {
                    L(!1)
                }
            }
        }, gr = async () => {
            if (Z) {
                L(!0), at();
                try {
                    await Q(`/admin/sk-onboarding/queue/${Z.id}/config`, {
                        method: "PATCH",
                        body: JSON.stringify(Ue)
                    }), le(null), ye("队列配置已保存"), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "保存配置失败")
                } finally {
                    L(!1)
                }
            }
        }, Zt = () => {
            at();
            const se = pT();
            ve(se), Ut(JSON.stringify(se)), Qe(!0)
        }, En = se => {
            at();
            const st = eee(se);
            ve(st), Ut(JSON.stringify(st)), Qe(!0)
        }, Ar = async () => {
            JSON.stringify(Ct) !== dt && !await At.confirm("放弃未保存的规则修改？") || Qe(!1)
        }, vr = async () => {
            L(!0), at();
            try {
                const se = Ct.id ? `/admin/sk-onboarding/tasks/${Ct.id}` : "/admin/sk-onboarding/tasks";
                await Q(se, {
                    method: Ct.id ? "PATCH" : "POST",
                    body: JSON.stringify(wte(Ct))
                }), Qe(!1), ye("自动上号规则已保存"), await ht(!0)
            } catch (se) {
                re(se instanceof Error ? se.message : "保存规则失败")
            } finally {
                L(!1)
            }
        }, kr = async se => {
            if (!se) return;
            const st = O.find(pr => pr.id === se);
            if (await At.confirm(`删除规则「${(st==null?void 0:st.name)??Ct.name}」？`, {
                    danger: !0
                })) {
                L(!0), at();
                try {
                    await Q(`/admin/sk-onboarding/tasks/${se}`, {
                        method: "DELETE"
                    }), Qe(!1), ye("自动上号规则已删除"), await ht(!0)
                } catch (pr) {
                    re(pr instanceof Error ? pr.message : "删除规则失败")
                } finally {
                    L(!1)
                }
            }
        }, mn = (se, st) => {
            Ze(yt => ({
                ...yt,
                account_policy: {
                    ...yt.account_policy,
                    [se]: st
                }
            }))
        }, Xt = (se, st) => {
            ve(yt => ({
                ...yt,
                account_policy: {
                    ...yt.account_policy,
                    [se]: st
                }
            }))
        }, Cr = (se, st) => {
            Ze(yt => ({
                ...yt,
                group_ids: st ? Array.from(new Set([...yt.group_ids, se])) : yt.group_ids.filter(pr => pr !== se)
            }))
        }, Qt = (se, st) => {
            ve(yt => ({
                ...yt,
                group_ids: st ? Array.from(new Set([...yt.group_ids, se])) : yt.group_ids.filter(pr => pr !== se)
            }))
        };
    return n.jsxs("div", {
        className: "mx-auto max-w-[1440px] space-y-5",
        children: [n.jsxs("header", {
            className: "flex flex-wrap items-end justify-between gap-4",
            children: [n.jsxs("div", {
                className: "min-w-0",
                children: [n.jsxs(Hx, {
                    to: "/admin/accounts",
                    className: "mb-2 inline-flex items-center gap-1 text-[11px] font-mono text-[var(--ink-3)] hover:text-[var(--ink)]",
                    children: [n.jsx(Xee, {
                        size: 13
                    }), "账号池"]
                }), n.jsx("h1", {
                    className: "font-serif text-[26px] leading-tight text-[var(--ink)]",
                    children: "自动上号"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--ink-3)]",
                    children: "Claude Session Key 队列与自动上号规则"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(Ck, {
                    content: "刷新",
                    children: n.jsx(F, {
                        variant: "default",
                        onClick: () => void ht(),
                        disabled: V,
                        "aria-label": "刷新",
                        className: "size-8 justify-center px-0",
                        children: n.jsx(f6, {
                            size: 14,
                            className: V ? "animate-spin" : ""
                        })
                    })
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: Yr,
                    children: [kt.length > 0 ? n.jsx(tte, {
                        size: 14
                    }) : n.jsx(a_, {
                        size: 14
                    }), kt.length > 0 ? `继续编辑 SK · ${kt.length}` : "导入 SK"]
                })]
            })]
        }), n.jsxs("div", {
            className: `flex flex-wrap items-center gap-3 border-y px-1 py-3 ${$?"border-[var(--ok)]/40":"border-[var(--warn)]/40"}`,
            children: [n.jsx("div", {
                className: `grid size-8 place-items-center rounded-full ${$?"bg-[var(--ok-weak)] text-[var(--ok)]":"bg-[var(--warn-weak)] text-[var(--warn)]"}`,
                children: $ ? n.jsx(wT, {
                    size: 17
                }) : n.jsx(kT, {
                    size: 17
                })
            }), n.jsxs("div", {
                className: "min-w-[220px] flex-1",
                children: [n.jsx("div", {
                    className: "text-[13px] font-medium text-[var(--ink)]",
                    children: $ ? "自动执行中" : "当前为配置模式"
                }), n.jsx("div", {
                    className: "mt-0.5 text-[11px] text-[var(--ink-3)]",
                    children: $ ? "队列会按已启用规则自动处理" : "执行器尚未启用；规则和 SK 关联可以保存，但不会自动消费待处理队列"
                })]
            }), n.jsx(he, {
                tone: $ ? "ok" : "warn",
                children: $ ? "worker on" : "worker off"
            })]
        }), n.jsxs("div", {
            className: "grid grid-cols-2 divide-x divide-y border-b border-[var(--rule)] sm:grid-cols-4 xl:grid-cols-7 xl:divide-y-0",
            children: [n.jsx(Ql, {
                label: "总数",
                value: Bt.all
            }), n.jsx(Ql, {
                label: "待处理",
                value: Bt.pending,
                tone: Bt.pending > 0 ? "warn" : void 0
            }), n.jsx(Ql, {
                label: "处理中",
                value: Bt.running
            }), n.jsx(Ql, {
                label: "失败总计",
                value: Bt.failed,
                tone: Bt.failed > 0 ? "err" : void 0
            }), n.jsx(Ql, {
                label: "SK 无效",
                value: Bt.invalid,
                tone: Bt.invalid > 0 ? "err" : void 0
            }), n.jsx(Ql, {
                label: "重复",
                value: Bt.duplicate,
                tone: Bt.duplicate > 0 ? "warn" : void 0
            }), n.jsx(Ql, {
                label: "已导入",
                value: Bt.imported,
                tone: "ok"
            })]
        }), (H || ue) && n.jsxs("div", {
            className: `flex items-start gap-2 rounded-[4px] border px-3 py-2 text-[12px] ${H?"border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)]":"border-[var(--ok)] bg-[var(--ok-weak)] text-[var(--ok)]"}`,
            children: [H ? n.jsx(ate, {
                size: 15,
                className: "mt-px shrink-0"
            }) : n.jsx(wT, {
                size: 15,
                className: "mt-px shrink-0"
            }), n.jsx("span", {
                children: H ?? ue
            })]
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3",
            children: [n.jsx(_r, {
                value: e,
                onChange: t,
                options: [{
                    value: "queue",
                    label: "上号队列"
                }, {
                    value: "rules",
                    label: "自动上号规则"
                }, {
                    value: "logs",
                    label: "上号日志"
                }]
            }), n.jsx("span", {
                className: "text-[10px] font-mono uppercase tracking-wider text-[var(--ink-3)]",
                children: "每 15 秒刷新"
            })]
        }), e === "queue" ? n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-center gap-2",
                children: [n.jsx("div", {
                    className: "flex flex-wrap items-center gap-1",
                    children: Object.keys(DT).map(se => {
                        const st = G0(k, se);
                        return n.jsxs("button", {
                            type: "button",
                            onClick: () => {
                                s(se), a("all"), B(1), mt(new Set)
                            },
                            className: `h-8 rounded-[4px] border px-2.5 text-[11px] font-mono transition-colors ${r===se?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)]"}`,
                            children: [DT[se], " ", n.jsx("span", {
                                className: "opacity-70",
                                children: st
                            })]
                        }, se)
                    })
                }), n.jsxs("div", {
                    className: "relative ml-auto w-full sm:w-[260px]",
                    children: [n.jsx(ite, {
                        size: 14,
                        className: "pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]"
                    }), n.jsx("input", {
                        value: o,
                        onChange: se => u(se.target.value),
                        placeholder: "搜索 SK、IP 或错误",
                        className: "h-8 w-full rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] pl-8 pr-3 font-mono text-[11px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    })]
                })]
            }), n.jsxs("div", {
                className: "flex flex-wrap items-center gap-2 border-y border-[var(--rule)] py-2",
                children: [r === "failed" && n.jsx(nt, {
                    "aria-label": "失败状态",
                    value: i,
                    onChange: se => {
                        a(se.target.value), B(1), mt(new Set)
                    },
                    className: "w-full sm:w-[180px]",
                    children: Object.keys(ET).map(se => n.jsxs("option", {
                        value: se,
                        children: [ET[se], " · ", se === "all" ? Bt.failed : k[se]]
                    }, se))
                }), n.jsxs("span", {
                    className: "mr-auto font-mono text-[10px] text-[var(--ink-3)]",
                    children: ["当前可选 ", Ne.length, " 条 · 已选 ", ct.size, " 条 · 可重试 ", rt.length, " 条"]
                }), n.jsxs(F, {
                    variant: "default",
                    onClick: () => Nt(rt),
                    disabled: X || rt.length === 0,
                    children: [n.jsx(tp, {
                        size: 14
                    }), "重试所选 · ", rt.length]
                }), n.jsxs(F, {
                    variant: "danger",
                    onClick: () => void br(),
                    disabled: X || ct.size === 0,
                    children: [n.jsx(pd, {
                        size: 14
                    }), "删除所选 · ", ct.size]
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: () => Nt(Wt.map(se => se.id)),
                    disabled: X || Wt.length === 0,
                    children: [n.jsx(tp, {
                        size: 14
                    }), "本页一键重试 · ", Wt.length]
                })]
            }), n.jsx("div", {
                className: "hidden overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] md:block",
                children: n.jsxs("table", {
                    className: "w-full table-fixed text-[12px]",
                    children: [n.jsx("thead", {
                        className: "bg-[var(--mute-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: n.jsxs("tr", {
                            children: [n.jsx("th", {
                                className: "w-10 px-3 py-2 text-left",
                                children: n.jsx(bt, {
                                    "aria-label": "选择当前筛选中的全部非运行项",
                                    checked: Yt,
                                    onChange: se => on(se.target.checked)
                                })
                            }), n.jsx("th", {
                                className: "w-[15%] px-3 py-2 text-left",
                                children: "Session Key"
                            }), n.jsx("th", {
                                className: "w-[10%] px-3 py-2 text-left",
                                children: "状态"
                            }), n.jsx("th", {
                                className: "w-[14%] px-3 py-2 text-left",
                                children: "已绑定 IP"
                            }), n.jsx("th", {
                                className: "w-[16%] px-3 py-2 text-left",
                                children: "规则 / 策略"
                            }), n.jsx("th", {
                                className: "w-[6%] px-3 py-2 text-right",
                                children: "尝试"
                            }), n.jsx("th", {
                                className: "w-[12%] px-3 py-2 text-left",
                                children: "更新时间"
                            }), n.jsx("th", {
                                className: "px-3 py-2 text-left",
                                children: "最近失败原因"
                            }), n.jsx("th", {
                                className: "w-[144px] px-3 py-2 text-right",
                                children: "操作"
                            })]
                        })
                    }), n.jsx("tbody", {
                        children: V ? n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 9,
                                className: "h-40 text-center text-[var(--ink-3)]",
                                children: n.jsx(Pl, {
                                    size: 18,
                                    className: "mx-auto animate-spin"
                                })
                            })
                        }) : zt.length === 0 ? n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 9,
                                className: "h-40 text-center text-[12px] text-[var(--ink-3)]",
                                children: "暂无匹配记录"
                            })
                        }) : zt.map(se => n.jsxs("tr", {
                            className: "border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60",
                            children: [n.jsx("td", {
                                className: "px-3 py-3",
                                children: se.status !== "running" && n.jsx(bt, {
                                    "aria-label": `选择 ${se.session_key_hint}`,
                                    checked: ct.has(se.id),
                                    onChange: st => Fr(se.id, st.target.checked)
                                })
                            }), n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(l_, {
                                    hint: se.session_key_hint,
                                    rows: MT(se)
                                })
                            }), n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(he, {
                                    tone: Zj(se.status),
                                    children: df(se.status)
                                })
                            }), n.jsx("td", {
                                className: "truncate px-3 py-3 font-mono text-[11px] text-[var(--ink-2)]",
                                title: Up(se),
                                children: Up(se)
                            }), n.jsx("td", {
                                className: "truncate px-3 py-3 text-[11px] text-[var(--ink-2)]",
                                title: K0(se),
                                children: K0(se)
                            }), n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono text-[11px]",
                                children: se.attempt_count
                            }), n.jsx("td", {
                                className: "px-3 py-3 font-mono text-[10px] text-[var(--ink-3)]",
                                children: Ml(se.updated_at)
                            }), n.jsx("td", {
                                className: "truncate px-3 py-3 text-[11px] text-[var(--err)]",
                                title: se.last_error ?? "",
                                children: se.last_error ?? "-"
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: n.jsxs("div", {
                                    className: "flex justify-end gap-0.5",
                                    children: [PT(se) && n.jsx(Vo, {
                                        label: "预绑定 IP",
                                        onClick: () => void mr(se),
                                        disabled: X,
                                        children: n.jsx(jT, {
                                            size: 14
                                        })
                                    }), n.jsx(Vo, {
                                        label: "配置",
                                        onClick: () => le(se),
                                        disabled: X || se.status === "running",
                                        children: n.jsx(ST, {
                                            size: 14
                                        })
                                    }), np.has(se.status) && n.jsx(Vo, {
                                        label: "立即重试",
                                        onClick: () => Nt([se.id]),
                                        disabled: X,
                                        children: n.jsx(tp, {
                                            size: 14
                                        })
                                    }), n.jsx(Vo, {
                                        label: "删除",
                                        onClick: () => void cr(se),
                                        disabled: X || se.status === "running",
                                        danger: !0,
                                        children: n.jsx(pd, {
                                            size: 14
                                        })
                                    })]
                                })
                            })]
                        }, se.id))
                    })]
                })
            }), n.jsx("div", {
                className: "space-y-2 md:hidden",
                children: V ? n.jsx("div", {
                    className: "grid h-32 place-items-center text-[var(--ink-3)]",
                    children: n.jsx(Pl, {
                        size: 18,
                        className: "animate-spin"
                    })
                }) : zt.length === 0 ? n.jsx("div", {
                    className: "grid h-32 place-items-center border-y border-[var(--rule)] text-[12px] text-[var(--ink-3)]",
                    children: "暂无匹配记录"
                }) : zt.map(se => n.jsxs("article", {
                    className: "rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] p-3",
                    children: [n.jsxs("div", {
                        className: "flex min-w-0 items-start gap-2",
                        children: [se.status !== "running" && n.jsx(bt, {
                            "aria-label": `选择 ${se.session_key_hint}`,
                            checked: ct.has(se.id),
                            onChange: st => Fr(se.id, st.target.checked)
                        }), n.jsxs("div", {
                            className: "min-w-0 flex-1",
                            children: [n.jsx(l_, {
                                hint: se.session_key_hint,
                                rows: MT(se)
                            }), n.jsxs("div", {
                                className: "mt-1 font-mono text-[10px] text-[var(--ink-2)]",
                                children: ["已绑定 IP · ", Up(se)]
                            }), n.jsxs("div", {
                                className: "mt-1 text-[10px] text-[var(--ink-3)]",
                                children: [K0(se), " · ", Ml(se.updated_at)]
                            })]
                        }), n.jsx(he, {
                            tone: Zj(se.status),
                            children: df(se.status)
                        })]
                    }), se.last_error && n.jsx("p", {
                        className: "mt-2 line-clamp-2 text-[11px] text-[var(--err)]",
                        children: se.last_error
                    }), n.jsxs("div", {
                        className: "mt-2 flex items-center justify-between border-t border-[var(--rule)] pt-2",
                        children: [n.jsxs("span", {
                            className: "font-mono text-[10px] text-[var(--ink-3)]",
                            children: ["尝试 ", se.attempt_count]
                        }), n.jsxs("div", {
                            className: "flex gap-0.5",
                            children: [PT(se) && n.jsx(Vo, {
                                label: "预绑定 IP",
                                onClick: () => void mr(se),
                                disabled: X,
                                children: n.jsx(jT, {
                                    size: 14
                                })
                            }), n.jsx(Vo, {
                                label: "配置",
                                onClick: () => le(se),
                                disabled: X || se.status === "running",
                                children: n.jsx(ST, {
                                    size: 14
                                })
                            }), np.has(se.status) && n.jsx(Vo, {
                                label: "立即重试",
                                onClick: () => Nt([se.id]),
                                disabled: X,
                                children: n.jsx(tp, {
                                    size: 14
                                })
                            }), n.jsx(Vo, {
                                label: "删除",
                                onClick: () => void cr(se),
                                disabled: X || se.status === "running",
                                danger: !0,
                                children: n.jsx(pd, {
                                    size: 14
                                })
                            })]
                        })]
                    })]
                }, se.id))
            }), n.jsxs("div", {
                className: "flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3 text-[10px] font-mono text-[var(--ink-3)]",
                children: [n.jsxs("span", {
                    children: ["第 ", g, " / ", Math.max(y, 1), " 页 · 本筛选共 ", _, " 条 · 本页 ", zt.length, " 条"]
                }), n.jsxs("div", {
                    className: "flex gap-2",
                    children: [n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        disabled: V || g <= 1,
                        onClick: () => {
                            mt(new Set), B(se => Math.max(1, se - 1))
                        },
                        children: "上一页"
                    }), n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        disabled: V || y === 0 || g >= y,
                        onClick: () => {
                            mt(new Set), B(se => se + 1)
                        },
                        children: "下一页"
                    })]
                })]
            })]
        }) : e === "rules" ? n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsxs("div", {
                className: "flex items-center justify-between gap-3",
                children: [n.jsxs("div", {
                    children: [n.jsx("h2", {
                        className: "text-[14px] font-medium text-[var(--ink)]",
                        children: "自动上号规则"
                    }), n.jsxs("p", {
                        className: "mt-0.5 text-[11px] text-[var(--ink-3)]",
                        children: [O.length, " 条 · 触发条件、执行动作和上号后账号配置分开管理"]
                    })]
                }), n.jsxs(F, {
                    variant: "default",
                    onClick: Zt,
                    children: [n.jsx(a_, {
                        size: 14
                    }), "新建自动上号规则"]
                })]
            }), n.jsx("div", {
                className: "overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)]",
                children: V ? n.jsx("div", {
                    className: "grid h-40 place-items-center text-[var(--ink-3)]",
                    children: n.jsx(Pl, {
                        size: 18,
                        className: "animate-spin"
                    })
                }) : O.length === 0 ? n.jsx("div", {
                    className: "grid h-40 place-items-center text-[12px] text-[var(--ink-3)]",
                    children: "暂无自动上号规则"
                }) : n.jsxs(n.Fragment, {
                    children: [n.jsxs("div", {
                        className: "hidden grid-cols-[minmax(150px,0.9fr)_minmax(180px,1.2fr)_minmax(150px,0.9fr)_minmax(170px,1fr)_90px_24px] gap-3 bg-[var(--mute-bg)] px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-[var(--ink-3)] xl:grid",
                        children: [n.jsx("span", {
                            children: "规则"
                        }), n.jsx("span", {
                            children: "触发条件"
                        }), n.jsx("span", {
                            children: "执行动作"
                        }), n.jsx("span", {
                            children: "上号后账号配置"
                        }), n.jsx("span", {
                            children: "状态"
                        }), n.jsx("span", {})]
                    }), O.map(se => n.jsxs("button", {
                        type: "button",
                        onClick: () => En(se),
                        className: "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-[var(--rule)] px-3 py-3 text-left hover:bg-[var(--mute-bg)] xl:grid-cols-[minmax(150px,0.9fr)_minmax(180px,1.2fr)_minmax(150px,0.9fr)_minmax(170px,1fr)_90px_24px]",
                        children: [n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsxs("div", {
                                className: "flex items-center gap-2",
                                children: [n.jsx(lte, {
                                    size: 14,
                                    className: "shrink-0 text-[var(--ink-3)]"
                                }), n.jsx("span", {
                                    className: "truncate text-[12px] font-medium text-[var(--ink)]",
                                    children: se.name
                                })]
                            }), n.jsxs("div", {
                                className: "mt-1 flex min-w-0 items-center gap-2 xl:hidden",
                                children: [n.jsx(he, {
                                    tone: se.enabled && !$ ? "warn" : se.enabled ? "ok" : "mute",
                                    children: Uv(se, $)
                                }), n.jsxs("span", {
                                    className: "truncate text-[10px] text-[var(--ink-3)]",
                                    children: [sp(se), " · ", ip(se), " · ", ap(se)]
                                })]
                            })]
                        }), n.jsx("div", {
                            className: "hidden truncate text-[11px] text-[var(--ink-2)] xl:block",
                            title: sp(se),
                            children: sp(se)
                        }), n.jsx("div", {
                            className: "hidden truncate font-mono text-[10px] text-[var(--ink-3)] xl:block",
                            title: ip(se),
                            children: ip(se)
                        }), n.jsx("div", {
                            className: "hidden truncate text-[10px] text-[var(--ink-3)] xl:block",
                            title: ap(se),
                            children: ap(se)
                        }), n.jsx("div", {
                            className: "hidden xl:block",
                            children: n.jsx(he, {
                                tone: se.enabled && !$ ? "warn" : se.enabled ? "ok" : "mute",
                                children: Uv(se, $)
                            })
                        }), n.jsx(i_, {
                            size: 15,
                            className: "text-[var(--ink-3)]"
                        })]
                    }, se.id))]
                })
            })]
        }) : n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("div", {
                className: "flex items-center justify-between gap-3",
                children: n.jsxs("div", {
                    children: [n.jsxs("h2", {
                        className: "flex items-center gap-2 text-[14px] font-medium text-[var(--ink)]",
                        children: [n.jsx(ste, {
                            size: 15,
                            className: "text-[var(--ink-3)]"
                        }), "上号日志"]
                    }), n.jsxs("p", {
                        className: "mt-0.5 text-[11px] text-[var(--ink-3)]",
                        children: [M.length + S.length, " 条 · 记录预绑定与规则执行结果"]
                    })]
                })
            }), n.jsx(jte, {
                items: M,
                loading: V
            }), n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-3",
                children: [n.jsx("h3", {
                    className: "text-[12px] font-medium text-[var(--ink)]",
                    children: "执行日志"
                }), n.jsx("p", {
                    className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                    children: "规则执行进度、成功失败数量和最终原因"
                })]
            }), n.jsx("div", {
                className: "hidden overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] md:block",
                children: n.jsxs("table", {
                    className: "w-full table-fixed text-[12px]",
                    children: [n.jsx("thead", {
                        className: "bg-[var(--mute-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: n.jsxs("tr", {
                            children: [n.jsx("th", {
                                className: "w-[14%] px-3 py-2 text-left",
                                children: "开始时间"
                            }), n.jsx("th", {
                                className: "w-[18%] px-3 py-2 text-left",
                                children: "规则"
                            }), n.jsx("th", {
                                className: "w-[11%] px-3 py-2 text-left",
                                children: "状态"
                            }), n.jsx("th", {
                                className: "w-[12%] px-3 py-2 text-right",
                                children: "进度"
                            }), n.jsx("th", {
                                className: "w-[14%] px-3 py-2 text-right",
                                children: "成功 / 失败"
                            }), n.jsx("th", {
                                className: "w-[14%] px-3 py-2 text-left",
                                children: "结束时间"
                            }), n.jsx("th", {
                                className: "px-3 py-2 text-left",
                                children: "失败原因"
                            })]
                        })
                    }), n.jsx("tbody", {
                        children: V ? n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 7,
                                className: "h-40 text-center text-[var(--ink-3)]",
                                children: n.jsx(Pl, {
                                    size: 18,
                                    className: "mx-auto animate-spin"
                                })
                            })
                        }) : S.length === 0 ? n.jsx("tr", {
                            children: n.jsx("td", {
                                colSpan: 7,
                                className: "h-40 text-center text-[12px] text-[var(--ink-3)]",
                                children: "暂无上号执行日志"
                            })
                        }) : S.map(se => n.jsxs("tr", {
                            className: "border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60",
                            children: [n.jsx("td", {
                                className: "px-3 py-3 font-mono text-[10px] text-[var(--ink-3)]",
                                children: Ml(se.started_at)
                            }), n.jsx("td", {
                                className: "truncate px-3 py-3 text-[11px] text-[var(--ink)]",
                                title: se.task_name ?? "",
                                children: se.task_name ?? "已删除规则"
                            }), n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(he, {
                                    tone: TT(se.status),
                                    children: AT(se.status)
                                })
                            }), n.jsxs("td", {
                                className: "px-3 py-3 text-right font-mono text-[11px]",
                                children: [se.progress_done, " / ", se.progress_total || se.requested_count]
                            }), n.jsxs("td", {
                                className: "px-3 py-3 text-right font-mono text-[11px]",
                                children: [n.jsx("span", {
                                    className: "text-[var(--ok)]",
                                    children: se.succeeded_count
                                }), " / ", n.jsx("span", {
                                    className: "text-[var(--err)]",
                                    children: se.failed_count
                                })]
                            }), n.jsx("td", {
                                className: "px-3 py-3 font-mono text-[10px] text-[var(--ink-3)]",
                                children: Ml(se.finished_at)
                            }), n.jsx("td", {
                                className: "truncate px-3 py-3 text-[11px] text-[var(--err)]",
                                title: se.last_error ?? "",
                                children: se.last_error ?? "-"
                            })]
                        }, se.id))
                    })]
                })
            }), n.jsx("div", {
                className: "space-y-2 md:hidden",
                children: V ? n.jsx("div", {
                    className: "grid h-32 place-items-center text-[var(--ink-3)]",
                    children: n.jsx(Pl, {
                        size: 18,
                        className: "animate-spin"
                    })
                }) : S.length === 0 ? n.jsx("div", {
                    className: "grid h-32 place-items-center border-y border-[var(--rule)] text-[12px] text-[var(--ink-3)]",
                    children: "暂无上号执行日志"
                }) : S.map(se => n.jsxs("article", {
                    className: "rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] p-3",
                    children: [n.jsxs("div", {
                        className: "flex min-w-0 items-start justify-between gap-2",
                        children: [n.jsxs("div", {
                            className: "min-w-0",
                            children: [n.jsx("div", {
                                className: "truncate text-[12px] font-medium text-[var(--ink)]",
                                children: se.task_name ?? "已删除规则"
                            }), n.jsxs("div", {
                                className: "mt-1 font-mono text-[10px] text-[var(--ink-3)]",
                                children: [Ml(se.started_at), " · ", se.progress_done, "/", se.progress_total || se.requested_count]
                            })]
                        }), n.jsx(he, {
                            tone: TT(se.status),
                            children: AT(se.status)
                        })]
                    }), n.jsxs("div", {
                        className: "mt-2 flex items-center justify-between border-t border-[var(--rule)] pt-2 font-mono text-[10px] text-[var(--ink-3)]",
                        children: [n.jsxs("span", {
                            children: ["成功 ", n.jsx("b", {
                                className: "text-[var(--ok)]",
                                children: se.succeeded_count
                            })]
                        }), n.jsxs("span", {
                            children: ["失败 ", n.jsx("b", {
                                className: "text-[var(--err)]",
                                children: se.failed_count
                            })]
                        }), n.jsxs("span", {
                            children: ["结束 ", Ml(se.finished_at)]
                        })]
                    }), se.last_error && n.jsx("p", {
                        className: "mt-2 line-clamp-3 text-[11px] text-[var(--err)]",
                        children: se.last_error
                    })]
                }, se.id))
            })]
        }), n.jsx(bd, {
            open: Me,
            title: kt.length > 0 ? "编辑 Session Key 列表" : "导入 Session Key",
            width: 680,
            onClose: () => Re(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => Re(!1),
                    children: "稍后继续"
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: () => void Tt(),
                    disabled: X || it.length === 0,
                    children: [X ? n.jsx(Pl, {
                        size: 14,
                        className: "animate-spin"
                    }) : n.jsx(Zee, {
                        size: 14
                    }), "加入队列 · ", it.length]
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("div", {
                    children: [n.jsx("label", {
                        htmlFor: "onboarding-import-task",
                        className: "mb-1.5 block text-[11px] font-medium text-[var(--ink-2)]",
                        children: "关联自动上号规则"
                    }), n.jsxs(nt, {
                        id: "onboarding-import-task",
                        value: Te,
                        onChange: se => De(se.target.value),
                        children: [n.jsx("option", {
                            value: "",
                            children: "不关联规则（手动配置队列项）"
                        }), O.map(se => n.jsxs("option", {
                            value: se.id,
                            children: [se.name, " · ", Uv(se, $)]
                        }, se.id))]
                    }), xt ? n.jsxs("div", {
                        className: "mt-2 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 shadow-[var(--shadow-elev)]",
                        children: [n.jsxs("div", {
                            className: "flex flex-wrap items-center justify-between gap-2",
                            children: [n.jsx("span", {
                                className: "text-[12px] font-medium text-[var(--ink)]",
                                children: xt.name
                            }), n.jsx(he, {
                                tone: xt.enabled && !$ ? "warn" : xt.enabled ? "ok" : "mute",
                                children: Uv(xt, $)
                            })]
                        }), n.jsxs("div", {
                            className: "mt-2 grid gap-1 font-mono text-[10px] text-[var(--ink-3)] sm:grid-cols-3",
                            children: [n.jsx("span", {
                                className: "truncate",
                                title: sp(xt),
                                children: sp(xt)
                            }), n.jsx("span", {
                                className: "truncate",
                                title: ip(xt),
                                children: ip(xt)
                            }), n.jsx("span", {
                                className: "truncate",
                                title: ap(xt),
                                children: ap(xt)
                            })]
                        }), n.jsx("p", {
                            className: "mt-2 border-t border-[var(--rule)] pt-2 text-[10px] text-[var(--ink-3)]",
                            children: "入队时复制该规则的执行和账号配置；后续修改规则不会覆盖已入队 SK。"
                        })]
                    }) : n.jsx("p", {
                        className: "mt-1.5 text-[10px] text-[var(--ink-3)]",
                        children: "未关联时，SK 仅进入待处理队列，可再逐条配置。"
                    })]
                }), n.jsxs("div", {
                    className: "grid grid-cols-3 divide-x border-y border-[var(--rule)]",
                    children: [n.jsx(Ql, {
                        label: "换行条目",
                        value: kt.length
                    }), n.jsx(Ql, {
                        label: "有效唯一",
                        value: it.length,
                        tone: "ok"
                    }), n.jsx(Ql, {
                        label: "重复忽略",
                        value: Cn,
                        tone: Cn > 0 ? "warn" : void 0
                    })]
                }), n.jsxs("div", {
                    children: [n.jsxs("div", {
                        className: "mb-1.5 flex items-center justify-between gap-3",
                        children: [n.jsx("label", {
                            htmlFor: "session-key-batch",
                            className: "text-[11px] font-medium text-[var(--ink-2)]",
                            children: "批量粘贴"
                        }), n.jsx("span", {
                            className: "font-mono text-[10px] text-[var(--ink-3)]",
                            children: "严格按换行拆分 · 每行一个 SK"
                        })]
                    }), n.jsx("textarea", {
                        id: "session-key-batch",
                        value: We,
                        onChange: se => _e(se.target.value),
                        "aria-label": "Claude Session Key",
                        placeholder: `sk-ant-...
sk-ant-...`,
                        spellCheck: !1,
                        className: "min-h-[140px] w-full resize-y rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] p-3 font-mono text-[12px] leading-6 text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    })]
                }), n.jsxs("div", {
                    className: "border-t border-[var(--rule)] pt-3",
                    children: [n.jsxs("div", {
                        className: "mb-2 flex items-center justify-between gap-3",
                        children: [n.jsxs("div", {
                            children: [n.jsx("h3", {
                                className: "text-[12px] font-medium text-[var(--ink)]",
                                children: "待入队列表"
                            }), n.jsx("p", {
                                className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                                children: "可逐条修改或删除，修改会同步回上方文本。"
                            })]
                        }), kt.length > 0 && n.jsx(F, {
                            variant: "ghost",
                            onClick: () => _e(""),
                            disabled: X,
                            children: "清空"
                        })]
                    }), kt.length === 0 ? n.jsx("div", {
                        className: "grid min-h-24 place-items-center border-y border-[var(--rule)] text-[11px] text-[var(--ink-3)]",
                        children: "粘贴后将按换行生成可编辑列表"
                    }) : n.jsx("div", {
                        className: "max-h-[320px] overflow-y-auto rounded-[4px] border border-[var(--rule)] bg-[var(--surface)]",
                        children: kt.map(se => n.jsxs("div", {
                            className: `grid grid-cols-[36px_minmax(0,1fr)_auto_auto] items-center gap-2 border-t px-2 py-2 first:border-t-0 ${se.duplicate?"border-[var(--warn)]/30 bg-[var(--warn-weak)]":"border-[var(--rule)]"}`,
                            children: [n.jsx("span", {
                                className: "text-right font-mono text-[10px] text-[var(--ink-3)]",
                                children: se.lineNumber
                            }), n.jsx("input", {
                                value: se.value,
                                onChange: st => _e(yt => QZ(yt, se.sourceIndex, st.target.value)),
                                "aria-label": `第 ${se.lineNumber} 行 Session Key`,
                                spellCheck: !1,
                                className: "h-8 min-w-0 rounded-[4px] border border-[var(--rule)] bg-[var(--bg)] px-2.5 font-mono text-[11px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                            }), n.jsx("div", {
                                className: "min-w-[42px]",
                                children: se.duplicate && n.jsx(he, {
                                    tone: "warn",
                                    children: "重复"
                                })
                            }), n.jsx("div", {
                                children: n.jsx(Vo, {
                                    label: `删除第 ${se.lineNumber} 行`,
                                    onClick: () => _e(st => ZZ(st, se.sourceIndex)),
                                    disabled: X,
                                    danger: !0,
                                    children: n.jsx(pd, {
                                        size: 14
                                    })
                                })
                            })]
                        }, se.sourceIndex))
                    })]
                })]
            })
        }), n.jsx(bd, {
            open: !!Z,
            title: Z ? `配置 ${Z.session_key_hint}` : "队列配置",
            width: 760,
            onClose: () => le(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => le(null),
                    children: "取消"
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: () => void gr(),
                    disabled: X,
                    children: [X && n.jsx(Pl, {
                        size: 14,
                        className: "animate-spin"
                    }), "保存配置"]
                })]
            }),
            children: Z && n.jsx(Bte, {
                value: Ue,
                templates: R,
                groups: z,
                proxies: P,
                onChange: Ze,
                onPolicyChange: mn,
                onGroupToggle: Cr
            }, Z.id)
        }), n.jsxs(bd, {
            open: $e,
            title: Ct.id ? "编辑自动上号规则" : "新建自动上号规则",
            width: 860,
            onClose: () => void Ar(),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    className: "min-h-11 sm:min-h-0",
                    onClick: () => void Ar(),
                    children: "取消"
                }), n.jsxs(F, {
                    variant: "primary",
                    className: "min-h-11 sm:min-h-0",
                    onClick: () => void vr(),
                    disabled: X || !Cte(Ct),
                    children: [X && n.jsx(Pl, {
                        size: 14,
                        className: "animate-spin"
                    }), Ct.id ? "保存更改" : Ct.enabled ? "创建启用配置" : "创建停用规则"]
                })]
            }),
            children: [!$ && n.jsxs("div", {
                className: "mb-4 flex items-start gap-2 border-y border-[var(--warn)]/40 py-2 text-[11px] text-[var(--warn)]",
                children: [n.jsx(kT, {
                    size: 14,
                    className: "mt-px shrink-0"
                }), n.jsx("span", {
                    children: "执行器关闭；规则只会保存配置，不会自动触发。"
                })]
            }), n.jsx(_te, {
                draft: Ct,
                tasks: [],
                templates: R,
                groups: z,
                proxies: P,
                workerEnabled: $,
                onChange: ve,
                onPolicyChange: Xt,
                onGroupToggle: Qt,
                onDeleteTask: () => void kr(Ct.id),
                busy: X
            }, Ct.id ?? "new")]
        }), n.jsx(ir, {
            open: !!q,
            title: (q == null ? void 0 : q.length) === 1 ? "立即重试" : `批量重试 · ${(q==null?void 0:q.length)??0}`,
            onClose: () => !X && pe(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => pe(null),
                    disabled: X,
                    children: "取消"
                }), n.jsxs(F, {
                    variant: "primary",
                    onClick: () => void Xn(),
                    disabled: X,
                    children: [X ? n.jsx(Pl, {
                        size: 14,
                        className: "animate-spin"
                    }) : n.jsx(tp, {
                        size: 14
                    }), "确认重试"]
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("p", {
                    className: "text-[12px] leading-5 text-[var(--ink-2)]",
                    children: ["将 ", (q == null ? void 0 : q.length) ?? 0, " 条失败记录重新放回待处理队列。"]
                }), n.jsxs("div", {
                    className: "rounded-[4px] border border-[var(--rule)] bg-[var(--mute-bg)] p-3",
                    children: [n.jsx(bt, {
                        label: "是否换绑代理 IP",
                        checked: ke,
                        onChange: se => wt(se.target.checked)
                    }), n.jsx("p", {
                        className: "mt-2 text-[10px] leading-4 text-[var(--ink-3)]",
                        children: "勾选后会排除该条原绑定 IP，并从健康代理池重新选择；直连或指定代理也会切换为自动代理。"
                    })]
                })]
            })
        })]
    })
}
const sx = ["CWD", "PLATFORM", "SHELL", "OS_VERSION", "MODEL_MARKETING", "MODEL_ID", "CUTOFF", "MEMORY_DIR", "DATE", "IS_GIT_REPO"],
    kte = {
        CWD: "按账号派生的 workspace 路径（home_prefix + hash）",
        PLATFORM: "identity_profile.prompt_env.platform（darwin/win32/linux）",
        SHELL: "identity_profile.prompt_env.shell（zsh/bash/...）",
        OS_VERSION: "identity_profile.prompt_env.os_version（Darwin 24.3.0 等）",
        MODEL_MARKETING: "由 body.model 映射（Opus 4.7 / Sonnet 4.6 / ...）",
        MODEL_ID: "body.model 逐字回填",
        CUTOFF: "由 body.model 映射知识截止月份",
        MEMORY_DIR: "按账号派生的文件型记忆目录（home + cwd slug，与 {{CWD}} 同 hash）",
        DATE: "当前 UTC 日期 YYYY-MM-DD（每日变化，对所有账号相同）",
        IS_GIT_REPO: "恒为 true"
    };

