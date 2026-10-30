function Mbe() {
    const e = Or(r => r.fetchMe),
        t = u4(r => r.load);
    return p.useEffect(() => {
        e()
    }, [e]), p.useEffect(() => {
        t()
    }, [t]), n.jsx(qq, {
        children: n.jsxs(_q, {
            children: [n.jsxs(Lt, {
                element: n.jsx(Nbe, {}),
                children: [n.jsx(Lt, {
                    path: "/auth",
                    element: n.jsx(dK, {})
                }), n.jsx(Lt, {
                    path: "/auth/callback",
                    element: n.jsx(hK, {})
                })]
            }), n.jsx(Lt, {
                path: "/admin-login",
                element: n.jsx(fK, {})
            }), n.jsx(Lt, {
                path: "/key-usage",
                element: n.jsx(XK, {})
            }), n.jsx(Lt, {
                path: "/login",
                element: n.jsx(Ma, {
                    to: "/auth?mode=password-login",
                    replace: !0
                })
            }), n.jsx(Lt, {
                path: "/register",
                element: n.jsx(Ma, {
                    to: "/auth?mode=password-register",
                    replace: !0
                })
            }), n.jsx(Lt, {
                element: n.jsx(kbe, {}),
                children: n.jsxs(Lt, {
                    element: n.jsx(nK, {}),
                    children: [n.jsx(Lt, {
                        path: "/usage",
                        element: n.jsx(IK, {})
                    }), n.jsxs(Lt, {
                        element: n.jsx(Pbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/",
                            element: n.jsx(uW, {})
                        }), n.jsx(Lt, {
                            path: "/logs",
                            element: n.jsx(xW, {})
                        }), n.jsx(Lt, {
                            path: "/clients",
                            element: n.jsx(EW, {})
                        }), n.jsx(Lt, {
                            path: "/billing",
                            element: n.jsx($W, {})
                        }), n.jsx(Lt, {
                            path: "/plans",
                            element: n.jsx(JW, {})
                        }), n.jsx(Lt, {
                            path: "/checkout/:planId",
                            element: n.jsx(ZW, {})
                        }), n.jsx(Lt, {
                            path: "/checkout/result",
                            element: n.jsx(oJ, {})
                        }), n.jsx(Lt, {
                            path: "/settings",
                            element: n.jsx(hJ, {})
                        })]
                    }), n.jsx(Lt, {
                        path: "/dev/kit",
                        element: n.jsx(QK, {})
                    }), n.jsxs(Lt, {
                        element: n.jsx(Obe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/account",
                            element: n.jsx(Ma, {
                                to: "/admin/accounts",
                                replace: !0
                            })
                        }), n.jsx(Lt, {
                            path: "/admin/accounts",
                            element: n.jsx(Dee, {})
                        })]
                    }), n.jsx(Lt, {
                        element: n.jsx(Abe, {}),
                        children: n.jsx(Lt, {
                            path: "/admin/proxies",
                            element: n.jsx(Kee, {})
                        })
                    }), n.jsxs(Lt, {
                        element: n.jsx(Tbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/archived-accounts",
                            element: n.jsx(Lee, {})
                        }), n.jsx(Lt, {
                            path: "/admin/vendor-usage",
                            element: n.jsx(Sbe, {})
                        })]
                    }), n.jsxs(Lt, {
                        element: n.jsx(Dbe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/vendors",
                            element: n.jsx(Bbe, {})
                        }), n.jsx(Lt, {
                            path: "/admin/vendors/:id",
                            element: n.jsx(bbe, {})
                        })]
                    }), n.jsxs(Lt, {
                        element: n.jsx(Ebe, {}),
                        children: [n.jsx(Lt, {
                            path: "/admin/proxy-errors/:proxyId",
                            element: n.jsx(Wee, {})
                        }), n.jsx(Lt, {
                            path: "/admin",
                            element: n.jsx(_J, {})
                        }), n.jsx(Lt, {
                            path: "/admin/policy-templates",
                            element: n.jsx(ute, {})
                        }), n.jsx(Lt, {
                            path: "/admin/onboarding",
                            element: n.jsx(Ste, {})
                        }), n.jsx(Lt, {
                            path: "/admin/cc-disguise",
                            element: n.jsx(Ote, {})
                        }), n.jsx(Lt, {
                            path: "/admin/tls-profiles",
                            element: n.jsx(Mte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/groups",
                            element: n.jsx(Rte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/claude-openai-model-mappings",
                            element: n.jsx($te, {})
                        }), n.jsx(Lt, {
                            path: "/admin/users",
                            element: n.jsx(Kte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/plans",
                            element: n.jsx(Qte, {})
                        }), n.jsx(Lt, {
                            path: "/admin/campaigns",
                            element: n.jsx(tre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/logs",
                            element: n.jsx(bre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/log-export",
                            element: n.jsx(Pre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/moderation-logs",
                            element: n.jsx(Hre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/key-usage",
                            element: n.jsx(Gre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/metrics",
                            element: n.jsx(Kre, {})
                        }), n.jsx(Lt, {
                            path: "/admin/account-lifecycle",
                            element: n.jsx(ene, {})
                        }), n.jsx(Lt, {
                            path: "/admin/alerts",
                            element: n.jsx(hne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/audit",
                            element: n.jsx(vne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/system",
                            element: n.jsx(Kne, {})
                        }), n.jsx(Lt, {
                            path: "/admin/host-monitor",
                            element: n.jsx(cbe, {})
                        }), n.jsx(Lt, {
                            path: "/admin/system-monitor",
                            element: n.jsx(SysMonPage, {})
                        }), n.jsx(Lt, {
                            path: "/admin/kibana",
                            element: n.jsx(dbe, {})
                        })]
                    }), n.jsx(Lt, {
                        path: "*",
                        element: n.jsx(Ma, {
                            to: "/",
                            replace: !0
                        })
                    })]
                })
            })]
        })
    })
}


const SM_CACHE_RANGES = [{
    value: "1",
    label: "1小时"
}, {
    value: "3",
    label: "3小时"
}, {
    value: "6",
    label: "6小时"
}, {
    value: "12",
    label: "12小时"
}, {
    value: "24",
    label: "24小时"
}], SM_BUCKET_LABELS = {
    first: "会话首条",
    lt5m: "< 5 分钟",
    "5-10m": "5–10 分钟",
    "10-30m": "10–30 分钟",
    "30-60m": "30–60 分钟",
    gt60m: "> 60 分钟"
}, SM_STALE_BUCKETS = new Set(["5-10m", "10-30m", "30-60m", "gt60m"]);

function smRatio(e) {
    return e == null || !Number.isFinite(e) ? "—" : `${(e * 100).toFixed(1)}%`
}

function smCount(e) {
    return e.toLocaleString()
}

function smTokens(e) {
    return e >= 1e9 ? `${(e / 1e9).toFixed(2)}B` : e >= 1e6 ? `${(e / 1e6).toFixed(2)}M` : e >= 1e3 ? `${(e / 1e3).toFixed(1)}K` : String(e)
}

function smMoney(e) {
    return `$${e.toFixed(2)}`
}

const smMono = (e = "") => `font-mono text-[11px] tabular-nums ${e}`,
    SmCacheColumns = [{
        key: "bucket",
        header: "距上次请求",
        render: e => n.jsx("span", {
            className: "text-[12px]",
            children: SM_BUCKET_LABELS[e.bucket]
        })
    }, {
        key: "requests",
        header: "请求数",
        render: e => n.jsx("span", {
            className: smMono(),
            children: smCount(e.requests)
        }),
        className: "text-right"
    }, {
        key: "misses",
        header: "完全未命中",
        render: e => n.jsx("span", {
            className: smMono(),
            children: smCount(e.fullMisses)
        }),
        className: "text-right"
    }, {
        key: "missRate",
        header: "未命中率",
        render: e => n.jsx("span", {
            className: smMono(SM_STALE_BUCKETS.has(e.bucket) && (e.fullMissRate ?? 0) >= .5 ? "text-[var(--err)]" : ""),
            children: smRatio(e.fullMissRate)
        }),
        className: "text-right"
    }, {
        key: "readPct",
        header: "缓存读取占比",
        render: e => n.jsx("span", {
            className: smMono(),
            children: smRatio(e.readPct)
        }),
        className: "text-right"
    }, {
        key: "write1h",
        header: "1h 写入占比",
        render: e => n.jsx("span", {
            className: smMono(),
            children: smRatio(e.write1hShare)
        }),
        className: "text-right"
    }];

function smTopColumns(e) {
    return [{
        key: "name",
        header: e,
        render: t => n.jsxs("div", {
            className: "flex flex-col",
            children: [n.jsx("span", {
                className: "text-[12px]",
                children: t.name ?? "（已删除）"
            }), n.jsx("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: t.id
            })]
        })
    }, {
        key: "requests",
        header: "请求数",
        render: t => n.jsx("span", {
            className: smMono(),
            children: smCount(t.requests)
        }),
        className: "text-right"
    }, {
        key: "misses",
        header: "≥5m 未命中",
        render: t => n.jsx("span", {
            className: smMono(),
            children: smCount(t.staleMissRequests)
        }),
        className: "text-right"
    }, {
        key: "write",
        header: "浪费写入 tokens",
        render: t => n.jsx("span", {
            className: smMono(),
            children: smTokens(t.staleMissWriteTokens)
        }),
        className: "text-right"
    }, {
        key: "cost",
        header: "未命中 cost",
        render: t => n.jsx("span", {
            className: smMono(),
            children: smMoney(t.staleMissCost)
        }),
        className: "text-right"
    }]
}

const SmTopClientColumns = smTopColumns("客户端"),
    SmTopAccountColumns = smTopColumns("账号"),
    SmCacheSeries = [{
        key: "stale",
        label: "间隔≥5m 未命中率",
        color: "var(--err)"
    }, {
        key: "fresh",
        label: "间隔<5m 未命中率",
        color: "var(--ok)"
    }, {
        key: "write1h",
        label: "1h 写入占比",
        color: "var(--info)"
    }];

function SmCachePanel() {
    const [e, t] = p.useState("3"), [r, s] = p.useState(null), [a, i] = p.useState(null);
    p.useEffect(() => {
        let m = !1;
        return Q(`/admin/system-monitor/cache?hours=${e}`).then(x => {
            m || (s(x), i(null))
        }).catch(x => {
            m || i((x == null ? void 0 : x.message) ?? "加载失败")
        }), () => {
            m = !0
        }
    }, [e]);
    const o = !a && (r == null ? void 0 : r.hours) !== Number(e),
        u = p.useMemo(() => ((r == null ? void 0 : r.buckets) ?? []).map(m => ({
            ...m,
            id: m.bucket
        })), [r]),
        d = p.useMemo(() => ((r == null ? void 0 : r.hourly) ?? []).map(m => {
            const x = {
                t: new Date(m.hour).getTime()
            };
            return m.staleMissRate != null && (x.stale = m.staleMissRate * 100), m.freshMissRate != null && (x.fresh = m.freshMissRate * 100), m.write1hShare != null && (x.write1h = m.write1hShare * 100), x
        }), [r]),
        h = r == null ? void 0 : r.waste;
    return n.jsxs("section", {
        className: "space-y-4",
        children: [n.jsxs("div", {
            className: "flex items-start justify-between gap-4 flex-wrap",
            children: [n.jsx("p", {
                className: "text-[12px] text-[var(--ink-3)] max-w-[760px]",
                children: "按同一出站会话内距上一次请求的间隔分桶。「完全未命中」指上游缓存读取为 0 且有缓存写入。 间隔≥5 分钟的完全未命中通常是 5m TTL 过期所致。"
            }), n.jsxs("div", {
                className: "flex items-center gap-2 shrink-0",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "范围"
                }), n.jsx(_r, {
                    value: e,
                    onChange: t,
                    options: SM_CACHE_RANGES
                })]
            })]
        }), a && n.jsx("div", {
            className: "border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: a
        }), o && n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }), h && n.jsx(qn, {
            cols: 4,
            items: [{
                label: "≥5m 完全未命中",
                value: smCount(h.staleMissRequests),
                sub: `近 ${r.hours} 小时请求数`,
                tone: h.staleMissRequests > 0 ? "warn" : ""
            }, {
                label: "浪费写入 tokens",
                value: smTokens(h.staleMissWriteTokens),
                sub: `占全部写入 ${smRatio(h.totalWriteTokens > 0 ? h.staleMissWriteTokens / h.totalWriteTokens : null)}`
            }, {
                label: "未命中 cost",
                value: smMoney(h.staleMissCost),
                sub: `占全部 cost ${smRatio(h.totalCost > 0 ? h.staleMissCost / h.totalCost : null)}`,
                tone: h.totalCost > 0 && h.staleMissCost / h.totalCost >= .1 ? "err" : ""
            }, {
                label: "窗口总 cost",
                value: smMoney(h.totalCost),
                sub: `总写入 ${smTokens(h.totalWriteTokens)} tokens`
            }]
        }), u.length > 0 && n.jsx("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: u,
                columns: SmCacheColumns,
                emptyLabel: "窗口内没有带会话的请求"
            })
        }), d.length > 0 && n.jsxs("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
            children: [n.jsx("h3", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] mb-2",
                children: "每小时未命中率"
            }), n.jsx(as, {
                data: d,
                seriesDefs: SmCacheSeries,
                formatY: m => `${m.toFixed(0)}%`,
                formatValue: m => `${m.toFixed(1)}%`
            })]
        }), r && n.jsxs("div", {
            className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
            children: [n.jsxs("section", {
                className: "border border-[var(--rule)] bg-[var(--surface)]",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] px-3.5 pt-3",
                    children: "Top 客户端（按未命中 cost）"
                }), n.jsx(Sr, {
                    rows: r.topClients,
                    columns: SmTopClientColumns,
                    emptyLabel: "没有数据"
                })]
            }), n.jsxs("section", {
                className: "border border-[var(--rule)] bg-[var(--surface)]",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] px-3.5 pt-3",
                    children: "Top 账号（按未命中 cost）"
                }), n.jsx(Sr, {
                    rows: r.topAccounts,
                    columns: SmTopAccountColumns,
                    emptyLabel: "没有数据"
                })]
            })]
        })]
    })
}

