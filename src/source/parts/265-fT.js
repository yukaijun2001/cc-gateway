function fT({
    cw: e
}) {
    const t = [{
            label: "最近 5 小时",
            req: e.req_5h,
            tok: e.tokens_5h,
            off: e.cost_official_5h,
            bill: e.cost_5h,
            loss: e.cache_credit_loss_5h
        }, {
            label: "最近 7 天",
            req: e.req_7d,
            tok: e.tokens_7d,
            off: e.cost_official_7d,
            bill: e.cost_7d,
            loss: e.cache_credit_loss_7d
        }, {
            label: "最近 30 天",
            req: e.req_30d,
            tok: e.tokens_30d,
            off: e.cost_official_30d,
            bill: e.cost_30d,
            loss: e.cache_credit_loss_30d
        }],
        r = (i, a) => {
            if (i <= 0) return null;
            const o = a / i;
            return Math.abs(o - 1) < .001 ? null : o.toFixed(3) + "×"
        },
        s = i => i.toLocaleString();
    return n.jsxs("section", {
        className: "pt-4 border-t border-[var(--rule)]",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between pb-2",
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: "历史额度消耗"
            }), n.jsxs("div", {
                className: "text-[10px] text-[var(--ink-3)]",
                children: ["来源 ", n.jsx("code", {
                    className: "font-mono",
                    children: "usage_records"
                }), " · 官方价 = 上游真实开支 · 计费价 = 客户端实际扣费"]
            })]
        }), n.jsx("div", {
            className: "rounded-md border border-[var(--rule)] overflow-hidden",
            children: n.jsxs("table", {
                className: "w-full text-[12px]",
                children: [n.jsx("thead", {
                    children: n.jsxs("tr", {
                        className: "bg-[var(--mute-bg)] text-[var(--ink-3)] font-mono uppercase tracking-wider text-[10px]",
                        children: [n.jsx("th", {
                            className: "text-left px-3 py-2 font-medium",
                            children: "窗口"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "请求"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "Token"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "官方价"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "计费价"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "补偿损失"
                        }), n.jsx("th", {
                            className: "text-right px-3 py-2 font-medium",
                            children: "倍率"
                        })]
                    })
                }), n.jsx("tbody", {
                    children: t.map((i, a) => {
                        const o = r(i.off, i.bill);
                        return n.jsxs("tr", {
                            className: a < t.length - 1 ? "border-b border-[var(--rule-2)]" : "",
                            children: [n.jsx("td", {
                                className: "px-3 py-2 text-[var(--ink-2)]",
                                children: i.label
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums font-mono text-[var(--ink-2)]",
                                children: s(i.req)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums font-mono text-[var(--ink-2)]",
                                children: s(i.tok)
                            }), n.jsxs("td", {
                                className: "px-3 py-2 text-right tabular-nums font-mono text-[var(--ink-3)]",
                                children: ["$", i.off.toFixed(2)]
                            }), n.jsxs("td", {
                                className: "px-3 py-2 text-right tabular-nums font-mono font-medium text-[var(--ink)]",
                                children: ["$", i.bill.toFixed(2)]
                            }), n.jsxs("td", {
                                className: "px-3 py-2 text-right tabular-nums font-mono text-[var(--warn)]",
                                children: ["$", i.loss.toFixed(2)]
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right",
                                children: o ? n.jsx("span", {
                                    className: "font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-[var(--mute-bg)] text-[var(--ink-2)]",
                                    children: o
                                }) : n.jsx("span", {
                                    className: "font-mono tabular-nums text-[10px] text-[var(--ink-3)]",
                                    children: "—"
                                })
                            })]
                        }, i.label)
                    })
                })]
            })
        })]
    })
}

function R0(e, t) {
    return (yl(e) || si(e)) && t.auth_kind === "oauth" && t.can_manage !== !1
}
const WZ = 2e3,
    Hp = "/admin/outbound-proxies/test-runs";

function so(e) {
    return !!e && (e.status === "queued" || e.status === "running" || e.status === "cancelling")
}

function Jk(e) {
    const t = [`${e.ok} 可用`, `${e.failed} 连通失败`];
    return (e.mode === "quality" || e.slow > 0) && t.push(`${e.slow} 测速未通过`), (e.disable_failed || e.disabled > 0) && t.push(`${e.disabled} 已禁用`), `${e.status==="cancelled"?`代理测试已停止（${e.done}/${e.total}）`:e.status==="failed"?"代理测试中断":`代理测试完成（${e.total} 个）`}：${t.join("，")}`
}
async function JZ(e) {
    return (await Q(`${Hp}/${e}?states=failed,slow,disabled&limit=500`)).items ?? []
}

