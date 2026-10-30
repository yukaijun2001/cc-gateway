function Qye({
    host: e,
    series: t
}) {
    const {
        cpu: r,
        system: s
    } = e, i = r == null ? void 0 : r.breakdown;
    return n.jsxs("div", {
        className: "space-y-4",
        children: [n.jsx(qn, {
            cols: 4,
            items: [{
                label: "用户态",
                value: Ns(i == null ? void 0 : i.userPercent),
                sub: "业务代码自己在跑"
            }, {
                label: "内核态",
                value: Ns(i == null ? void 0 : i.systemPercent),
                sub: `软硬中断另计 ${Ns(i==null?void 0:i.irqPercent)}`
            }, {
                label: "IO 等待",
                value: Ns(i == null ? void 0 : i.iowaitPercent),
                sub: "整体使用率把它算作空闲，所以磁盘卡住时 CPU 看着很闲",
                tone: Un(i == null ? void 0 : i.iowaitPercent, 10, 30)
            }, {
                label: "Steal",
                value: Ns(i == null ? void 0 : i.stealPercent),
                sub: "被同物理机的邻居抢走的时间片",
                tone: Un(i == null ? void 0 : i.stealPercent, 2, 10)
            }]
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "负载 1 / 5 / 15",
                value: r ? `${r.loadAvg1.toFixed(2)}` : "—",
                sub: r ? `${r.loadAvg5.toFixed(2)} / ${r.loadAvg15.toFixed(2)} · ${r.coreCount} 核` : " ",
                tone: Un(r ? r.loadAvg1 / Math.max(1, r.coreCount) : null, 1, 2)
            }, {
                label: "可运行进程",
                value: js(s == null ? void 0 : s.procsRunning),
                sub: "持续大于核心数即 CPU 排队",
                tone: Un(s && r ? s.procsRunning / Math.max(1, r.coreCount) : null, 1, 2)
            }, {
                label: "阻塞进程",
                value: js(s == null ? void 0 : s.procsBlocked),
                sub: "D 状态：卡在不可中断的 IO 上",
                tone: Un(s == null ? void 0 : s.procsBlocked, 3, 10)
            }, {
                label: "上下文切换",
                value: Gs(s == null ? void 0 : s.contextSwitchesPerSec),
                sub: "突增通常意味着锁竞争或过度并发"
            }]
        }), r && r.perCorePercent.length > 0 && n.jsxs("section", {
            className: "space-y-2",
            children: [n.jsx("h3", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: "每核心使用率"
            }), n.jsx(Xye, {
                perCore: r.perCorePercent
            }), n.jsxs(cb, {
                children: ["cluster worker 分配不均时，单核打满会被「", r.coreCount, " 核平均」抹平，只有这里看得出来。"]
            })]
        }), n.jsxs(dg, {
            children: [n.jsx(Ds, {
                title: "CPU 状态分解",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "cpuUser",
                        label: "用户态",
                        color: "var(--ok)"
                    }, {
                        key: "cpuSys",
                        label: "内核态",
                        color: "var(--info)"
                    }, {
                        key: "cpuWait",
                        label: "IO 等待",
                        color: "var(--warn)"
                    }, {
                        key: "cpuSteal",
                        label: "Steal",
                        color: "var(--err)"
                    }],
                    formatY: ny,
                    formatValue: sy
                })
            }), n.jsx(Ds, {
                title: "CPU 压力与负载",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "psiCpu",
                        label: "PSI CPU %",
                        color: "var(--err)"
                    }, {
                        key: "load1",
                        label: "负载 1min",
                        color: "var(--info)"
                    }],
                    formatY: go,
                    formatValue: Rx
                })
            }), n.jsx(Ds, {
                title: "进程队列",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "procRun",
                        label: "可运行",
                        color: "var(--ok)"
                    }, {
                        key: "procBlock",
                        label: "阻塞 (D)",
                        color: "var(--err)"
                    }],
                    formatY: go,
                    formatValue: Rx
                })
            }), n.jsx(Ds, {
                title: "上下文切换",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "ctxt",
                        label: "切换/秒",
                        color: "var(--info)"
                    }],
                    formatY: go,
                    formatValue: Ix
                })
            })]
        })]
    })
}

