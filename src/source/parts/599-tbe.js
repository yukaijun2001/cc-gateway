function tbe({
    host: e,
    series: t
}) {
    const {
        diskIo: r
    } = e, s = ((r == null ? void 0 : r.devices) ?? []).map(i => ({
        ...i,
        id: i.name
    }));
    return n.jsxs("div", {
        className: "space-y-4",
        children: [n.jsx(qn, {
            cols: 4,
            items: [{
                label: "饱和度",
                value: Ns(r == null ? void 0 : r.utilPercent),
                sub: "最忙的一块盘处于「有 IO 在处理」的时间占比",
                tone: Un(r == null ? void 0 : r.utilPercent, 70, 90)
            }, {
                label: "队列深度",
                value: ga(r == null ? void 0 : r.queueDepth),
                sub: "平均排队的请求数，持续 > 1 说明来不及处理",
                tone: Un(r == null ? void 0 : r.queueDepth, 2, 8)
            }, {
                label: "IOPS 读 / 写",
                value: ga(r == null ? void 0 : r.readIops),
                sub: `写 ${ga(r==null?void 0:r.writeIops)} 次/秒`
            }, {
                label: "平均延迟 读 / 写",
                value: Hd(r == null ? void 0 : r.readLatencyMs),
                sub: `写 ${Hd(r==null?void 0:r.writeLatencyMs)}`,
                tone: Un(Math.max((r == null ? void 0 : r.readLatencyMs) ?? 0, (r == null ? void 0 : r.writeLatencyMs) ?? 0), 20, 100)
            }]
        }), n.jsx(cb, {
            children: "只看 MB/s 判断不了磁盘是否吃紧：小随机 IO 打满盘时吞吐可能很低，而饱和度已经接近 100%。"
        }), s.length > 0 && n.jsxs("section", {
            className: "space-y-2",
            children: [n.jsx("h3", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: "分设备明细"
            }), n.jsx(Sr, {
                rows: s,
                columns: ebe,
                emptyLabel: "没有发现整盘设备"
            })]
        }), n.jsxs(dg, {
            children: [n.jsx(Ds, {
                title: "吞吐",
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
            }), n.jsx(Ds, {
                title: "IOPS",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "diskRIops",
                        label: "读",
                        color: "var(--ok)"
                    }, {
                        key: "diskWIops",
                        label: "写",
                        color: "var(--err)"
                    }],
                    formatY: go,
                    formatValue: Ix
                })
            }), n.jsx(Ds, {
                title: "平均延迟",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "diskRLat",
                        label: "读",
                        color: "var(--ok)"
                    }, {
                        key: "diskWLat",
                        label: "写",
                        color: "var(--err)"
                    }],
                    formatY: Wye,
                    formatValue: Jye
                })
            }), n.jsx(Ds, {
                title: "饱和度与压力",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "diskUtil",
                        label: "util %",
                        color: "var(--warn)"
                    }, {
                        key: "psiIo",
                        label: "PSI IO %",
                        color: "var(--err)"
                    }, {
                        key: "diskQueue",
                        label: "队列深度",
                        color: "var(--info)"
                    }],
                    formatY: go,
                    formatValue: Rx
                })
            })]
        })]
    })
}