const SM_NETWORK_WINDOWS = [{
    value: "60",
    label: "1小时"
}, {
    value: "360",
    label: "6小时"
}, {
    value: "1440",
    label: "24小时"
}], SM_NETWORK_REFRESH_MS = 15e3, SM_MAX_PROBE_SERIES = 8, SM_SERIES_COLORS = ["var(--ok)", "var(--info)", "var(--warn)", "var(--err)", "var(--primary)", "var(--ink-2)", "var(--ink-3)", "var(--mute)"];

function smMs(e) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 100 ? `${e.toFixed(0)} ms` : `${e.toFixed(1)} ms`
}

function smPercent(e, t = 2) {
    return e == null || !Number.isFinite(e) ? "—" : `${(e * 100).toFixed(t)}%`
}

function smBits(e) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e9 ? `${(e / 1e9).toFixed(2)} Gbps` : e >= 1e6 ? `${(e / 1e6).toFixed(1)} Mbps` : e >= 1e3 ? `${(e / 1e3).toFixed(0)} Kbps` : `${e.toFixed(0)} bps`
}

function smClock(e) {
    return new Date(e).toLocaleTimeString()
}

function smDuration(e) {
    return e >= 6e4 ? `${Math.round(e / 6e4)} 分钟` : `${Math.round(e / 1e3)} 秒`
}

