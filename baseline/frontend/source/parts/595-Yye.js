function Yye({
    host: e,
    series: t
}) {
    var g;
    const {
        cpu: r,
        memory: s,
        diskIo: i,
        network: a,
        pressure: o,
        tcp: u,
        system: d
    } = e, h = Uw(o == null ? void 0 : o.cpu), m = Uw(o == null ? void 0 : o.io), x = Uw(o == null ? void 0 : o.memory);
    return n.jsxs("div", {
        className: "space-y-4",
        children: [n.jsx(qn, {
            cols: 4,
            items: [{
                label: "CPU",
                value: Ns(r == null ? void 0 : r.usagePercent),
                sub: r ? `负载 ${r.loadAvg1.toFixed(2)} / ${r.loadAvg5.toFixed(2)} / ${r.loadAvg15.toFixed(2)} · ${r.coreCount} 核` : " ",
                tone: Un(r == null ? void 0 : r.usagePercent, 80, 95)
            }, {
                label: "内存",
                value: Ns(s == null ? void 0 : s.usagePercent),
                sub: s ? `${ms(s.usedBytes)} / ${ms(s.totalBytes)}` : " ",
                tone: Un(s == null ? void 0 : s.usagePercent, 85, 95)
            }, {
                label: "Swap",
                value: s != null && s.swap ? Ns(s.swap.usagePercent) : "未启用",
                sub: s != null && s.swap ? `${ms(s.swap.usedBytes)} / ${ms(s.swap.totalBytes)}` : "宿主没有配置 swap 分区",
                tone: Un((g = s == null ? void 0 : s.swap) == null ? void 0 : g.usagePercent, 20, 60)
            }, {
                label: "开机时长",
                value: Kye(d == null ? void 0 : d.uptimeSeconds),
                sub: "数字很小说明宿主刚重启过"
            }]
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "磁盘饱和度",
                value: Ns(i == null ? void 0 : i.utilPercent),
                sub: `队列 ${ga(i==null?void 0:i.queueDepth)} · 读写延迟 ${Hd(i==null?void 0:i.readLatencyMs)} / ${Hd(i==null?void 0:i.writeLatencyMs)}`,
                tone: Un(i == null ? void 0 : i.utilPercent, 70, 90)
            }, {
                label: "磁盘吞吐",
                value: $l(i == null ? void 0 : i.readBytesPerSec),
                sub: `写 ${$l(i==null?void 0:i.writeBytesPerSec)} · IOPS ${ga(i==null?void 0:i.readIops)} / ${ga(i==null?void 0:i.writeIops)}`
            }, {
                label: "网络",
                value: $l(a == null ? void 0 : a.rxBytesPerSec),
                sub: `发送 ${$l(a==null?void 0:a.txBytesPerSec)} · 丢包 ${Gs(((a==null?void 0:a.rxDroppedPerSec)??0)+((a==null?void 0:a.txDroppedPerSec)??0))}`,
                tone: ((a == null ? void 0 : a.rxDroppedPerSec) ?? 0) + ((a == null ? void 0 : a.txDroppedPerSec) ?? 0) > 0 ? "warn" : ""
            }, {
                label: "TCP 连接",
                value: js(u == null ? void 0 : u.currEstab),
                sub: `重传 ${Ns(u==null?void 0:u.retransPercent,2)} · 溢出 ${Gs(((u==null?void 0:u.listenOverflowsPerSec)??0)+((u==null?void 0:u.listenDropsPerSec)??0))}`,
                tone: Un(u == null ? void 0 : u.retransPercent, 2, 5)
            }]
        }), o ? n.jsx(qn, {
            cols: 4,
            items: [{
                label: "PSI · CPU",
                value: Ns(h),
                sub: "最近 10 秒有任务在等 CPU 的时间占比",
                tone: Un(h, 20, 50)
            }, {
                label: "PSI · IO",
                value: Ns(m),
                sub: "等磁盘的时间占比，比 iowait 更直接",
                tone: Un(m, 20, 50)
            }, {
                label: "PSI · 内存",
                value: Ns(x),
                sub: "等内存回收的时间占比",
                tone: Un(x, 10, 30)
            }, {
                label: "运行 / 阻塞进程",
                value: `${js(d==null?void 0:d.procsRunning)} / ${js(d==null?void 0:d.procsBlocked)}`,
                sub: "阻塞数即 D 状态，基本等价于卡在 IO 上",
                tone: Un(d == null ? void 0 : d.procsBlocked, 3, 10)
            }]
        }) : n.jsx(cb, {
            children: "宿主内核未提供 PSI（需要 4.20+ 且开启 CONFIG_PSI），压力指标不可用。"
        }), n.jsxs(dg, {
            children: [n.jsx(Ds, {
                title: "CPU / 内存趋势",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "cpu",
                        label: "CPU %",
                        color: "var(--ok)"
                    }, {
                        key: "mem",
                        label: "内存 %",
                        color: "var(--warn)"
                    }, {
                        key: "swap",
                        label: "Swap %",
                        color: "var(--err)"
                    }],
                    formatY: ny,
                    formatValue: sy
                })
            }), n.jsx(Ds, {
                title: "资源压力（PSI some avg10）",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "psiCpu",
                        label: "CPU",
                        color: "var(--ok)"
                    }, {
                        key: "psiIo",
                        label: "IO",
                        color: "var(--info)"
                    }, {
                        key: "psiMem",
                        label: "内存",
                        color: "var(--err)"
                    }],
                    formatY: ny,
                    formatValue: sy
                })
            }), n.jsx(Ds, {
                title: "网络吞吐趋势",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "netRx",
                        label: "接收",
                        color: "var(--ok)"
                    }, {
                        key: "netTx",
                        label: "发送",
                        color: "var(--err)"
                    }],
                    formatY: Lx,
                    formatValue: iy
                })
            }), n.jsx(Ds, {
                title: "磁盘 IO 趋势",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "diskRead",
                        label: "读",
                        color: "var(--ok)"
                    }, {
                        key: "diskWrite",
                        label: "写",
                        color: "var(--err)"
                    }],
                    formatY: Lx,
                    formatValue: iy
                })
            })]
        })]
    })
}

