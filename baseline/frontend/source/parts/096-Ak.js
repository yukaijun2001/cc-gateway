function Ak({
    wallet: e,
    onRecharge: t,
    onSubscribe: r,
    compact: s = !1
}) {
    const {
        pool: i,
        quota: a
    } = e, o = i ? ZK(i.expires_at) : null, u = !!(i && o !== null && o < 0), d = !!(i && o !== null && o >= 0 && o <= 3), h = !!i && !u && (i.usable ?? !0), m = h ? "pool" : a ? "quota" : "none", x = !i && !a, g = s ? "p-4" : "p-5";
    return x ? n.jsx("div", {
        className: `border border-[var(--rule)] bg-[var(--surface)] rounded ${g}`,
        children: n.jsxs("div", {
            className: "flex items-center justify-between flex-wrap gap-3",
            children: [n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "font-serif text-[20px] text-[var(--ink)]",
                    children: "尚未开通任何套餐"
                }), n.jsx("div", {
                    className: "text-[12px] text-[var(--ink-3)] mt-1",
                    children: "订阅共享账号或充值个人余额后即可使用"
                })]
            }), n.jsx("button", {
                type: "button",
                onClick: r,
                className: "px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)] rounded-sm",
                children: "去购买 →"
            })]
        })
    }) : n.jsxs("div", {
        className: `border border-[var(--rule)] bg-[var(--surface)] rounded ${g}`,
        children: [n.jsxs("div", {
            className: "grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:gap-5 items-stretch",
            children: [n.jsx(nW, {
                pool: i,
                poolUsable: h,
                poolExpired: u,
                poolExpiringSoon: d,
                compact: s,
                onSubscribe: r
            }), n.jsx(iW, {
                compact: s
            }), n.jsx(aW, {
                quota: a,
                highlight: m === "quota",
                compact: s,
                onRecharge: t
            })]
        }), !s && n.jsx(lW, {
            currentSource: m,
            pool: i,
            quota: a
        })]
    })
}