const smMonoCell = "font-mono text-[11px] tabular-nums";

function smPeerColumns(e) {
    const t = [{
        key: "peer",
        header: "对端",
        render: r => n.jsx("span", {
            className: "font-mono text-[11px] break-all",
            children: r.peer
        })
    }];
    return e && t.push({
        key: "egress",
        header: "出口",
        render: r => n.jsx(he, {
            tone: r.egress === "direct" ? "ok" : "warn",
            children: r.egress === "unmatched" ? "未识别代理" : r.egress ?? "—"
        })
    }), t.push({
        key: "conns",
        header: "连接",
        render: r => n.jsx("span", {
            className: smMonoCell,
            children: r.connections
        }),
        className: "text-right"
    }, {
        key: "srtt",
        header: "srtt p50 / p95",
        render: r => n.jsxs("span", {
            className: smMonoCell,
            children: [smMs(r.srttP50Ms), " / ", smMs(r.srttP95Ms)]
        }),
        className: "text-right"
    }, {
        key: "minrtt",
        header: "minrtt p50",
        render: r => n.jsx("span", {
            className: smMonoCell,
            children: smMs(r.minRttP50Ms)
        }),
        className: "text-right"
    }, {
        key: "retrans",
        header: "重传率",
        render: r => n.jsx("span", {
            className: `${smMonoCell} ${(r.retransRate ?? 0) >= .01 ? "text-[var(--err)]" : ""}`,
            children: smPercent(r.retransRate)
        }),
        className: "text-right"
    }, {
        key: "rate",
        header: "delivery p50（非受限 / 全部）",
        render: r => n.jsxs("span", {
            className: smMonoCell,
            children: [smBits(r.deliveryRateP50Bps), " / ", smBits(r.deliveryRateAllP50Bps)]
        }),
        className: "text-right"
    }), t
}

