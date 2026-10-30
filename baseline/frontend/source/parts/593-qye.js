function qye() {
    const [e, t] = p.useState(null), [r, s] = p.useState(null);
    p.useEffect(() => {
        let g = !1;
        const B = () => {
            Q("/admin/network-quality").then(b => {
                g || (t(b), s(null))
            }).catch(b => {
                g || s((b == null ? void 0 : b.message) ?? "加载失败")
            })
        };
        B();
        const _ = setInterval(B, Rye);
        return () => {
            g = !0, clearInterval(_)
        }
    }, []);
    const i = (e == null ? void 0 : e.ping) ?? null,
        a = p.useMemo(() => ((i == null ? void 0 : i.results) ?? []).map((g, B) => ({
            address: g.address,
            label: g.label,
            color: bI[B % bI.length]
        })), [i]),
        o = p.useMemo(() => {
            const g = (e == null ? void 0 : e.pingSeries) ?? [],
                B = g.length > 0 ? g[g.length - 1].sampledAtMs : 0;
            return g.filter(_ => B - _.sampledAtMs <= Iye)
        }, [e]),
        u = p.useMemo(() => a.map(g => ({
            key: g.address,
            label: g.label,
            color: g.color
        })), [a]),
        d = p.useMemo(() => o.map(g => {
            const B = {
                t: g.sampledAtMs
            };
            for (const _ of a) {
                const b = g.results.find(y => y.address === _.address);
                (b == null ? void 0 : b.rttAvgMs) != null && (B[_.address] = b.rttAvgMs)
            }
            return B
        }), [o, a]),
        h = p.useMemo(() => o.map(g => {
            const B = {
                t: g.sampledAtMs
            };
            for (const _ of a) {
                const b = g.results.find(y => y.address === _.address);
                B[_.address] = (b == null ? void 0 : b.lossPercent) ?? 0
            }
            return B
        }), [o, a]),
        m = p.useMemo(() => ((i == null ? void 0 : i.results) ?? []).map(g => ({
            ...g,
            id: g.address
        })), [i]),
        x = p.useMemo(() => {
            const g = (i == null ? void 0 : i.results) ?? [];
            if (g.length === 0) return null;
            const B = g.filter(y => y.quality === "ok").length,
                _ = Math.max(...g.map(y => y.lossPercent)),
                b = g.map(y => y.rttAvgMs).filter(y => y != null);
            return {
                healthy: B,
                total: g.length,
                worstLoss: _,
                bestRtt: b.length > 0 ? Math.min(...b) : null,
                worstRtt: b.length > 0 ? Math.max(...b) : null
            }
        }, [i]);
    return n.jsxs("section", {
        className: "space-y-4",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between gap-4",
            children: [n.jsx("h2", {
                className: "font-serif text-[18px] text-[var(--ink)]",
                children: "网络质量"
            }), (e == null ? void 0 : e.available) && n.jsxs("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: ["ping ", CI(e.pingIntervalMs), " · traceroute ", CI(e.tracerouteIntervalMs)]
            })]
        }), r && n.jsx("div", {
            className: "border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: r
        }), e && !e.available && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--ink-3)]",
            children: "网络质量监控未启用。它与上方宿主机指标共用同一个开关：部署时叠加 docker-compose.host-monitor.yml 并设置 HOST_METRICS_ENABLED=true 即可开始探测。"
        }), (e == null ? void 0 : e.available) && !i && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--ink-3)]",
            children: "尚无探测数据，等待首轮采样完成。"
        }), x && n.jsx(qn, {
            cols: 4,
            items: [{
                label: "目标可达",
                value: `${x.healthy}/${x.total}`,
                sub: "状态为「正常」的目标数",
                tone: x.healthy === x.total ? "ok" : x.healthy === 0 ? "err" : "warn"
            }, {
                label: "最差丢包",
                value: ok(x.worstLoss),
                sub: "全部目标中的最高丢包率",
                tone: x.worstLoss >= 5 ? "err" : x.worstLoss > 0 ? "warn" : ""
            }, {
                label: "最快 RTT",
                value: yu(x.bestRtt),
                sub: "平均延迟最低的目标"
            }, {
                label: "最慢 RTT",
                value: yu(x.worstRtt),
                sub: "平均延迟最高的目标",
                tone: (x.worstRtt ?? 0) >= 200 ? "warn" : ""
            }]
        }), m.length > 0 && n.jsx(Sr, {
            rows: m,
            columns: zye,
            emptyLabel: "没有探测目标"
        }), d.length > 0 && n.jsxs("div", {
            className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
            children: [n.jsxs("section", {
                className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] mb-2",
                    children: "RTT 趋势"
                }), n.jsx(as, {
                    data: d,
                    seriesDefs: u,
                    formatY: g => `${g.toFixed(0)}ms`,
                    formatValue: g => yu(g)
                })]
            }), n.jsxs("section", {
                className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] mb-2",
                    children: "丢包率趋势"
                }), n.jsx(as, {
                    data: h,
                    seriesDefs: u,
                    formatY: g => `${g.toFixed(0)}%`,
                    formatValue: g => ok(g)
                })]
            })]
        }), ((e == null ? void 0 : e.traceroutes.length) ?? 0) > 0 && n.jsxs("div", {
            className: "space-y-2",
            children: [n.jsx("h3", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: "路由路径"
            }), n.jsx("div", {
                className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
                children: e.traceroutes.map(g => n.jsx(Gye, {
                    result: g
                }, g.address))
            })]
        })]
    })
}

function Ns(e, t = 1) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(t)}%`
}

function ms(e) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1024 ** 4 ? `${(e/1024**4).toFixed(2)} TB` : e >= 1024 ** 3 ? `${(e/1024**3).toFixed(2)} GB` : e >= 1024 ** 2 ? `${(e/1024**2).toFixed(1)} MB` : e >= 1024 ? `${(e/1024).toFixed(1)} KB` : `${e.toFixed(0)} B`
}

function $l(e) {
    return e == null || !Number.isFinite(e) ? "—" : `${ms(e)}/s`
}

function ga(e) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e6 ? `${(e/1e6).toFixed(2)}M` : e >= 1e3 ? `${(e/1e3).toFixed(1)}k` : e >= 100 ? e.toFixed(0) : e >= 10 ? e.toFixed(1) : e.toFixed(2)
}

function Gs(e) {
    return e == null || !Number.isFinite(e) ? "—" : `${ga(e)}/s`
}

function Hd(e) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e3 ? `${(e/1e3).toFixed(2)} s` : e >= 10 ? `${e.toFixed(0)} ms` : `${e.toFixed(2)} ms`
}

function js(e) {
    return e == null || !Number.isFinite(e) ? "—" : Math.round(e).toLocaleString()
}

function Kye(e) {
    if (e == null || !Number.isFinite(e) || e <= 0) return "—";
    const t = Math.floor(e / 86400),
        r = Math.floor(e % 86400 / 3600),
        s = Math.floor(e % 3600 / 60);
    return t > 0 ? `${t} 天 ${r} 小时` : r > 0 ? `${r} 小时 ${s} 分` : `${s} 分钟`
}

function Un(e, t, r) {
    return e == null || !Number.isFinite(e) ? "" : e >= r ? "err" : e >= t ? "warn" : ""
}

