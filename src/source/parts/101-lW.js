function lW(e) {
    const {
        currentSource: t,
        pool: r,
        quota: s
    } = e, i = (r == null ? void 0 : r.plan_name) ?? "订阅余额", a = (s == null ? void 0 : s.plan_name) ?? "按量余额", o = t === "pool" ? i : t === "quota" ? a : null;
    return n.jsxs("div", {
        className: "mt-4 pt-3 border-t border-[var(--rule)] flex items-center justify-between flex-wrap gap-2",
        children: [n.jsx("div", {
            className: "text-[11px] font-mono text-[var(--ink-3)]",
            children: o ? n.jsxs(n.Fragment, {
                children: ["下一次请求优先扣", " ", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: o
                })]
            }) : n.jsx("span", {
                children: "当前无可扣费来源"
            })
        }), n.jsx("div", {
            className: "text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--ink-3)]",
            children: "pool → quota"
        })]
    })
}
const oW = {
        "24h": "近 24 小时",
        "7d": "近 7 天",
        "30d": "近 30 天"
    },
    SA = ["var(--accent)", "var(--info)", "var(--ok)", "var(--warn)", "var(--ink-2)", "var(--err)"];

function cW(e) {
    return SA[e % SA.length]
}

function kA(e, t) {
    const r = new Date(e);
    if (Number.isNaN(r.getTime())) return e.slice(5, 16);
    const s = i => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}

function Hm(e) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}