const SmPeerColumns = smPeerColumns(!1),
    SmPeerEgressColumns = smPeerColumns(!0);

function smPeerStats(e) {
    return [{
        label: "连接数",
        value: String(e.connections),
        sub: `app_limited ${e.appLimitedConnections}`
    }, {
        label: "srtt p50 / p95",
        value: smMs(e.srttP50Ms),
        sub: `p95 ${smMs(e.srttP95Ms)} · max ${smMs(e.srttMaxMs)}`
    }, {
        label: "minrtt p50",
        value: smMs(e.minRttP50Ms),
        sub: "链路物理下限"
    }, {
        label: "重传率",
        value: smPercent(e.retransRate),
        sub: "Σbytes_retrans / Σbytes_sent",
        tone: (e.retransRate ?? 0) >= .01 ? "err" : (e.retransRate ?? 0) > .002 ? "warn" : ""
    }, {
        label: "delivery p50",
        value: smBits(e.deliveryRateP50Bps),
        sub: `含 app_limited ${smBits(e.deliveryRateAllP50Bps)}`
    }]
}

const SmRttSeries = [{
    key: "p50",
    label: "srtt p50",
    color: "var(--info)"
}, {
    key: "p95",
    label: "srtt p95",
    color: "var(--warn)"
}, {
    key: "min",
    label: "minrtt p50",
    color: "var(--ok)"
}], SmRetransSeries = [{
    key: "retrans",
    label: "重传率",
    color: "var(--err)"
}], SmRateSeries = [{
    key: "rate",
    label: "非 app_limited p50",
    color: "var(--ok)"
}, {
    key: "rateAll",
    label: "全部 p50",
    color: "var(--ink-3)"
}];

