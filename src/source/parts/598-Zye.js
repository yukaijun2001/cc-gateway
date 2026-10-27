function Zye({
    host: e,
    series: t
}) {
    var a;
    const {
        memory: r,
        vm: s
    } = e, i = r ? r.cachedBytes + r.buffersBytes + r.sReclaimableBytes : null;
    return n.jsxs("div", {
        className: "space-y-4",
        children: [n.jsx(qn, {
            cols: 4,
            items: [{
                label: "匿名页",
                value: ms(r == null ? void 0 : r.anonBytes),
                sub: "进程真正持有、回收不掉的部分"
            }, {
                label: "页缓存",
                value: ms(i),
                sub: r ? `Cached ${ms(r.cachedBytes)} · Buffers ${ms(r.buffersBytes)} · 可回收 slab ${ms(r.sReclaimableBytes)}` : " "
            }, {
                label: "共享内存",
                value: ms(r == null ? void 0 : r.shmemBytes),
                sub: "tmpfs 与 shm，算在 Cached 里但回收不掉"
            }, {
                label: "空闲",
                value: ms(r == null ? void 0 : r.freeBytes),
                sub: `可用（含可回收）${ms(r==null?void 0:r.availableBytes)}`
            }]
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "Swap 使用",
                value: r != null && r.swap ? ms(r.swap.usedBytes) : "未启用",
                sub: r != null && r.swap ? `共 ${ms(r.swap.totalBytes)}（${Ns(r.swap.usagePercent)}）` : "宿主没有配置 swap 分区",
                tone: Un((a = r == null ? void 0 : r.swap) == null ? void 0 : a.usagePercent, 20, 60)
            }, {
                label: "换入 / 换出",
                value: Gs(s == null ? void 0 : s.swapInPagesPerSec),
                sub: `换出 ${Gs(s==null?void 0:s.swapOutPagesPerSec)} 页/秒`,
                tone: Un(s == null ? void 0 : s.swapOutPagesPerSec, 50, 500)
            }, {
                label: "主缺页",
                value: Gs(s == null ? void 0 : s.majorFaultsPerSec),
                sub: "需要读磁盘才能补上的缺页，持续非零即内存不够",
                tone: Un(s == null ? void 0 : s.majorFaultsPerSec, 10, 100)
            }, {
                label: "OOM kill",
                value: js(s == null ? void 0 : s.oomKillTotal),
                sub: s && s.oomKillDelta > 0 ? `本次采样新增 ${s.oomKillDelta} 次` : "开机以来累计次数",
                tone: ((s == null ? void 0 : s.oomKillDelta) ?? 0) > 0 ? "err" : ((s == null ? void 0 : s.oomKillTotal) ?? 0) > 0 ? "warn" : ""
            }]
        }), n.jsx(qn, {
            cols: 2,
            items: [{
                label: "脏页",
                value: ms(r == null ? void 0 : r.dirtyBytes),
                sub: "已修改但还没落盘的数据，堆积说明写回跟不上"
            }, {
                label: "回写中",
                value: ms(r == null ? void 0 : r.writebackBytes),
                sub: "正在落盘的数据量"
            }]
        }), n.jsxs(dg, {
            children: [n.jsx(Ds, {
                title: "内存构成趋势",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "memAnon",
                        label: "匿名页",
                        color: "var(--err)"
                    }, {
                        key: "memCache",
                        label: "页缓存",
                        color: "var(--info)"
                    }],
                    formatY: Lx,
                    formatValue: o => ms(o)
                })
            }), n.jsx(Ds, {
                title: "内存压力与使用率",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "mem",
                        label: "使用率",
                        color: "var(--warn)"
                    }, {
                        key: "swap",
                        label: "Swap",
                        color: "var(--err)"
                    }, {
                        key: "psiMem",
                        label: "PSI 内存",
                        color: "var(--info)"
                    }],
                    formatY: ny,
                    formatValue: sy
                })
            }), n.jsx(Ds, {
                title: "换页速率",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "swapIn",
                        label: "换入",
                        color: "var(--ok)"
                    }, {
                        key: "swapOut",
                        label: "换出",
                        color: "var(--err)"
                    }],
                    formatY: go,
                    formatValue: Ix
                })
            }), n.jsx(Ds, {
                title: "主缺页",
                hint: "持续非零 = 在读磁盘换页",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "majFault",
                        label: "主缺页/秒",
                        color: "var(--warn)"
                    }],
                    formatY: go,
                    formatValue: Ix
                })
            })]
        })]
    })
}
const ebe = [{
    key: "name",
    header: "设备",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px]",
        children: e.name
    })
}, {
    key: "util",
    header: "饱和度",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] tabular-nums",
        style: {
            color: e.utilPercent >= 90 ? "var(--err)" : e.utilPercent >= 70 ? "var(--warn)" : void 0
        },
        children: Ns(e.utilPercent)
    }),
    className: "text-right"
}, {
    key: "throughput",
    header: "读 / 写",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: [$l(e.readBytesPerSec), " / ", $l(e.writeBytesPerSec)]
    }),
    className: "text-right"
}, {
    key: "iops",
    header: "IOPS 读 / 写",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: [ga(e.readIops), " / ", ga(e.writeIops)]
    }),
    className: "text-right"
}, {
    key: "latency",
    header: "延迟 读 / 写",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: [Hd(e.readLatencyMs), " / ", Hd(e.writeLatencyMs)]
    }),
    className: "text-right"
}, {
    key: "queue",
    header: "队列深度",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: ga(e.queueDepth)
    }),
    className: "text-right"
}];

