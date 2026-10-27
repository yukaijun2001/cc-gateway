function cbe() {
    const [e, t] = p.useState(null), [r, s] = p.useState(null), [i, a] = p.useState(!0), [o, u] = p.useState(() => zw(SI, wI, abe)), [d, h] = p.useState(() => zw(kI, jI, "overview")), [m, x] = p.useState(() => zw(EI, NI, obe));
    p.useEffect(() => {
        window.localStorage.setItem(SI, o)
    }, [o]), p.useEffect(() => {
        window.localStorage.setItem(kI, d)
    }, [d]), p.useEffect(() => {
        window.localStorage.setItem(EI, m)
    }, [m]), p.useEffect(() => {
        let y = !1;
        const j = Number(o) * 1e3,
            k = () => {
                Q(`/admin/host-metrics?intervalMs=${j}`).then(O => {
                    y || (t(O), s(null), a(!1))
                }).catch(O => {
                    y || (s((O == null ? void 0 : O.message) ?? "加载失败"), a(!1))
                })
            };
        k();
        const D = setInterval(k, j);
        return () => {
            y = !0, clearInterval(D)
        }
    }, [o]);
    const g = (e == null ? void 0 : e.current) ?? null,
        B = p.useMemo(() => {
            const y = (e == null ? void 0 : e.series) ?? [],
                j = y.length > 0 ? y[y.length - 1].t : 0;
            return y.filter(k => j - k.t <= lbe[m])
        }, [e, m]),
        _ = (g == null ? void 0 : g.host) ?? null,
        b = p.useMemo(() => ibe(_, B), [_, B]);
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            className: "flex items-start justify-between gap-4 flex-wrap",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "宿主机监控"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: _?.scope_note || "CPU · 内存 · 磁盘 IO · 网络 · TCP · 资源压力 · Docker 容器占用 · 网络质量"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-4 shrink-0",
                children: [n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "窗口"
                    }), n.jsx(_r, {
                        value: m,
                        onChange: x,
                        options: NI
                    })]
                }), n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "刷新"
                    }), n.jsx(_r, {
                        value: o,
                        onChange: u,
                        options: wI
                    })]
                })]
            })]
        }), r && n.jsx("div", {
            className: "border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: r
        }), i && !e && n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }), e && !(_ != null && _.available) && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--ink-3)]",
            children: "宿主机监控未启用。需要在部署时叠加 docker-compose.host-monitor.yml 并设置 HOST_METRICS_ENABLED=true 才能采集数据。"
        }), (_ == null ? void 0 : _.available) && n.jsxs(n.Fragment, {
            children: [n.jsx(Vye, {
                alerts: b
            }), n.jsx(_r, {
                value: d,
                onChange: h,
                options: jI
            }), d === "overview" && n.jsx(Yye, {
                host: _,
                series: B
            }), d === "cpu" && n.jsx(Qye, {
                host: _,
                series: B
            }), d === "memory" && n.jsx(Zye, {
                host: _,
                series: B
            }), d === "disk" && n.jsx(tbe, {
                host: _,
                series: B
            }), d === "network" && n.jsx(rbe, {
                host: _,
                series: B
            }), d === "containers" && (g.containers.available ? n.jsx(sbe, {
                containers: g.containers.containers
            }) : n.jsx("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--ink-3)]",
                children: "容器指标不可用（docker.sock 未挂载或连接失败）。"
            }))]
        }), n.jsx(qye, {})]
    })
}
const ube = 3e3 * 1e3;