function smBuildSeries(e, t) {
    const r = [], s = [], a = [];
    for (const i of e) {
        const o = t(i),
            u = {
                t: i.t
            },
            d = {
                t: i.t
            },
            h = {
                t: i.t
            };
        (o == null ? void 0 : o.srttP50Ms) != null && (u.p50 = o.srttP50Ms), (o == null ? void 0 : o.srttP95Ms) != null && (u.p95 = o.srttP95Ms), (o == null ? void 0 : o.minRttP50Ms) != null && (u.min = o.minRttP50Ms), (o == null ? void 0 : o.retransRate) != null && (d.retrans = o.retransRate * 100), (o == null ? void 0 : o.deliveryRateP50Bps) != null && (h.rate = o.deliveryRateP50Bps / 1e6), (o == null ? void 0 : o.deliveryRateAllP50Bps) != null && (h.rateAll = o.deliveryRateAllP50Bps / 1e6), r.push(u), s.push(d), a.push(h)
    }
    return {
        rtt: r,
        retrans: s,
        rate: a
    }
}

function SmCard({
    title: e,
    children: t
}) {
    return n.jsxs("section", {
        className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
        children: [n.jsx("h3", {
            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] mb-2",
            children: e
        }), t]
    })
}

function SmNote({
    children: e,
    tone: t = "mute"
}) {
    return n.jsx("div", {
        className: `border bg-[var(--surface)] px-3 py-2 text-[12px] ${t === "err" ? "border-[var(--err)] text-[var(--err)]" : "border-[var(--rule)] text-[var(--ink-3)]"}`,
        children: e
    })
}

