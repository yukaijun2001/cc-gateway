function XK() {
    const e = yk(),
        [t, r] = p.useState(""),
        [s, i] = p.useState(!1),
        [a, o] = p.useState(!1),
        [u, d] = p.useState(""),
        [h, m] = p.useState(null),
        [x, g] = p.useState(""),
        [B, _] = p.useState(0),
        b = p.useRef(null),
        y = p.useRef(0),
        [j, k] = p.useState("24h"),
        [D, O] = p.useState("tokens"),
        [N, S] = p.useState(""),
        E = p.useMemo(() => Jp(), []),
        [M, A] = p.useState(E.start),
        [z, G] = p.useState(E.end),
        [R, K] = p.useState(E.start),
        [P, I] = p.useState(E.end),
        [$, Y] = p.useState(!0),
        [V, W] = p.useState([]),
        [X, L] = p.useState(!1),
        [H, re] = p.useState([]),
        [ue, ye] = p.useState(null),
        [Me, Re] = p.useState(!1),
        [We, _e] = p.useState(new Set),
        [Te, De] = p.useState(!1);
    p.useEffect(() => () => {
        b.current && clearInterval(b.current)
    }, []), p.useEffect(() => {
        y.current = B
    }, [B]);
    const Z = Ne => {
            b.current && clearInterval(b.current), _(Ne), y.current = Ne, !(Ne <= 0) && (b.current = setInterval(() => {
                _(rt => rt <= 1 ? (b.current && clearInterval(b.current), b.current = null, 0) : rt - 1)
            }, 1e3))
        },
        le = async Ne => {
            if (Ne.status === 404) d(e("keyUsage.error404"));
            else if (Ne.status === 429) {
                const rt = await Ne.json().catch(() => ({}));
                Z($K(rt)), d(e("keyUsage.error429"))
            } else d(e("keyUsage.errorGeneric"))
        }, Ue = async Ne => {
            if (Ne.preventDefault(), !(a || B > 0)) {
                d(""), m(null), o(!0);
                try {
                    const rt = await fetch("/api/public/key-usage", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            token: t
                        })
                    });
                    if (rt.status === 200) {
                        const jt = await rt.json();
                        m(jt), g(t)
                    } else await le(rt)
                } catch {
                    d(e("keyUsage.errorGeneric"))
                } finally {
                    o(!1)
                }
            }
        }, Ze = p.useMemo(() => Dk(j), [j]), $e = $ ? R : "", Qe = $ ? P : "", Ct = p.useCallback(async () => {
            if (!x || y.current > 0) return;
            L(!0);
            const Ne = HK({
                token: x,
                range: Ze,
                model: N,
                timeSearch: $e,
                timeSearchEnd: Qe
            });
            try {
                const rt = await fetch("/api/public/key-usage/timeline", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(Ne)
                });
                if (rt.status === 200) {
                    const jt = await rt.json();
                    W(jt.buckets ?? [])
                } else W([]), await le(rt)
            } catch {
                W([]), d(e("keyUsage.errorGeneric"))
            } finally {
                L(!1)
            }
        }, [x, Ze, N, $e, Qe]), ve = p.useCallback(async Ne => {
            if (!x || y.current > 0) return;
            Re(!0);
            const rt = UK({
                token: x,
                range: Ze,
                model: N,
                timeSearch: $e,
                timeSearchEnd: Qe,
                cursor: Ne
            });
            try {
                const jt = await fetch("/api/public/key-usage/logs", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(rt)
                });
                if (jt.status === 200) {
                    const Yt = await jt.json();
                    re(Bt => Ne ? [...Bt, ...Yt.items ?? []] : Yt.items ?? []), ye(Yt.cursor ?? null)
                } else Ne || re([]), ye(null), await le(jt)
            } catch {
                Ne || re([]), ye(null), d(e("keyUsage.errorGeneric"))
            } finally {
                Re(!1)
            }
        }, [x, Ze, N, $e, Qe]), dt = p.useCallback(async () => {
            if (!(!x || Te || y.current > 0)) {
                De(!0), d("");
                try {
                    const Ne = await fetch("/api/public/key-usage", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            token: x
                        })
                    });
                    if (Ne.status === 200) {
                        const rt = await Ne.json();
                        m(rt)
                    } else await le(Ne);
                    _e(new Set), await Promise.all([Ct(), ve(null)])
                } catch {
                    d(e("keyUsage.errorGeneric"))
                } finally {
                    De(!1)
                }
            }
        }, [x, Te, Ct, ve]);
    p.useEffect(() => {
        x && Ct()
    }, [x, Ct]), p.useEffect(() => {
        x && (_e(new Set), ve(null))
    }, [x, ve]);
    const Ut = N !== "" && D === "tokens",
        ct = p.useMemo(() => {
            const Ne = new Set;
            for (const Tt of V) Ne.add(Tt.t);
            const rt = [...Ne].sort();
            if (Ut) {
                const Tt = {
                    input: new Map,
                    output: new Map,
                    cache_read: new Map,
                    cache_write: new Map
                };
                for (const Nt of V) Tt.input.set(Nt.t, (Tt.input.get(Nt.t) ?? 0) + (Nt.input_tokens ?? 0)), Tt.output.set(Nt.t, (Tt.output.get(Nt.t) ?? 0) + (Nt.output_tokens ?? 0)), Tt.cache_read.set(Nt.t, (Tt.cache_read.get(Nt.t) ?? 0) + (Nt.cache_read ?? 0)), Tt.cache_write.set(Nt.t, (Tt.cache_write.get(Nt.t) ?? 0) + (Nt.cache_write ?? 0));
                const mr = [{
                    label: "Input",
                    color: Zh[0],
                    points: rt.map(Nt => Tt.input.get(Nt) ?? 0)
                }, {
                    label: "Output",
                    color: Zh[1],
                    points: rt.map(Nt => Tt.output.get(Nt) ?? 0)
                }, {
                    label: e("keyUsage.colCacheRead"),
                    color: Zh[2],
                    points: rt.map(Nt => Tt.cache_read.get(Nt) ?? 0)
                }, {
                    label: e("keyUsage.colCacheWrite"),
                    color: Zh[3],
                    points: rt.map(Nt => Tt.cache_write.get(Nt) ?? 0)
                }];
                return {
                    xAxis: rt,
                    series: mr
                }
            }
            const jt = new Set;
            for (const Tt of V) jt.add(Tt.model);
            const Yt = [...jt].sort(),
                Bt = (Tt, mr) => `${Tt}\0${mr}`,
                at = new Map;
            for (const Tt of V) {
                const mr = at.get(Bt(Tt.t, Tt.model)) ?? 0;
                at.set(Bt(Tt.t, Tt.model), mr + (D === "count" ? Tt.count : Tt.tokens))
            }
            const Yr = Yt.map((Tt, mr) => ({
                label: Tt,
                color: wA(mr),
                points: rt.map(Nt => at.get(Bt(Nt, Tt)) ?? 0)
            }));
            return {
                xAxis: rt,
                series: Yr
            }
        }, [V, D, Ut]),
        mt = p.useMemo(() => {
            const Ne = new Map;
            for (const jt of V) {
                const Yt = D === "count" ? jt.count : jt.tokens;
                Ne.set(jt.model, (Ne.get(jt.model) ?? 0) + Yt)
            }
            return [...Ne.entries()].sort((jt, Yt) => Yt[1] - jt[1]).map(([jt, Yt], Bt) => ({
                label: jt,
                value: Yt,
                color: wA(Bt)
            }))
        }, [V, D]),
        q = mt.reduce((Ne, rt) => Ne + rt.value, 0),
        pe = p.useMemo(() => V.reduce((Ne, rt) => Ne + Wr(rt.cost), 0), [V]);

    function ke(Ne) {
        const rt = y4(Ne);
        k(Ne), A(rt.start), G(rt.end), K(rt.start), I(rt.end), Y(!0)
    }

    function wt(Ne) {
        _e(rt => {
            const jt = new Set(rt);
            return jt.has(Ne) ? jt.delete(Ne) : jt.add(Ne), jt
        })
    }

    function kt() {
        K(M.trim()), I(z.trim()), Y(!0)
    }

    function it() {
        const Ne = Jp();
        A(Ne.start), G(Ne.end), K(Ne.start), I(Ne.end), Y(!0)
    }

    function Cn() {
        g(""), m(null), r(""), d(""), W([]), re([]), ye(null), _e(new Set), S(""), k("24h"), O("tokens");
        const Ne = Jp();
        A(Ne.start), G(Ne.end), K(Ne.start), I(Ne.end), Y(!0)
    }

    function xt() {
        const Ne = "time,model,billed_model,status,input,output,cache_write,cache_read,total,cost_usd,first_token_ms,total_ms",
            rt = H.map(Bt => [Bt.created_at, Bt.request_model ?? "", Bt.billed_model ?? "", Bt.block_reason ?? Bt.response_status ?? "", Wr(Bt.input_tokens), Wr(Bt.output_tokens), Wr(Bt.cache_write), Wr(Bt.cache_read), Wr(Bt.total_tokens), Wr(Bt.cost).toFixed(6), Bt.first_token_ms ?? "", Bt.latency_ms ?? ""].join(",")),
            jt = new Blob([
                [Ne, ...rt].join(`
`)
            ], {
                type: "text/csv"
            }),
            Yt = document.createElement("a");
        Yt.href = URL.createObjectURL(jt), Yt.download = `key-usage-logs-${Date.now()}.csv`, Yt.click(), URL.revokeObjectURL(Yt.href)
    }
    const Hr = [{
            key: "5h",
            label: e("keyUsage.window5h")
        }, {
            key: "7d",
            label: e("keyUsage.window7d")
        }, {
            key: "total",
            label: e("keyUsage.windowTotal")
        }],
        ht = Ne => {
            const rt = FK(Ne.remaining_usd);
            return rt === j4 ? e("keyUsage.unlimited") : rt
        },
        zt = a || B > 0 || t.length === 0,
        Wt = B > 0 ? `${e("keyUsage.query")} (${B})` : e(a ? "common.loading" : "keyUsage.query");
    return !h || !x ? n.jsx("div", {
        className: "min-h-screen flex items-center justify-center bg-background py-10",
        children: n.jsxs("div", {
            className: "w-full max-w-xl px-8 py-10 bg-card rounded-2xl border border-[var(--color-gray-6)] shadow-sm",
            children: [n.jsx("div", {
                className: "w-10 h-10 rounded-xl bg-[var(--primary)] flex items-center justify-center mb-6",
                children: n.jsx("svg", {
                    width: "18",
                    height: "18",
                    viewBox: "0 0 24 24",
                    fill: "none",
                    stroke: "var(--primary-foreground)",
                    strokeWidth: "2.5",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    children: n.jsx("path", {
                        d: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"
                    })
                })
            }), n.jsx("h1", {
                className: "text-[18px] font-semibold text-[var(--color-gray-1)] mb-1",
                children: e("keyUsage.title")
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--color-gray-3)] mb-7",
                children: e("keyUsage.subtitle")
            }), n.jsxs("form", {
                onSubmit: Ue,
                className: "flex flex-col gap-4",
                children: [n.jsxs("div", {
                    className: "relative",
                    children: [n.jsx("input", {
                        type: s ? "text" : "password",
                        autoFocus: !0,
                        value: t,
                        onChange: Ne => r(Ne.target.value.trim()),
                        placeholder: e("keyUsage.tokenPlaceholder"),
                        className: YK + " pr-16",
                        autoComplete: "off",
                        "data-1p-ignore": !0,
                        "data-lpignore": "true",
                        "data-bwignore": !0,
                        "data-form-type": "other"
                    }), n.jsx("button", {
                        type: "button",
                        onClick: () => i(Ne => !Ne),
                        className: "absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors",
                        children: e(s ? "keyUsage.hide" : "keyUsage.show")
                    })]
                }), u && n.jsx("p", {
                    className: "text-[13px] text-[var(--err)] bg-[var(--err-weak)] rounded-lg px-3 py-2",
                    children: u
                }), n.jsx("button", {
                    type: "submit",
                    disabled: zt,
                    className: "w-full py-2.5 rounded-xl text-[14px] font-semibold text-[var(--primary-foreground)] transition-all",
                    style: {
                        background: zt ? "var(--color-gray-4)" : "var(--primary)",
                        cursor: zt ? "not-allowed" : "pointer"
                    },
                    children: Wt
                })]
            })]
        })
    }) : n.jsx("div", {
        className: "bg-background min-h-screen py-8 px-4",
        children: n.jsxs("div", {
            className: "max-w-[1280px] mx-auto space-y-6",
            children: [n.jsxs("header", {
                className: "sticky top-0 z-20 -mx-4 px-4 py-4 bg-background border-b border-[var(--rule)] flex items-start justify-between gap-4 flex-wrap",
                children: [n.jsxs("div", {
                    children: [n.jsx("h1", {
                        className: "text-[26px] font-serif",
                        children: e("keyUsage.title")
                    }), n.jsx("p", {
                        className: "text-[13px] text-[var(--mute)] mt-1",
                        children: e("keyUsage.subtitle")
                    })]
                }), n.jsxs("div", {
                    className: "flex items-center gap-3 flex-wrap",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: e("keyUsage.dashboardWindow")
                        }), n.jsx(_r, {
                            value: j,
                            options: GK,
                            onChange: ke
                        })]
                    }), n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: e("keyUsage.dashboardMetric")
                        }), n.jsx(_r, {
                            value: D,
                            options: zK(e),
                            onChange: O
                        })]
                    }), n.jsxs(F, {
                        variant: "default",
                        onClick: dt,
                        disabled: Te || B > 0,
                        title: e("keyUsage.refresh"),
                        children: [n.jsxs("svg", {
                            width: "14",
                            height: "14",
                            viewBox: "0 0 24 24",
                            fill: "none",
                            stroke: "currentColor",
                            strokeWidth: "2",
                            strokeLinecap: "round",
                            strokeLinejoin: "round",
                            className: Te ? "animate-spin" : "",
                            children: [n.jsx("path", {
                                d: "M21 12a9 9 0 1 1-2.64-6.36"
                            }), n.jsx("polyline", {
                                points: "21 3 21 9 15 9"
                            })]
                        }), e("keyUsage.refresh")]
                    }), n.jsx(F, {
                        variant: "ghost",
                        onClick: Cn,
                        children: e("keyUsage.backToLookup")
                    })]
                })]
            }), u && n.jsx("p", {
                className: "text-[13px] text-[var(--err)] bg-[var(--err-weak)] rounded-lg px-3 py-2",
                children: u
            }), n.jsxs("div", {
                className: "rounded-xl border border-[var(--color-gray-6)] bg-[var(--surface)] px-4 py-3",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between",
                    children: [n.jsx("span", {
                        className: "text-[14px] font-semibold text-[var(--color-gray-1)]",
                        children: h.client.name
                    }), n.jsxs("span", {
                        className: "text-[12px] text-[var(--color-gray-3)]",
                        children: [e("keyUsage.status"), ": ", h.client.status]
                    })]
                }), n.jsxs("div", {
                    className: "text-[12px] text-[var(--color-gray-3)] mt-1",
                    children: [e("keyUsage.createdAt"), ": ", new Date(h.client.created_at).toLocaleString()]
                })]
            }), n.jsx("div", {
                className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
                children: Hr.map(({
                    key: Ne,
                    label: rt
                }) => {
                    const jt = h.windows[Ne];
                    return n.jsxs("div", {
                        className: "rounded-xl border border-[var(--color-gray-6)] bg-[var(--surface)] px-4 py-3",
                        children: [n.jsx("div", {
                            className: "text-[13px] font-semibold text-[var(--color-gray-1)] mb-2",
                            children: rt
                        }), n.jsxs("dl", {
                            className: "flex flex-col gap-1.5 text-[12px]",
                            children: [n.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [n.jsx("dt", {
                                    className: "text-[var(--color-gray-3)]",
                                    children: e("keyUsage.requests")
                                }), n.jsx("dd", {
                                    className: "text-[var(--color-gray-1)] tabular-nums",
                                    children: bA(jt.requests)
                                })]
                            }), n.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [n.jsx("dt", {
                                    className: "text-[var(--color-gray-3)]",
                                    children: e("keyUsage.tokens")
                                }), n.jsx("dd", {
                                    className: "text-[var(--color-gray-1)] tabular-nums",
                                    children: bA(jt.tokens)
                                })]
                            }), n.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [n.jsx("dt", {
                                    className: "text-[var(--color-gray-3)]",
                                    children: e("keyUsage.cost")
                                }), n.jsx("dd", {
                                    className: "text-[var(--color-gray-1)] tabular-nums",
                                    children: S4(jt.cost)
                                })]
                            }), n.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [n.jsx("dt", {
                                    className: "text-[var(--color-gray-3)]",
                                    children: e("keyUsage.remaining")
                                }), n.jsx("dd", {
                                    className: "text-[var(--color-gray-1)] tabular-nums",
                                    children: ht(jt)
                                })]
                            })]
                        })]
                    }, Ne)
                })
            }), n.jsxs(Ga, {
                children: [n.jsx(te, {
                    label: e("keyUsage.filterModel"),
                    children: n.jsxs(nt, {
                        value: N,
                        onChange: Ne => S(Ne.target.value),
                        children: [n.jsx("option", {
                            value: "",
                            children: e("keyUsage.filterModelAll")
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
                        onClick: xt,
                        children: e("keyUsage.exportCsv")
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
                            children: Ut ? e("keyUsage.tokenBreakdownTitle", N) : `${e(D==="count"?"keyUsage.metricRequests":"keyUsage.metricTokens")} — ${Ze.granularity==="hour"?e("keyUsage.byHour"):e("keyUsage.byDay")}`
                        }), n.jsx("span", {
                            className: "text-[11px] text-[var(--ink-3)] font-mono tabular-nums",
                            children: X ? e("keyUsage.loading") : e("keyUsage.entriesCount", V.length)
                        })]
                    }), ct.series.length === 0 ? n.jsx("div", {
                        className: "flex-1 min-h-[220px] flex items-center justify-center text-[12px] text-[var(--ink-3)]",
                        children: e("keyUsage.noData")
                    }) : n.jsx("div", {
                        className: "flex-1 min-h-0",
                        children: n.jsx(xf, {
                            series: ct.series,
                            xLabels: ct.xAxis,
                            height: 240,
                            formatX: Ne => qK(Ne, Ze.granularity)
                        })
                    })]
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-4",
                    children: [n.jsxs("div", {
                        className: "flex items-center justify-between mb-3",
                        children: [n.jsx("h2", {
                            className: "text-[13px] font-medium text-[var(--ink)]",
                            children: e("keyUsage.pieTitle")
                        }), n.jsx("span", {
                            className: "text-[11px] text-[var(--ink-3)] font-mono",
                            children: e(D === "count" ? "keyUsage.pieByCount" : "keyUsage.pieByTokens")
                        })]
                    }), n.jsx(f4, {
                        slices: mt,
                        size: 180,
                        layout: "vertical",
                        centerLabel: e("keyUsage.totalLabel"),
                        centerValue: jA(q),
                        formatValue: jA
                    })]
                })]
            }), n.jsxs("section", {
                children: [n.jsxs("div", {
                    className: "flex flex-wrap items-end justify-between gap-3 mb-2",
                    children: [n.jsxs("div", {
                        children: [n.jsx("h2", {
                            className: "text-[14px] font-medium",
                            children: e("keyUsage.detailsTitle")
                        }), n.jsx("span", {
                            className: "text-[11px] text-[var(--ink-3)] font-mono tabular-nums",
                            children: Me && H.length === 0 ? e("keyUsage.loading") : e("keyUsage.entriesCount", H.length)
                        })]
                    }), n.jsxs("div", {
                        className: "flex flex-wrap items-end justify-end gap-2",
                        children: [n.jsxs("div", {
                            className: "min-w-[116px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5",
                            children: [n.jsx("div", {
                                className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)]",
                                children: e("keyUsage.periodCost")
                            }), n.jsx("div", {
                                className: "mt-0.5 text-[13px] font-mono font-medium tabular-nums",
                                children: X ? "..." : sl(pe)
                            })]
                        }), n.jsx(te, {
                            label: e("keyUsage.startTime"),
                            children: n.jsx(ge, {
                                type: "datetime-local",
                                step: 1,
                                value: M,
                                onChange: Ne => A(Ne.target.value),
                                onKeyDown: Ne => {
                                    Ne.key === "Enter" && kt()
                                },
                                className: "w-[190px]"
                            })
                        }), n.jsx(te, {
                            label: e("keyUsage.endTime"),
                            children: n.jsx(ge, {
                                type: "datetime-local",
                                step: 1,
                                value: z,
                                onChange: Ne => G(Ne.target.value),
                                onKeyDown: Ne => {
                                    Ne.key === "Enter" && kt()
                                },
                                className: "w-[190px]"
                            })
                        }), n.jsx(F, {
                            variant: "primary",
                            size: "sm",
                            className: "h-[31px]",
                            onClick: kt,
                            children: e("keyUsage.search")
                        }), n.jsx(F, {
                            variant: "ghost",
                            size: "sm",
                            className: "h-[31px]",
                            onClick: it,
                            children: e("keyUsage.reset")
                        })]
                    })]
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] bg-[var(--surface)] rounded overflow-hidden",
                    children: [H.length === 0 && !Me ? n.jsx("div", {
                        className: "p-6 text-center text-[var(--ink-3)] text-[12px]",
                        children: e("keyUsage.noDataInRange")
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
                                        children: e("keyUsage.colTime")
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 whitespace-nowrap",
                                        children: e("keyUsage.filterModel")
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 whitespace-nowrap",
                                        children: e("keyUsage.status")
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 text-right whitespace-nowrap",
                                        children: "Input"
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 text-right whitespace-nowrap",
                                        children: "Output"
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 text-right whitespace-nowrap",
                                        children: e("keyUsage.colCacheWrite")
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 text-right whitespace-nowrap",
                                        children: e("keyUsage.colCacheRead")
                                    }), n.jsx("th", {
                                        className: "px-3 py-2 text-right whitespace-nowrap",
                                        children: e("keyUsage.cost")
                                    })]
                                })
                            }), n.jsx("tbody", {
                                children: H.map(Ne => {
                                    const rt = Ne.id || Ne.trace_id,
                                        jt = We.has(rt),
                                        Yt = VK(Ne),
                                        Bt = Yt.tone === "ok" ? "var(--ok)" : Yt.tone === "warn" ? "var(--warn)" : Yt.tone === "err" ? "var(--err)" : "var(--ink-3)",
                                        at = WK(Ne);
                                    return n.jsxs(p.Fragment, {
                                        children: [n.jsxs("tr", {
                                            onClick: () => wt(rt),
                                            className: "border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)]",
                                            children: [n.jsx("td", {
                                                className: "px-3 py-2 text-[var(--ink-3)] font-mono",
                                                children: jt ? "▾" : "▸"
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 font-mono tabular-nums whitespace-nowrap",
                                                children: KK(Ne.created_at)
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 font-mono whitespace-nowrap",
                                                children: Ne.request_model ?? "—"
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 whitespace-nowrap",
                                                children: n.jsx("span", {
                                                    className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono",
                                                    style: {
                                                        color: Bt,
                                                        background: `color-mix(in srgb, ${Bt} 12%, transparent)`
                                                    },
                                                    children: Yt.text
                                                })
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 text-right tabular-nums",
                                                children: Wr(Ne.input_tokens).toLocaleString()
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 text-right tabular-nums",
                                                children: Wr(Ne.output_tokens).toLocaleString()
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 text-right tabular-nums",
                                                children: Wr(Ne.cache_write).toLocaleString()
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 text-right tabular-nums",
                                                children: Wr(Ne.cache_read).toLocaleString()
                                            }), n.jsx("td", {
                                                className: "px-3 py-2 text-right tabular-nums font-medium",
                                                children: sl(Wr(Ne.cost))
                                            })]
                                        }), jt && n.jsxs("tr", {
                                            className: "border-b border-[var(--rule)] bg-[var(--mute-bg)]",
                                            children: [n.jsx("td", {}), n.jsxs("td", {
                                                colSpan: 8,
                                                className: "px-3 py-3",
                                                children: [n.jsxs("div", {
                                                    className: "grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]",
                                                    children: [n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: e("keyUsage.firstTokenLatency")
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: JK(Ne, e)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: e("keyUsage.totalLatency")
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: N4(Ne.latency_ms)
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: e("keyUsage.streaming")
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 font-medium",
                                                            children: Ne.streaming ? e("keyUsage.yes") : e("keyUsage.no")
                                                        })]
                                                    }), n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                            children: e("keyUsage.retryCount")
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 tabular-nums font-medium",
                                                            children: Ne.retry_count ?? 0
                                                        })]
                                                    })]
                                                }), n.jsxs("div", {
                                                    className: "mt-4 border-t border-[var(--rule)] pt-3",
                                                    children: [n.jsxs("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono mb-2",
                                                        children: [e("keyUsage.billingDetail"), at.hasPricing ? ` · ${Ne.model_pattern??Ne.billed_model??Ne.request_model??""}` : ""]
                                                    }), at.hasPricing ? n.jsxs("div", {
                                                        className: "font-mono text-[11px] text-[var(--ink-2)] space-y-1",
                                                        children: [n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: "Input"
                                                            }), n.jsxs("span", {
                                                                children: [Wr(Ne.input_tokens).toLocaleString(), " × $", at.inputMtok.toFixed(2), "/MTok"]
                                                            }), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.inputUsd)
                                                            })]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: "Output"
                                                            }), n.jsxs("span", {
                                                                children: [Wr(Ne.output_tokens).toLocaleString(), " × $", at.outputMtok.toFixed(2), "/MTok"]
                                                            }), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.outputUsd)
                                                            })]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: e("keyUsage.colCacheWrite")
                                                            }), n.jsxs("span", {
                                                                children: [Wr(Ne.cache_write).toLocaleString(), " × $", at.cacheWriteMtok.toFixed(2), "/MTok"]
                                                            }), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.cacheWriteUsd)
                                                            })]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: e("keyUsage.colCacheRead")
                                                            }), n.jsxs("span", {
                                                                children: [Wr(Ne.cache_read).toLocaleString(), " × $", at.cacheReadMtok.toFixed(2), "/MTok"]
                                                            }), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.cacheReadUsd)
                                                            })]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: e("keyUsage.baseSubtotal")
                                                            }), n.jsx("span", {}), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.baseUsd)
                                                            })]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2",
                                                            children: [n.jsx("span", {
                                                                className: "text-[var(--ink-3)]",
                                                                children: e("keyUsage.groupMultiplier")
                                                            }), n.jsxs("span", {
                                                                children: ["×", at.multiplier.toFixed(3).replace(/\.?0+$/, "")]
                                                            }), n.jsx("span", {})]
                                                        }), n.jsxs("div", {
                                                            className: "grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1 text-[var(--ink)] font-medium",
                                                            children: [n.jsx("span", {
                                                                children: e("keyUsage.totalLabel")
                                                            }), n.jsx("span", {}), n.jsx("span", {
                                                                className: "tabular-nums text-right",
                                                                children: sl(at.totalUsd)
                                                            })]
                                                        })]
                                                    }) : n.jsx("div", {
                                                        className: "text-[11px] text-[var(--ink-3)]",
                                                        children: e("keyUsage.noPricingInfo")
                                                    })]
                                                }), n.jsxs("div", {
                                                    className: "mt-3 border-t border-[var(--rule)] pt-3",
                                                    children: [n.jsx("div", {
                                                        className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono mb-2",
                                                        children: e("keyUsage.costSource")
                                                    }), Ne.consumed_subscription_id ? n.jsxs("div", {
                                                        className: "grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]",
                                                        children: [n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.source")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 font-medium",
                                                                children: Ne.consumed_plan_type === "pool" ? e("keyUsage.subscriptionSource") : Ne.consumed_plan_type === "quota" ? e("keyUsage.balanceSource") : Ne.consumed_plan_type ?? "—"
                                                            })]
                                                        }), n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.planName")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 font-medium",
                                                                children: Ne.consumed_plan_name ?? "—"
                                                            })]
                                                        }), n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.thisRequestCost")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 tabular-nums font-medium",
                                                                children: sl(Wr(Ne.cost))
                                                            })]
                                                        }), n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.balanceAfter")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 tabular-nums font-medium",
                                                                children: sl(Wr(Ne.consumed_balance_after))
                                                            }), n.jsxs("div", {
                                                                className: "mt-0.5 text-[10px] text-[var(--ink-3)] font-mono",
                                                                children: [e("keyUsage.currentBalanceShort"), " ", sl(Wr(Ne.current_balance))]
                                                            })]
                                                        })]
                                                    }) : n.jsxs("div", {
                                                        className: "grid grid-cols-2 md:grid-cols-2 gap-3 text-[12px]",
                                                        children: [n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.source")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 font-medium",
                                                                children: e("keyUsage.payAsYouGo")
                                                            })]
                                                        }), n.jsxs("div", {
                                                            children: [n.jsx("div", {
                                                                className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wider font-mono",
                                                                children: e("keyUsage.thisRequestCost")
                                                            }), n.jsx("div", {
                                                                className: "mt-0.5 tabular-nums font-medium",
                                                                children: sl(Wr(Ne.cost))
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
                                                            children: Ne.trace_id
                                                        })]
                                                    }), Ne.error_message && n.jsxs("div", {
                                                        children: [n.jsx("div", {
                                                            className: "text-[10px] text-[var(--err)] uppercase tracking-wider font-mono",
                                                            children: e("keyUsage.errorLabel")
                                                        }), n.jsx("div", {
                                                            className: "mt-0.5 text-[11px] text-[var(--ink)] break-all",
                                                            children: Ne.error_message
                                                        })]
                                                    })]
                                                })]
                                            })]
                                        })]
                                    }, rt)
                                })
                            })]
                        })
                    }), ue && n.jsx("div", {
                        className: "flex justify-center p-3 border-t border-[var(--rule)]",
                        children: n.jsx(F, {
                            variant: "ghost",
                            onClick: () => ve(ue),
                            disabled: Me,
                            children: e(Me ? "keyUsage.loading" : "keyUsage.loadMore")
                        })
                    })]
                })]
            })]
        })
    })
}

