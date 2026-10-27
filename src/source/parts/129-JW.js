function JW() {
    var _, b;
    const [e, t] = p.useState([]), [r, s] = p.useState([]), [i, a] = p.useState(u0), [o, u] = p.useState(!0), d = ai();
    p.useEffect(() => {
        Promise.all([Q("/plans").catch(() => []), Q("/subscription").catch(() => []), Q("/me/dashboard?window=7d").catch(() => ({
            wallet: u0
        }))]).then(([y, j, k]) => {
            t(Array.isArray(y) ? y : []), Array.isArray(j) ? s(j) : s(j ? [j] : []), a((k == null ? void 0 : k.wallet) ?? u0)
        }).finally(() => u(!1))
    }, []);
    const h = y => {
        const j = e.find(k => k.name === y.plan_name && k.type === y.plan_type);
        j && d(`/checkout/${j.id}`)
    };
    if (o) return n.jsx("div", {
        className: "flex items-center justify-center h-64",
        children: n.jsx("div", {
            className: "text-[13px] font-mono text-[var(--ink-3)]",
            children: "loading …"
        })
    });
    const m = e.filter(y => y.type === "quota"),
        x = e.filter(y => y.type === "pool"),
        g = (_ = x.find(y => y.recommended)) == null ? void 0 : _.id,
        B = (b = m.find(y => y.recommended)) == null ? void 0 : b.id;
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-8",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "套餐方案"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--ink-3)] mt-1",
                children: "选择适合的套餐, 立即开始使用"
            })]
        }), n.jsx(qW, {}), n.jsx(Ak, {
            wallet: i,
            onRecharge: () => {
                const y = r.find(k => k.plan_type === "quota" && k.status === "active");
                if (y) {
                    h(y);
                    return
                }
                const j = document.getElementById("quota-plans");
                j == null || j.scrollIntoView({
                    behavior: "smooth"
                })
            },
            onSubscribe: () => {
                const y = r.find(k => k.plan_type === "pool" && k.status === "active");
                if (y) {
                    h(y);
                    return
                }
                const j = document.getElementById("pool-plans");
                j == null || j.scrollIntoView({
                    behavior: "smooth"
                })
            }
        }), x.length > 0 && n.jsxs("section", {
            id: "pool-plans",
            className: "space-y-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between border-b border-[var(--rule)] pb-2",
                children: [n.jsxs("div", {
                    children: [n.jsx(qB, {
                        children: "订阅"
                    }), n.jsx("h2", {
                        className: "text-[18px] font-serif text-[var(--ink)] mt-0.5",
                        children: "共享账号 · 4 窗口额度"
                    })]
                }), n.jsxs("span", {
                    className: "text-[11px] font-mono text-[var(--ink-3)]",
                    children: [x.length, " 个套餐"]
                })]
            }), n.jsx("div", {
                className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
                children: x.map(y => n.jsx(WW, {
                    plan: y,
                    recommended: y.id === g,
                    onBuy: () => d(`/checkout/${y.id}`)
                }, y.id))
            })]
        }), m.length > 0 && n.jsxs("section", {
            id: "quota-plans",
            className: "space-y-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between border-b border-[var(--rule)] pb-2",
                children: [n.jsxs("div", {
                    children: [n.jsx(qB, {
                        children: "按量"
                    }), n.jsx("h2", {
                        className: "text-[18px] font-serif text-[var(--ink)] mt-0.5",
                        children: "充额度 · 按使用扣费"
                    })]
                }), n.jsxs("span", {
                    className: "text-[11px] font-mono text-[var(--ink-3)]",
                    children: [m.length, " 个套餐"]
                })]
            }), n.jsx("div", {
                className: "flex gap-4 overflow-x-auto pb-2",
                children: m.map(y => n.jsx(KW, {
                    plan: y,
                    recommended: y.id === B,
                    onBuy: () => d(`/checkout/${y.id}`)
                }, y.id))
            })]
        }), e.length === 0 && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-16 text-center",
            children: n.jsx("div", {
                className: "text-[13px] font-mono text-[var(--ink-3)]",
                children: "暂无可用套餐"
            })
        })]
    })
}
const kh = "rounded-[14px] bg-card shadow-[var(--shadow-elev)]",
    VW = {
        new_pool: {
            text: "新开订阅",
            tone: "bg-[color-mix(in_oklch,var(--color-blue)_10%,transparent)] text-[var(--color-blue)]"
        },
        renew_pool: {
            text: "续期",
            tone: "bg-[color-mix(in_oklch,var(--color-green)_10%,transparent)] text-[var(--color-green)]"
        },
        upgrade_pool: {
            text: "升级 / 切换",
            tone: "bg-[color-mix(in_oklch,var(--color-purple)_10%,transparent)] text-[var(--color-purple)]"
        },
        downgrade_pool: {
            text: "降级",
            tone: "bg-[color-mix(in_oklch,var(--color-orange)_10%,transparent)] text-[var(--color-orange)]"
        },
        new_quota: {
            text: "新开额度",
            tone: "bg-[color-mix(in_oklch,var(--color-blue)_10%,transparent)] text-[var(--color-blue)]"
        },
        merge_quota: {
            text: "追加额度",
            tone: "bg-[color-mix(in_oklch,var(--color-green)_10%,transparent)] text-[var(--color-green)]"
        }
    },
    YW = {
        pool: "订阅",
        quota: "按量"
    };

function ro(e) {
    return Number.isFinite(e) ? e.toFixed(2) : "0.00"
}

function XW(e, t) {
    return `${e==="CNY"?"¥":e==="USD"?"$":""}${ro(t)}`
}

function QW(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString("zh-CN")
}