function SmTcpSection({
    title: e,
    note: t,
    view: r,
    series: s,
    pick: a,
    columns: i
}) {
    const o = p.useMemo(() => smBuildSeries(s, a), [s, a]),
        u = p.useMemo(() => r != null && r.available ? r.peers.map(d => ({
            ...d,
            id: d.peer
        })) : [], [r]);
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between gap-4",
            children: [n.jsx("h2", {
                className: "font-serif text-[18px] text-[var(--ink)]",
                children: e
            }), (r == null ? void 0 : r.available) && n.jsxs("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: ["采样于 ", smClock(r.sampledAtMs)]
            })]
        }), n.jsx("p", {
            className: "text-[12px] text-[var(--ink-3)]",
            children: t
        }), !r && n.jsx(SmNote, {
            children: "尚无采样数据，等待首轮采样完成。"
        }), (r == null ? void 0 : r.available) === !1 && n.jsxs(SmNote, {
            tone: "err",
            children: ["不可用：", r.reason]
        }), (r == null ? void 0 : r.available) && n.jsx(qn, {
            cols: 5,
            items: smPeerStats(r.overall)
        }), s.length > 0 && n.jsxs("div", {
            className: "grid grid-cols-1 lg:grid-cols-3 gap-4",
            children: [n.jsx(SmCard, {
                title: "RTT",
                children: n.jsx(as, {
                    data: o.rtt,
                    seriesDefs: SmRttSeries,
                    formatY: d => `${d.toFixed(0)}ms`,
                    formatValue: smMs
                })
            }), n.jsx(SmCard, {
                title: "重传率",
                children: n.jsx(as, {
                    data: o.retrans,
                    seriesDefs: SmRetransSeries,
                    formatY: d => `${d.toFixed(2)}%`,
                    formatValue: d => `${d.toFixed(2)}%`
                })
            }), n.jsx(SmCard, {
                title: "delivery_rate p50",
                children: n.jsx(as, {
                    data: o.rate,
                    seriesDefs: SmRateSeries,
                    formatY: d => `${d.toFixed(0)}M`,
                    formatValue: d => smBits(d * 1e6)
                })
            })]
        }), u.length > 0 && n.jsx("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: u,
                columns: i,
                emptyLabel: "没有连接"
            })
        })]
    })
}

const SmProbeColumns = [{
    key: "egress",
    header: "出口",
    render: e => n.jsx("span", {
        className: "text-[12px]",
        children: e.egressLabel
    })
}, {
    key: "status",
    header: "结果",
    render: e => e.ok ? n.jsxs(he, {
        tone: "ok",
        children: ["HTTP ", e.httpStatus]
    }) : n.jsx(he, {
        tone: "err",
        children: "失败"
    })
}, {
    key: "dns",
    header: "DNS",
    render: e => n.jsx("span", {
        className: smMonoCell,
        children: smMs(e.dnsMs)
    }),
    className: "text-right"
}, {
    key: "connect",
    header: "TCP 建连",
    render: e => n.jsx("span", {
        className: smMonoCell,
        children: smMs(e.connectMs)
    }),
    className: "text-right"
}, {
    key: "tls",
    header: "TLS",
    render: e => n.jsx("span", {
        className: smMonoCell,
        children: smMs(e.tlsMs)
    }),
    className: "text-right"
}, {
    key: "ttfb",
    header: "首字节",
    render: e => n.jsx("span", {
        className: smMonoCell,
        children: smMs(e.ttfbMs)
    }),
    className: "text-right"
}, {
    key: "total",
    header: "总耗时",
    render: e => n.jsx("span", {
        className: smMonoCell,
        children: smMs(e.totalMs)
    }),
    className: "text-right"
}, {
    key: "error",
    header: "错误",
    render: e => n.jsx("span", {
        className: "text-[11px] text-[var(--err)] break-all",
        children: e.error ?? ""
    })
}];

function SmProbeSection({
    data: e
}) {
    const t = p.useMemo(() => e.probes.map(a => ({
            ...a,
            id: a.egressId
        })), [e]),
        r = p.useMemo(() => e.probes.slice(0, SM_MAX_PROBE_SERIES).map((a, i) => ({
            key: a.egressId,
            label: a.egressLabel,
            color: SM_SERIES_COLORS[i % SM_SERIES_COLORS.length]
        })), [e]),
        s = p.useMemo(() => e.probeSeries.map(a => {
            const i = {
                t: a.t
            };
            for (const o of a.results) o.totalMs != null && (i[o.egressId] = o.totalMs);
            return i
        }), [e]);
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between gap-4",
            children: [n.jsx("h2", {
                className: "font-serif text-[18px] text-[var(--ink)]",
                children: "主动探测"
            }), n.jsxs("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: ["每 ", smDuration(e.probeIntervalMs), " · ", e.probeUrl]
            })]
        }), n.jsx("p", {
            className: "text-[12px] text-[var(--ink-3)]",
            children: "每个出口发一个不带凭据的请求，上游很快返回 4xx，只量网络不量模型。经代理时 DNS、建连和 TLS 发生在代理 agent 内部，无法拆分，显示为 —，首字节与总耗时包含这些阶段。"
        }), t.length === 0 ? n.jsx(SmNote, {
            children: "尚无探测结果，等待首轮探测完成。"
        }) : n.jsx("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: t,
                columns: SmProbeColumns,
                emptyLabel: "没有出口"
            })
        }), s.length > 0 && r.length > 0 && n.jsx(SmCard, {
            title: `总耗时趋势${e.probes.length > SM_MAX_PROBE_SERIES ? `（前 ${SM_MAX_PROBE_SERIES} 个出口）` : ""}`,
            children: n.jsx(as, {
                data: s,
                seriesDefs: r,
                formatY: a => `${a.toFixed(0)}ms`,
                formatValue: smMs
            })
        })]
    })
}

