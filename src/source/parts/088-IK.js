function IK() {
    const e = Or(q => q.user),
        t = (e == null ? void 0 : e.role) === "admin",
        r = si(e),
        s = wk(e),
        i = Eu(e),
        [a, o] = p.useState("24h"),
        [u, d] = p.useState("tokens"),
        [h, m] = p.useState(""),
        [x, g] = p.useState(""),
        [B, _] = p.useState(""),
        [b, y] = p.useState([]),
        j = p.useMemo(() => Jp(), []),
        [k, D] = p.useState(j.start),
        [O, N] = p.useState(j.end),
        [S, E] = p.useState(j.start),
        [M, A] = p.useState(j.end),
        [z, G] = p.useState(!0),
        [R, K] = p.useState([]),
        [P, I] = p.useState([]),
        [$, Y] = p.useState(!0),
        [V, W] = p.useState(""),
        [X, L] = p.useState(""),
        [H, re] = p.useState([]),
        [ue, ye] = p.useState(null),
        [Me, Re] = p.useState(!1),
        [We, _e] = p.useState(new Set);
    p.useEffect(() => {
        Q("/clients?include_deleted=1").then(q => {
            const pe = Array.isArray(q) ? q : Array.isArray(q == null ? void 0 : q.items) ? q.items : [];
            I(pe.map(ke => ({
                id: ke.id,
                name: ke.deleted_at ? `${ke.name} (已删除)` : ke.name
            })))
        }).catch(() => I([]))
    }, []), p.useEffect(() => {
        s && Q("/admin/vendors").then(q => y(q.items ?? [])).catch(() => y([]))
    }, [s]), p.useEffect(() => {
        r && I(q => {
            const pe = new Map(q.map(ke => [ke.id, ke]));
            for (const ke of R) pe.has(ke.client_id) || pe.set(ke.client_id, {
                id: ke.client_id,
                name: ke.client_name
            });
            return [...pe.values()]
        })
    }, [r, R]);
    const Te = p.useMemo(() => Dk(a), [a]),
        De = z ? S : "",
        Z = z ? M : "";
    p.useEffect(() => {
        Y(!0), W("");
        let q = !0;
        const pe = EK(Te, h, x, De, Z, B);
        return Q(`/me/usage?${pe}`).then(ke => {
            q && K(ke.buckets ?? [])
        }).catch(ke => {
            q && (K([]), W(ke instanceof Error ? ke.message : "用量查询失败"))
        }).finally(() => {
            q && Y(!1)
        }), () => {
            q = !1
        }
    }, [Te, h, x, B, De, Z]);
    const le = p.useCallback(async q => {
        Re(!0), L("");
        const pe = DK({
            range: Te,
            clientId: h,
            model: x,
            timeSearch: De,
            timeSearchEnd: Z,
            ownerUserId: B,
            cursor: q
        });
        try {
            const ke = await Q(`/me/logs?${pe}`);
            re(wt => q ? [...wt, ...ke.items ?? []] : ke.items ?? []), ye(ke.cursor ?? null)
        } catch (ke) {
            L(ke instanceof Error ? ke.message : "明细查询失败"), q || re([]), ye(null)
        } finally {
            Re(!1)
        }
    }, [Te, h, x, B, De, Z]);
    p.useEffect(() => {
        _e(new Set), le(null)
    }, [le]);
    const Ue = x !== "" && u === "tokens",
        Ze = p.useMemo(() => {
            const q = new Set;
            for (const xt of R) q.add(xt.t);
            const pe = [...q].sort();
            if (Ue) {
                const xt = {
                    input: new Map,
                    output: new Map,
                    cache_read: new Map,
                    cache_write: new Map
                };
                for (const ht of R) xt.input.set(ht.t, (xt.input.get(ht.t) ?? 0) + (ht.input_tokens ?? 0)), xt.output.set(ht.t, (xt.output.get(ht.t) ?? 0) + (ht.output_tokens ?? 0)), xt.cache_read.set(ht.t, (xt.cache_read.get(ht.t) ?? 0) + (ht.cache_read ?? 0)), xt.cache_write.set(ht.t, (xt.cache_write.get(ht.t) ?? 0) + (ht.cache_write ?? 0));
                const Hr = [{
                    label: "Input",
                    color: Qh[0],
                    points: pe.map(ht => xt.input.get(ht) ?? 0)
                }, {
                    label: "Output",
                    color: Qh[1],
                    points: pe.map(ht => xt.output.get(ht) ?? 0)
                }, {
                    label: "缓存读",
                    color: Qh[2],
                    points: pe.map(ht => xt.cache_read.get(ht) ?? 0)
                }, {
                    label: "缓存写",
                    color: Qh[3],
                    points: pe.map(ht => xt.cache_write.get(ht) ?? 0)
                }];
                return {
                    xAxis: pe,
                    series: Hr
                }
            }
            const ke = new Set;
            for (const xt of R) ke.add(xt.model);
            const wt = [...ke].sort(),
                kt = (xt, Hr) => `${xt}\0${Hr}`,
                it = new Map;
            for (const xt of R) {
                const Hr = it.get(kt(xt.t, xt.model)) ?? 0;
                it.set(kt(xt.t, xt.model), Hr + (u === "count" ? xt.count : xt.tokens))
            }
            const Cn = wt.map((xt, Hr) => ({
                label: xt,
                color: BA(Hr),
                points: pe.map(ht => it.get(kt(ht, xt)) ?? 0)
            }));
            return {
                xAxis: pe,
                series: Cn
            }
        }, [R, u, Ue]),
        $e = p.useMemo(() => {
            const q = new Map;
            for (const ke of R) {
                const wt = u === "count" ? ke.count : ke.tokens;
                q.set(ke.model, (q.get(ke.model) ?? 0) + wt)
            }
            return [...q.entries()].sort((ke, wt) => wt[1] - ke[1]).map(([ke, wt], kt) => ({
                label: ke,
                value: wt,
                color: BA(kt)
            }))
        }, [R, u]),
        Qe = $e.reduce((q, pe) => q + pe.value, 0),
        Ct = p.useMemo(() => R.reduce((q, pe) => q + Kr(pe.cost), 0), [R]);

    function ve(q) {
        const pe = y4(q);
        o(q), D(pe.start), N(pe.end), E(pe.start), A(pe.end), G(!0)
    }

    function dt(q) {
        _e(pe => {
            const ke = new Set(pe);
            return ke.has(q) ? ke.delete(q) : ke.add(q), ke
        })
    }

    function Ut() {
        E(k.trim()), A(O.trim()), G(!0)
    }

    function ct() {
        const q = Jp();
        D(q.start), N(q.end), E(q.start), A(q.end), G(!0)
    }

    function mt() {
        const pe = [...["time", "client", "client_ip", "model", "billed_model", "status", "input", "output", "cache_write", "cache_read", "total", "cost_usd", "first_token_ms", "total_ms"], ...t ? ["account_route", "account_switch_count", "outbound_session_id", "session_slot"] : []].join(","),
            ke = H.map(it => [it.created_at, it.client_name, it.client_ip ?? "", it.request_model ?? "", it.billed_model ?? "", it.block_reason ?? it.response_status ?? "", Kr(it.input_tokens), Kr(it.output_tokens), Kr(it.cache_write), Kr(it.cache_read), Kr(it.total_tokens), Kr(it.cost).toFixed(6), it.first_token_ms ?? "", it.latency_ms ?? "", ...t ? [it.account_route_summary ?? "", it.account_switch_count ?? 0, it.outbound_session_id ?? "", it.session_slot ? JSON.stringify(it.session_slot) : ""] : []].map(LK).join(",")),
            wt = new Blob([
                [pe, ...ke].join(`
`)
            ], {
                type: "text/csv"
            }),
            kt = document.createElement("a");
        kt.href = URL.createObjectURL(wt), kt.download = `usage-logs-${Date.now()}.csv`, kt.click(), URL.revokeObjectURL(kt.href)
    }
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            className: "flex items-start justify-between gap-4 flex-wrap",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "用量"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "折线趋势 + 分模型占比"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-3 flex-wrap",
                children: [n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "窗口"
                    }), n.jsx(_r, {
                        value: a,
                        options: SK,
                        onChange: ve
                    })]
                }), n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "指标"
                    }), n.jsx(_r, {
                        value: u,
                        options: kK,
                        onChange: d
                    })]
                })]
            })]
        }), (V || X) && n.jsx("div", {
            role: "alert",
            className: "rounded border border-[var(--err)] p-3 text-sm text-[var(--err)]",
            children: V || X
        }), n.jsxs(Ga, {
            children: [s && n.jsx(te, {
                label: "供应商",
                className: "min-w-[280px]",
                children: n.jsx($B, {
                    "aria-label": "搜索供应商",
                    value: B,
                    onChange: _,
                    emptyLabel: i ? "我和直属子账号" : "全部供应商",
                    searchPlaceholder: "搜索供应商",
                    options: [...i && (e != null && e.id) ? [{
                        value: e.id,
                        label: "仅我的账号",
                        identity: "供应商管理员",
                        parent: "无上级"
                    }] : [], ...b.map(q => py(q))]
                })
            }), n.jsx(te, {
                label: "客户端",
                children: n.jsxs(nt, {
                    value: h,
                    onChange: q => m(q.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), P.map(q => n.jsx("option", {
                        value: q.id,
                        children: q.name
                    }, q.id))]
                })
            }), n.jsx(te, {
                label: "模型",
                children: n.jsxs(nt, {
                    value: x,
                    onChange: q => g(q.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "claude-opus-4-7",
                        children: "Opus 4.7"
                    }), n.jsx("option", {
                        value: "claude-sonnet-4-6",
                        children: "Sonnet 4.6"
                    }), n.jsx("option", {
                        value: "claude-haiku-4-5-20251001",
                        children: "Haiku 4.5"
                    })]
                })
            }), n.jsx("div", {
                className: "ml-auto",
                children: n.jsx(F, {
                    variant: "ghost",
                    onClick: mt,
                    children: "导出 CSV"
                })
            })]
        }), n.jsxs("section", {
            className: "grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5",
            children: [n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-4 flex flex-col",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between mb-3",
                    children: [n.jsx("h2", {
                        className: "text-[13px] font-medium text-[var(--ink)]",
                        children: Ue ? `Token 分类 — ${x}` : `${u==="count"?"请求数":"Token"} — 按${Te.granularity==="hour"?"小时":"天"}`
                    }), n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-3)] font-mono tabular-nums",
                        children: $ ? "加载中…" : `${R.length} 条`
                    })]
                }), Ze.series.length === 0 ? n.jsx("div", {
                    className: "flex-1 min-h-[220px] flex items-center justify-center text-[12px] text-[var(--ink-3)]",
                    children: "暂无数据"
                }) : n.jsx("div", {
                    className: "flex-1 min-h-0",
                    children: n.jsx(xf, {
                        series: Ze.series,
                        xLabels: Ze.xAxis,
                        height: 240,
                        formatX: q => OK(q, Te.granularity)
                    })
                })]
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-4",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between mb-3",
                    children: [n.jsx("h2", {
                        className: "text-[13px] font-medium text-[var(--ink)]",
                        children: "模型占比"
                    }), n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-3)] font-mono",
                        children: u === "count" ? "按请求数" : "按 Token"
                    })]
                }), n.jsx(f4, {
                    slices: $e,
                    size: 180,
                    layout: "vertical",
                    centerLabel: "合计",
                    centerValue: yA(Qe),
                    formatValue: yA
                })]
            })]
        }), n.jsxs("section", {
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-end justify-between gap-3 mb-2",
                children: [n.jsxs("div", {
                    children: [n.jsx("h2", {
                        className: "text-[14px] font-medium",
                        children: "明细"
                    }), n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-3)] font-mono tabular-nums",
                        children: Me && H.length === 0 ? "加载中..." : `${H.length} 条`
                    })]
                }), n.jsxs("div", {
                    className: "flex flex-wrap items-end justify-end gap-2",
                    children: [n.jsxs("div", {
                        className: "min-w-[116px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5",
                        children: [n.jsx("div", {
                            className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)]",
                            children: "区间消费"
                        }), n.jsx("div", {
                            className: "mt-0.5 text-[13px] font-mono font-medium tabular-nums",
                            children: $ ? "..." : V ? "—" : nl(Ct)
                        })]
                    }), n.jsx(te, {
                        label: "开始时间",
                        children: n.jsx(ge, {
                            type: "datetime-local",
                            step: 1,
                            value: k,
                            onChange: q => D(q.target.value),
                            onKeyDown: q => {
                                q.key === "Enter" && Ut()
                            },
                            className: "w-[190px]"
                        })
                    }), n.jsx(te, {
                        label: "结束时间",
                        children: n.jsx(ge, {
                            type: "datetime-local",
                            step: 1,
                            value: O,
                            onChange: q => N(q.target.value),
                            onKeyDown: q => {
                                q.key === "Enter" && Ut()
                            },
                            className: "w-[190px]"
                        })
                    }), n.jsx(F, {
                        variant: "primary",
                        size: "sm",
                        className: "h-[31px]",
                        onClick: Ut,
                        children: "搜索"
                    }), n.jsx(F, {
                        variant: "ghost",
                        size: "sm",
                        className: "h-[31px]",
                        onClick: ct,
                        children: "重置"
                    })]
                })]
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] rounded overflow-hidden",
                children: [H.length === 0 && !Me ? n.jsx("div", {
                    className: "p-6 text-center text-[var(--ink-3)] text-[12px]",
                    children: X ? "明细未加载成功，请重试查询。" : "该时间段没有数据。"
                }) : n.jsx("div", {
                    className: "w-full overflow-x-auto",
                    children: n.jsxs("table", {
                        className: "w-full border-collapse text-[12px]",
                        children: [n.jsx("thead", {
                            children: n.jsxs("tr", {
                                className: "border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                                children: [n.jsx("th", {
                                    className: "px-3 py-2 w-8"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 whitespace-nowrap",
                                    children: "时间"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 whitespace-nowrap",
                                    children: "客户端"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 whitespace-nowrap",
                                    children: "调用 IP"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 whitespace-nowrap",
                                    children: "模型"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 whitespace-nowrap",
                                    children: "状态"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 text-right whitespace-nowrap",
                                    children: "Input"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 text-right whitespace-nowrap",
                                    children: "Output"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 text-right whitespace-nowrap",
                                    children: "缓存写"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 text-right whitespace-nowrap",
                                    children: "缓存读"
                                }), n.jsx("th", {
                                    className: "px-3 py-2 text-right whitespace-nowrap",
                                    children: "消费"
                                })]
                            })
                        }), n.jsx("tbody", {
                            children: H.map(q => {
                                const pe = q.id || q.trace_id,
                                    ke = We.has(pe),
                                    wt = RK(q),
                                    kt = wt.tone === "ok" ? "var(--ok)" : wt.tone === "warn" ? "var(--warn)" : wt.tone === "err" ? "var(--err)" : "var(--ink-3)",
                                    it = TK(q);
                                return n.jsxs(p.Fragment, {
                                    children: [n.jsxs("tr", {
                                        onClick: () => dt(pe),
                                        className: "border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)]",
                                        children: [n.jsx("td", {
                                            className: "px-3 py-2 text-[var(--ink-3)] font-mono",
                                            children: ke ? "▾" : "▸"
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 font-mono tabular-nums whitespace-nowrap",
                                            children: AK(q.created_at)
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 whitespace-nowrap",
                                            children: q.client_name
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 font-mono whitespace-nowrap text-[var(--ink-2)]",
                                            children: q.client_ip ?? "—"
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 font-mono whitespace-nowrap",
                                            children: q.request_model ?? "—"
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 whitespace-nowrap",
                                            children: n.jsx("span", {
                                                className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono",
                                                style: {
                                                    color: kt,
                                                    background: `color-mix(in srgb, ${kt} 12%, transparent)`
                                                },
                                                children: wt.text
                                            })
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 text-right tabular-nums",
                                            children: Kr(q.input_tokens).toLocaleString()
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 text-right tabular-nums",
                                            children: Kr(q.output_tokens).toLocaleString()
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 text-right tabular-nums",
                                            children: Kr(q.cache_write).toLocaleString()
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 text-right tabular-nums",
                                            children: Kr(q.cache_read).toLocaleString()
                                        }), n.jsx("td", {
                                            className: "px-3 py-2 text-right tabular-nums font-medium",
                                            children: nl(Kr(q.cost))
                                        })]
                                    }), ke && n.jsxs("tr", {
                                        className: "border-b border-[var(--rule)] bg-[var(--mute-bg)]",
                                        children: [n.jsx("td", {}), n.jsxs("td", {
                                            colSpan: 10,
                                            className: "px-3 py-3",
                                            children: [n.jsxs("div", {
                                                className: "grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]",
                                                children: [n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "首 Token 延迟"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 tabular-nums font-medium",
                                                        children: PK(q)
                                                    })]
                                                }), n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "总请求时间"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 tabular-nums font-medium",
                                                        children: w4(q.latency_ms)
                                                    })]
                                                }), n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "流式"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 font-medium",
                                                        children: q.streaming ? "是" : "否"
                                                    })]
                                                }), n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "重试"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 tabular-nums font-medium",
                                                        children: q.retry_count ?? 0
                                                    })]
                                                })]
                                            }), t && n.jsxs("div", {
                                                className: "mt-3 text-[12px] space-y-2",
                                                children: [n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "账号路由"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 font-mono text-[11px] text-[var(--ink-2)] break-all",
                                                        children: q.account_route_summary ? `${q.account_route_summary} · 切换 ${q.account_switch_count??0} 次` : "无账号跳转"
                                                    })]
                                                }), n.jsxs("div", {
                                                    className: "grid grid-cols-1 md:grid-cols-2 gap-3",
                                                    children: [n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "命中 Session Slot"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-mono text-[11px] text-[var(--ink-2)] break-all",
                                                            children: MK(q.session_slot)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "出站 Session"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-mono text-[11px] text-[var(--ink-2)] break-all",
                                                            children: q.outbound_session_id ?? "—"
                                                        })]
                                                    })]
                                                })]
                                            }), n.jsxs("div", {
                                                className: "mt-4 border-t border-[var(--rule)] pt-3",
                                                children: [n.jsxs("div", {
                                                    className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono mb-2",
                                                    children: ["计费明细", it.hasPricing ? ` · ${q.model_pattern??q.billed_model??q.request_model??""}` : ""]
                                                }), it.hasPricing ? n.jsxs("div", {
                                                    className: "font-mono text-[11px] text-[var(--ink-2)] space-y-1",
                                                    children: [n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "Input"
                                                        }), n.jsxs("span", {
                                                            children: [Kr(q.input_tokens).toLocaleString(), " × $", it.inputMtok.toFixed(2), "/MTok"]
                                                        }), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.inputUsd)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "Output"
                                                        }), n.jsxs("span", {
                                                            children: [Kr(q.output_tokens).toLocaleString(), " × $", it.outputMtok.toFixed(2), "/MTok"]
                                                        }), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.outputUsd)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "缓存写"
                                                        }), n.jsxs("span", {
                                                            children: [Kr(q.cache_write).toLocaleString(), " × $", it.cacheWriteMtok.toFixed(2), "/MTok"]
                                                        }), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.cacheWriteUsd)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "缓存读"
                                                        }), n.jsxs("span", {
                                                            children: [Kr(q.cache_read).toLocaleString(), " × $", it.cacheReadMtok.toFixed(2), "/MTok"]
                                                        }), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.cacheReadUsd)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "基准小计"
                                                        }), n.jsx("span", {}), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.baseUsd)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: "分组倍率"
                                                        }), n.jsxs("span", {
                                                            children: ["×", it.multiplier.toFixed(3).replace(/\.?0+$/, "")]
                                                        }), n.jsx("span", {})]
                                                    }), n.jsxs("div", {
                                                        className: "grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1 text-[var(--ink)] font-medium",
                                                        children: [n.jsx("span", {
                                                            children: "合计"
                                                        }), n.jsx("span", {}), n.jsx("span", {
                                                            className: "tabular-nums text-right",
                                                            children: nl(it.totalUsd)
                                                        })]
                                                    })]
                                                }) : n.jsx("div", {
                                                    className: "text-[11px] text-[var(--ink-3)]",
                                                    children: "该模型暂无定价信息,无法展开公式。"
                                                })]
                                            }), !r && n.jsxs("div", {
                                                className: "mt-3 border-t border-[var(--rule)] pt-3",
                                                children: [n.jsx("div", {
                                                    className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono mb-2",
                                                    children: "消费来源"
                                                }), q.consumed_subscription_id ? n.jsxs("div", {
                                                    className: "grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]",
                                                    children: [n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "来源"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-medium",
                                                            children: q.consumed_plan_type === "pool" ? "订阅" : q.consumed_plan_type === "quota" ? "余额" : q.consumed_plan_type ?? "—"
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "套餐"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-medium",
                                                            children: q.consumed_plan_name ?? "—"
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "本次消费"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: nl(Kr(q.cost))
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "扣款后余额"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: nl(Kr(q.consumed_balance_after))
                                                        }), n.jsxs("div", {
                                                            className: "mt-0.5 text-[10px] text-[var(--ink-3)] font-mono",
                                                            children: ["当前 ", nl(Kr(q.current_balance))]
                                                        })]
                                                    })]
                                                }) : n.jsxs("div", {
                                                    className: "grid grid-cols-2 md:grid-cols-2 gap-3 text-[12px]",
                                                    children: [n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "来源"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-medium",
                                                            children: "按量计费"
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: "本次消费"
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: nl(Kr(q.cost))
                                                        })]
                                                    })]
                                                })]
                                            }), n.jsxs("div", {
                                                className: "mt-3 border-t border-[var(--rule)] pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-[12px]",
                                                children: [n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                        children: "Trace"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 font-mono text-[11px] text-[var(--ink-2)] break-all",
                                                        children: q.trace_id
                                                    })]
                                                }), q.error_message && n.jsxs("div", {
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--err)] uppercase tracking-wider font-mono",
                                                        children: "错误"
                                                    }), n.jsx("div", {
                                                        className: "mt-0.5 text-[11px] text-[var(--ink)] break-all",
                                                        children: q.error_message
                                                    })]
                                                })]
                                            })]
                                        })]
                                    })]
                                }, pe)
                            })
                        })]
                    })
                }), ue && n.jsx("div", {
                    className: "flex justify-center p-3 border-t border-[var(--rule)]",
                    children: n.jsx(F, {
                        variant: "ghost",
                        onClick: () => le(ue),
                        disabled: Me,
                        children: Me ? "加载中…" : "加载更多"
                    })
                })]
            })]
        })]
    })
}
const j4 = "__unlimited__";

function S4(e) {
    return typeof e != "number" || !isFinite(e) ? "$0.0000" : "$" + e.toFixed(4)
}

function bA(e) {
    return typeof e != "number" || !isFinite(e) ? "0" : Math.round(e).toLocaleString("en-US")
}

function FK(e) {
    return e == null ? j4 : S4(e)
}

function $K(e) {
    if (e && typeof e == "object" && "retry_after" in e) {
        const t = e.retry_after;
        if (typeof t == "number" && isFinite(t) && t >= 0) return Math.floor(t)
    }
    return 0
}

function CA(e) {
    return new Date(new Date(e).getTime() + 1e3).toISOString()
}

