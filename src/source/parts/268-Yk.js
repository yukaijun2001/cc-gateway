function Yk({
    run: e,
    stopping: t,
    onStop: r,
    onDismiss: s,
    onShowProblems: i,
    compact: a = !1
}) {
    const o = so(e),
        u = e.total > 0 ? Math.min(100, Math.round(e.done / e.total * 100)) : 100,
        d = VZ(e),
        h = e.failed + e.slow + e.disabled,
        m = `${e.disable_failed?"测试并禁用失败代理":"批量测试"} · ${e.mode==="quality"?"连通性 + 测速":"连通性"}`;
    return n.jsxs("div", {
        className: `border border-[var(--rule)] bg-[var(--surface)] ${a?"p-2":"p-3"} space-y-2`,
        children: [n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-2",
            children: [n.jsxs("div", {
                className: "flex items-center gap-2 text-[12px] text-[var(--ink)]",
                children: [n.jsx(he, {
                    tone: d.tone,
                    children: d.label
                }), n.jsx("span", {
                    className: "font-medium",
                    children: m
                }), n.jsxs("span", {
                    className: "font-mono text-[11px] tabular-nums text-[var(--ink-3)]",
                    children: [e.done, " / ", e.total, "（", u, "%）· 并发 ", e.concurrency === 1 ? "串行" : e.concurrency]
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [i && h > 0 && n.jsxs(F, {
                    size: "sm",
                    variant: "ghost",
                    onClick: i,
                    children: ["查看问题代理 (", h, ")"]
                }), o ? n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    disabled: t || e.status === "cancelling",
                    onClick: r,
                    children: t || e.status === "cancelling" ? "停止中…" : "停止测试"
                }) : s && n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    onClick: s,
                    children: "关闭"
                })]
            })]
        }), n.jsx("div", {
            className: "h-1.5 w-full overflow-hidden rounded bg-[var(--rule-2)]",
            children: n.jsx("div", {
                className: "h-full bg-[var(--ink)] transition-[width] duration-500",
                style: {
                    width: `${u}%`
                }
            })
        }), n.jsxs("div", {
            className: "flex flex-wrap gap-x-4 gap-y-1 text-[11px] tabular-nums text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: ["可用 ", n.jsx("b", {
                    className: "text-[var(--ok)]",
                    children: e.ok
                })]
            }), n.jsxs("span", {
                children: ["连通失败 ", n.jsx("b", {
                    className: "text-[var(--err)]",
                    children: e.failed
                })]
            }), (e.mode === "quality" || e.slow > 0) && n.jsxs("span", {
                children: ["测速未通过 ", n.jsx("b", {
                    className: "text-[var(--warn)]",
                    children: e.slow
                })]
            }), (e.disable_failed || e.disabled > 0) && n.jsxs("span", {
                children: ["已禁用 ", n.jsx("b", {
                    className: "text-[var(--err)]",
                    children: e.disabled
                })]
            }), o && e.running > 0 && n.jsxs("span", {
                children: ["进行中 ", e.running]
            }), e.status === "cancelling" && n.jsxs("span", {
                children: ["等待进行中的 ", e.running, " 个测试结束（每个最长约 25 秒）"]
            })]
        }), e.notice && n.jsx("div", {
            className: "text-[11px] text-[var(--warn)]",
            children: e.notice
        })]
    })
}
const Xk = {
    account_type: "max",
    weight: 10,
    max_rpm: 60,
    max_tpm: 8e6,
    max_concurrent: 5,
    max_sessions: 10,
    session_ttl_seconds: 3600,
    cooldown_seconds: 60,
    max_retries: 2,
    max_daily_req: 0,
    max_daily_tok: 0,
    max_daily_cost: 0
};

function Qj(e) {
    return !!e && typeof e == "object" && !Array.isArray(e)
}

function YZ(e) {
    return e === "manual" || e === "auto" || e === "direct" ? e : "direct"
}

function n6(e) {
    return zd(e)
}

function Qk(e) {
    return e.replace(/\r\n?/g, `
`).split(`
`)
}

