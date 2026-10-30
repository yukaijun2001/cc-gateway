function bbe() {
    var u, d, h;
    const {
        id: e
    } = hk(), t = za(), r = ai(), [s, i] = p.useState(null), [a, o] = p.useState("");
    return p.useEffect(() => {
        if (!e) return;
        let m = !1;
        return Q(`/admin/vendors/${e}`).then(x => {
            m || i(x)
        }).catch(x => {
            m || o(x instanceof Error ? x.message : "供应商加载失败")
        }), () => {
            m = !0
        }
    }, [e]), n.jsxs("div", {
        className: "mx-auto w-full min-w-0 max-w-[1200px] space-y-6",
        children: [n.jsxs("header", {
            className: "flex items-center justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: (s == null ? void 0 : s.username) || "供应商详情"
                }), n.jsx("p", {
                    className: "mt-1 text-[13px] text-[var(--mute)]",
                    children: "返回后保留原先的筛选、分页和勾选。"
                })]
            }), n.jsx(F, {
                variant: "default",
                onClick: () => r(B4(t.search)),
                children: "返回"
            })]
        }), a && n.jsx("p", {
            className: "text-[13px] text-[var(--err)]",
            children: a
        }), !s && !a && n.jsx("p", {
            className: "text-[13px] text-[var(--ink-3)]",
            children: "加载中…"
        }), s && n.jsxs(n.Fragment, {
            children: [n.jsxs("div", {
                className: "grid gap-4 rounded border border-[var(--rule)] bg-[var(--surface)] p-4 sm:grid-cols-2",
                children: [n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "身份 / 上级"
                    }), n.jsx("div", {
                        className: "mt-1 text-[13px]",
                        children: my(s.vendor_role)
                    }), n.jsx("div", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: s.parent_vendor_name ? `上级：${s.parent_vendor_name}` : "无上级"
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "状态"
                    }), n.jsx("div", {
                        className: "mt-1",
                        children: n.jsx(he, {
                            tone: s.status === "active" ? "ok" : "warn",
                            children: s.status === "active" ? "正常" : "已停用"
                        })
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "邮箱"
                    }), n.jsx("div", {
                        className: "mt-1 font-mono text-[13px]",
                        children: s.email || "—"
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "创建时间"
                    }), n.jsx("div", {
                        className: "mt-1 font-mono text-[13px]",
                        children: ybe(s.created_at)
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "名下账号 / 代理"
                    }), n.jsxs("div", {
                        className: "mt-1 font-mono text-[13px]",
                        children: [s.account_count, " / ", s.proxy_count]
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "消耗"
                    }), n.jsxs("div", {
                        className: "mt-1 font-mono text-[13px]",
                        children: ["今日 ", Kw((u = s.usage) == null ? void 0 : u.today_cost), " · 7d ", Kw((d = s.usage) == null ? void 0 : d.cost_7d), " · 30d ", Kw((h = s.usage) == null ? void 0 : h.cost_30d)]
                    })]
                })]
            }), n.jsx(dx, {
                usage: s.model_usage,
                generatedAt: s.model_usage_generated_at ?? null
            }), n.jsxs("div", {
                className: "rounded border border-[var(--rule)] p-4 space-y-2",
                children: [n.jsx("p", {
                    className: "text-sm",
                    children: "累计创建（含归档，保留创建时归属）"
                }), n.jsx(ck, {
                    counts: s.creation_counts
                })]
            }), n.jsx("div", {
                className: "flex gap-2",
                children: n.jsx(F, {
                    variant: "ghost",
                    onClick: () => r(_4(s.id, t.search)),
                    children: "查看用量"
                })
            })]
        })]
    })
}
const Ww = [{
    value: "day",
    label: "按天"
}, {
    value: "hour",
    label: "按小时"
}, {
    value: "minute",
    label: "按分钟"
}];

function AI(e, t = new Date) {
    const r = new Date(t.getTime() + 288e5).toISOString().slice(0, 10);
    return {
        start: `${new Date(Date.parse(r)-(Number(e)-1)*864e5).toISOString().slice(0,10)}T00:00:00`,
        end: `${r}T23:59:59`
    }
}

function Kp(e) {
    return new Date(Date.parse(e) + 8 * 36e5).toISOString().slice(0, 19)
}

function Cbe(e, t) {
    if (t === "day") return e.slice(0, 10);
    const r = Kp(e).replace("T", " ");
    return t === "hour" ? r.slice(0, 13) + ":00" : r.slice(0, 16)
}
const wbe = [{
        value: "1",
        label: "今日"
    }, {
        value: "7",
        label: "7 天"
    }, {
        value: "30",
        label: "30 天"
    }, {
        value: "all",
        label: "全部"
    }],
    jbe = {
        queued: "排队中",
        running: "查询中",
        succeeded: "查询完成",
        failed: "查询失败",
        cancelled: "已取消"
    },
    ay = e => Number(e) || 0,
    cd = e => ay(e).toLocaleString("zh-CN", {
        maximumFractionDigits: 0
    }),
    Jw = e => `$${ay(e).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`;

