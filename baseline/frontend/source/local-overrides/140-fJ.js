function fJ({
    kpis: e
}) {
    const cost = typeof e.totalCost === "number" ? `$${e.totalCost.toFixed(4)}` : "—";
    const multiplier = typeof e.avgMultiplier === "number" ? `×${e.avgMultiplier.toFixed(3).replace(/\.?0+$/, "")}` : "—";
    const cache = typeof e.cacheHitRate === "number" ? `${(e.cacheHitRate * 100).toFixed(1)}%` : "—";
    return n.jsxs("div", {
        className: "space-y-2.5",
        children: [n.jsx(qn, {
            cols: 3,
            items: [{
                label: "总请求",
                value: zm(e.total)
            }, {
                label: "成功率",
                value: (e.successRate * 100).toFixed(1) + "%"
            }, {
                label: "被拦截",
                value: zm(e.blocked),
                tone: e.blocked > 0 ? "warn" : ""
            }]
        }), n.jsx(qn, {
            cols: 3,
            items: [{
                label: "活跃账号",
                value: zm(e.activeAccounts)
            }, {
                label: "活跃用户",
                value: zm(e.activeUsers)
            }, {
                label: "总 Token",
                value: zm(e.totalTokens)
            }]
        }), n.jsx(qn, {
            cols: 3,
            items: [{
                label: "计费金额",
                value: cost
            }, {
                label: "平均倍率",
                value: multiplier
            }, {
                label: "缓存命中率",
                value: cache
            }]
        })]
    })
}
function mJ(e) {
    let t = 0;
    for (let r = 0; r < e.length; r++) t = t * 31 + e.charCodeAt(r) | 0;
    return AA[Math.abs(t) % AA.length]
}

function pJ(e, t) {
    const r = new Date(e);
    if (isNaN(r.getTime())) return String(e).slice(5, 16);
    const s = i => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}