const smPickClient = e => e.client,
    smPickUpstream = e => e.upstream;

function SmNetworkPanel() {
    var o, u;
    const [e, t] = p.useState("60"), [r, s] = p.useState(null), [a, i] = p.useState(null);
    return p.useEffect(() => {
        let d = !1;
        const h = () => {
            Q(`/admin/system-monitor/network?windowMinutes=${e}`).then(x => {
                d || (s(x), i(null))
            }).catch(x => {
                d || i((x == null ? void 0 : x.message) ?? "加载失败")
            })
        };
        h();
        const m = setInterval(h, SM_NETWORK_REFRESH_MS);
        return () => {
            d = !0, clearInterval(m)
        }
    }, [e]), n.jsxs("section", {
        className: "space-y-6",
        children: [n.jsxs("div", {
            className: "flex items-start justify-between gap-4 flex-wrap",
            children: [n.jsxs("p", {
                className: "text-[12px] text-[var(--ink-3)]",
                children: [r != null && r.enabled ? `TCP 每 ${smDuration(r.tcpIntervalMs)} 采样一次。` : "", "delivery_rate 分开给出非 app_limited 与全部样本：app_limited 的连接受应用自身节奏限制，只代表链路速率的下限。"]
            }), n.jsxs("div", {
                className: "flex items-center gap-2 shrink-0",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "窗口"
                }), n.jsx(_r, {
                    value: e,
                    onChange: t,
                    options: SM_NETWORK_WINDOWS
                })]
            })]
        }), a && n.jsx(SmNote, {
            tone: "err",
            children: a
        }), !r && !a && n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }), r && !r.enabled && n.jsx(SmNote, {
            children: "网络链路监控未启用。需要在部署时叠加 docker-compose.system-monitor.yml 并设置 SYSTEM_MONITOR_ENABLED=true 才能采集数据。"
        }), (r == null ? void 0 : r.enabled) && n.jsxs(n.Fragment, {
            children: [n.jsx(SmTcpSection, {
                title: "客户端 → 网关",
                note: `宿主（或指定容器）netns 内本地端口 ${r.clientPorts.join(", ")} 的已建立连接，按客户端地址聚合，由 tcp-stats-agent 采集。`,
                view: (o = r.tcp) == null ? void 0 : o.client,
                series: r.tcpSeries,
                pick: smPickClient,
                columns: SmPeerColumns
            }), n.jsx(SmTcpSection, {
                title: "网关 → 上游",
                note: "gateway 容器 netns 内去往公网或出站代理的连接，按 对端:端口 聚合并标注出口。经代理的连接 RTT 只到代理为止；绑定 TLS 指纹的账号由 tls-sidecar 出站，那部分连接不在这里。",
                view: (u = r.tcp) == null ? void 0 : u.upstream,
                series: r.tcpSeries,
                pick: smPickUpstream,
                columns: SmPeerEgressColumns
            }), n.jsx(SmProbeSection, {
                data: r
            })]
        })]
    })
}

const SM_TABS = [{
    value: "cache",
    label: "缓存命中"
}, {
    value: "network",
    label: "网络链路"
}], SM_TAB_KEY = "cc.systemMonitor.tab";

function smReadTab() {
    try {
        const e = window.localStorage.getItem(SM_TAB_KEY);
        return SM_TABS.some(t => t.value === e) ? e : "cache"
    } catch {
        return "cache"
    }
}

function SysMonPage() {
    const [e, t] = p.useState(smReadTab);
    return p.useEffect(() => {
        try {
            window.localStorage.setItem(SM_TAB_KEY, e)
        } catch { }
    }, [e]), n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "系统监控"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "上游缓存命中 · 客户端与上游 TCP 链路 · 出口探测"
            })]
        }), n.jsx(_r, {
            value: e,
            onChange: t,
            options: SM_TABS
        }), e === "cache" ? n.jsx(SmCachePanel, {}) : n.jsx(SmNetworkPanel, {})]
    })
}
