function rbe({
    host: e,
    series: t
}) {
    const {
        network: r,
        tcp: s,
        sockets: i
    } = e, a = ((r == null ? void 0 : r.rxErrorsTotal) ?? 0) + ((r == null ? void 0 : r.txErrorsTotal) ?? 0), o = ((r == null ? void 0 : r.rxDroppedTotal) ?? 0) + ((r == null ? void 0 : r.txDroppedTotal) ?? 0);
    return n.jsxs("div", {
        className: "space-y-4",
        children: [n.jsx(qn, {
            cols: 4,
            items: [{
                label: "接收",
                value: $l(r == null ? void 0 : r.rxBytesPerSec),
                sub: `${Gs(r==null?void 0:r.rxPacketsPerSec)} 包`
            }, {
                label: "发送",
                value: $l(r == null ? void 0 : r.txBytesPerSec),
                sub: `${Gs(r==null?void 0:r.txPacketsPerSec)} 包`
            }, {
                label: "错误",
                value: Gs(((r == null ? void 0 : r.rxErrorsPerSec) ?? 0) + ((r == null ? void 0 : r.txErrorsPerSec) ?? 0)),
                sub: `累计 ${js(a)}`,
                tone: ((r == null ? void 0 : r.rxErrorsPerSec) ?? 0) + ((r == null ? void 0 : r.txErrorsPerSec) ?? 0) > 0 ? "err" : ""
            }, {
                label: "丢弃",
                value: Gs(((r == null ? void 0 : r.rxDroppedPerSec) ?? 0) + ((r == null ? void 0 : r.txDroppedPerSec) ?? 0)),
                sub: `累计 ${js(o)}`,
                tone: ((r == null ? void 0 : r.rxDroppedPerSec) ?? 0) + ((r == null ? void 0 : r.txDroppedPerSec) ?? 0) > 0 ? "warn" : ""
            }]
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "TCP 在线连接",
                value: js(s == null ? void 0 : s.currEstab),
                sub: "CurrEstab"
            }, {
                label: "重传比例",
                value: Ns(s == null ? void 0 : s.retransPercent, 2),
                sub: `${Gs(s==null?void 0:s.retransSegsPerSec)} 段 · 累计 ${js(s==null?void 0:s.retransSegsTotal)}`,
                tone: Un(s == null ? void 0 : s.retransPercent, 2, 5)
            }, {
                label: "accept 队列溢出",
                value: Gs(((s == null ? void 0 : s.listenOverflowsPerSec) ?? 0) + ((s == null ? void 0 : s.listenDropsPerSec) ?? 0)),
                sub: `累计溢出 ${js(s==null?void 0:s.listenOverflowsTotal)} · 丢弃 ${js(s==null?void 0:s.listenDropsTotal)}`,
                tone: ((s == null ? void 0 : s.listenOverflowsPerSec) ?? 0) + ((s == null ? void 0 : s.listenDropsPerSec) ?? 0) > 0 ? "err" : ""
            }, {
                label: "SYN 重传",
                value: Gs(s == null ? void 0 : s.synRetransPerSec),
                sub: "握手包重传，出站链路劣化的先兆",
                tone: Un(s == null ? void 0 : s.synRetransPerSec, 1, 10)
            }]
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "新建连接 主动 / 被动",
                value: Gs(s == null ? void 0 : s.activeOpensPerSec),
                sub: `被动 ${Gs(s==null?void 0:s.passiveOpensPerSec)}（主动=出站，被动=入站）`
            }, {
                label: "连接失败",
                value: Gs(s == null ? void 0 : s.attemptFailsPerSec),
                sub: `复位 ${Gs(s==null?void 0:s.estabResetsPerSec)} · 发出 RST ${Gs(s==null?void 0:s.outRstsPerSec)}`,
                tone: Un(s == null ? void 0 : s.attemptFailsPerSec, 1, 10)
            }, {
                label: "TIME_WAIT",
                value: js(i == null ? void 0 : i.tcpTimeWait),
                sub: `inuse ${js(i==null?void 0:i.tcpInUse)} · orphan ${js(i==null?void 0:i.tcpOrphan)} · alloc ${js(i==null?void 0:i.tcpAlloc)}`,
                tone: Un(i == null ? void 0 : i.tcpTimeWait, 2e4, 5e4)
            }, {
                label: "文件描述符",
                value: js(i == null ? void 0 : i.fdAllocated),
                sub: i && i.fdMax > 0 ? `上限 ${js(i.fdMax)} · socket 共 ${js(i.socketsUsed)}` : `socket 共 ${js(i==null?void 0:i.socketsUsed)}`
            }]
        }), n.jsx(cb, {
            children: "这些计数取自宿主 PID 1 的 network namespace，覆盖 nginx 入站和全部容器的出站， 不只是网关自身。accept 队列溢出意味着 listen backlog 满了、新连接被内核直接丢弃。"
        }), n.jsxs(dg, {
            children: [n.jsx(Ds, {
                title: "吞吐",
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
                title: "网卡错误与丢弃",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "netErr",
                        label: "错误",
                        color: "var(--err)"
                    }, {
                        key: "netDrop",
                        label: "丢弃",
                        color: "var(--warn)"
                    }],
                    formatY: go,
                    formatValue: Ix
                })
            }), n.jsx(Ds, {
                title: "TCP 连接数",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "tcpEstab",
                        label: "在线连接",
                        color: "var(--ok)"
                    }, {
                        key: "tcpTimeWait",
                        label: "TIME_WAIT",
                        color: "var(--info)"
                    }],
                    formatY: go,
                    formatValue: Rx
                })
            }), n.jsx(Ds, {
                title: "重传与队列溢出",
                children: n.jsx(as, {
                    data: Os(t),
                    seriesDefs: [{
                        key: "tcpRetransPct",
                        label: "重传 %",
                        color: "var(--warn)"
                    }, {
                        key: "tcpRetrans",
                        label: "重传段/秒",
                        color: "var(--info)"
                    }, {
                        key: "tcpOverflow",
                        label: "溢出/秒",
                        color: "var(--err)"
                    }],
                    formatY: go,
                    formatValue: Rx
                })
            })]
        })]
    })
}
const nbe = [{
    key: "name",
    header: "容器",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px]",
        children: e.name
    })
}, {
    key: "image",
    header: "镜像",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] break-all",
        title: e.image || void 0,
        children: e.image || "—"
    })
}, {
    key: "cpu",
    header: "CPU",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: Ns(e.cpuPercent)
    }),
    className: "text-right"
}, {
    key: "memory",
    header: "内存",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: [ms(e.memoryUsedBytes), e.memoryLimitBytes > 0 && ` / ${ms(e.memoryLimitBytes)} (${Ns(e.memoryPercent)})`]
    }),
    className: "text-right"
}, {
    key: "net",
    header: "网络 rx/tx",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: [$l(e.rxBytesPerSec), " / ", $l(e.txBytesPerSec)]
    }),
    className: "text-right"
}];

