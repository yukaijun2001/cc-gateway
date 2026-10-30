function Kte() {
    const [e, t] = p.useState([]), [r, s] = p.useState([]), [i, a] = p.useState(0), [o, u] = p.useState(1), [d, h] = p.useState(""), [m, x] = p.useState(!0), [g, B] = p.useState(null), _ = p.useCallback(async () => {
        x(!0);
        try {
            const y = new URLSearchParams({
                expand: "clients",
                page: String(o),
                limit: String(GT)
            });
            d.trim() && y.set("search", d.trim());
            const [j, k] = await Promise.all([Q(`/admin/users?${y.toString()}`), Q("/admin/groups")]);
            t(j.users ?? []), a(j.total ?? 0), s(k.items ?? [])
        } catch (y) {
            B({
                message: y instanceof Error ? y.message : "加载失败",
                tone: "err"
            }), t([])
        } finally {
            x(!1)
        }
    }, [o, d]);
    p.useEffect(() => {
        _()
    }, [_]), p.useEffect(() => {
        u(1)
    }, [d]);
    const b = Math.max(1, Math.ceil(i / GT));
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "用户与客户端"
            }), n.jsxs("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: ["管理账号状态、角色与 client 分组 · 共 ", i, " 个用户"]
            })]
        }), n.jsx(Ga, {
            children: n.jsx(te, {
                label: "搜索",
                children: n.jsx(ge, {
                    value: d,
                    onChange: y => h(y.target.value),
                    placeholder: "邮箱或用户名…",
                    className: "w-[240px]"
                })
            })
        }), n.jsx("div", {
            className: "border border-[var(--rule)] rounded bg-[var(--surface)] overflow-x-auto",
            children: n.jsxs("table", {
                className: "w-full border-collapse text-[12px] min-w-[720px]",
                children: [n.jsx("thead", {
                    children: n.jsxs("tr", {
                        className: "border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: [n.jsx("th", {
                            className: "px-3 py-2",
                            children: "邮箱"
                        }), n.jsx("th", {
                            className: "px-3 py-2",
                            children: "用户名"
                        }), n.jsx("th", {
                            className: "px-3 py-2",
                            children: "角色"
                        }), n.jsx("th", {
                            className: "px-3 py-2",
                            children: "状态"
                        }), n.jsx("th", {
                            className: "px-3 py-2",
                            children: "Clients"
                        }), n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "操作"
                        })]
                    })
                }), n.jsxs("tbody", {
                    children: [e.map(y => n.jsx(zte, {
                        user: y,
                        groups: r,
                        onChange: _,
                        onError: j => B({
                            message: j,
                            tone: "err"
                        })
                    }, y.id)), e.length === 0 && !m && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "px-3 py-8 text-center text-[var(--ink-3)]",
                            children: "没有用户。"
                        })
                    }), e.length === 0 && m && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "px-3 py-8 text-center text-[var(--ink-3)]",
                            children: "加载中…"
                        })
                    })]
                })]
            })
        }), b > 1 && n.jsxs("div", {
            className: "flex items-center justify-center gap-3",
            children: [n.jsx(F, {
                size: "sm",
                variant: "default",
                disabled: o <= 1 || m,
                onClick: () => u(y => Math.max(1, y - 1)),
                children: "上一页"
            }), n.jsxs("span", {
                className: "text-[12px] text-[var(--ink-3)] tabular-nums",
                children: [o, " / ", b]
            }), n.jsx(F, {
                size: "sm",
                variant: "default",
                disabled: o >= b || m,
                onClick: () => u(y => Math.min(b, y + 1)),
                children: "下一页"
            })]
        }), n.jsx(qte, {
            toast: g,
            onClose: () => B(null)
        })]
    })
}
const qT = {
    name: "",
    type: "quota",
    subtype: "monthly",
    price: "0",
    currency: "CNY",
    quota_amount: "0",
    duration_days: 30,
    max_concurrent: 1,
    sort_order: 0,
    description: "",
    features: "",
    enabled: !0,
    recommended: !1,
    limit_5h_usd: "",
    limit_1d_usd: "",
    limit_7d_usd: "",
    limit_30d_usd: ""
};

function qv(e) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isFinite(r) || r === 0 ? null : r
}

function Kv(e) {
    if (e == null || e === "") return "不限";
    const t = typeof e == "number" ? e : Number(e);
    if (!Number.isFinite(t) || t === 0) return "不限";
    const r = Math.abs(t),
        s = r >= 1 ? 2 : r >= .01 ? 4 : 6;
    return `$${t.toFixed(s).replace(/\.?0+$/,"")}`
}

function Wv(e) {
    if (e == null || e === "") return "";
    const t = typeof e == "number" ? e : Number(e);
    return !Number.isFinite(t) || t === 0 ? "" : String(Number(t.toFixed(6)))
}

