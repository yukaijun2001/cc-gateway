function DZ({
    open: e,
    mode: t,
    accountName: r,
    accountCount: s = 1,
    disabledCount: i = 0,
    busy: a = !1,
    onClose: o,
    onConfirm: u
}) {
    const [d, h] = p.useState(!1), [m, x] = p.useState(!1), g = t === "bulk" && i > 0 && !m, B = t === "single" ? "刷新 OAuth Token" : "批量刷新 OAuth Token";
    return n.jsx(ir, {
        open: e,
        title: B,
        onClose: () => {
            a || o()
        },
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                onClick: o,
                disabled: a,
                children: "取消"
            }), n.jsx(F, {
                variant: d ? "danger" : "primary",
                onClick: () => u({
                    force: d,
                    includeDisabled: m
                }),
                disabled: a || g,
                children: a ? "提交中…" : d ? "强制刷新" : "开始刷新"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4 text-[12px] text-[var(--ink-2)]",
            children: [n.jsx("p", {
                children: t === "single" ? n.jsxs(n.Fragment, {
                    children: ["将刷新账号「", r ?? "-", "」的 OAuth 凭证。"]
                }) : n.jsxs(n.Fragment, {
                    children: ["将为选中的 ", s, " 个 OAuth 账号创建刷新任务，服务端并发度为 3。"]
                })
            }), n.jsxs("div", {
                className: "rounded border border-[var(--rule)] bg-[var(--surface)] p-3",
                children: [n.jsx(bi, {
                    checked: d,
                    onChange: _ => h(_.target.checked),
                    disabled: a,
                    label: "强制刷新"
                }), n.jsx("div", {
                    className: "mt-2 text-[11px] leading-5 text-[var(--ink-3)]",
                    children: d ? "不复用数据库中尚未过期的 access token；等待刷新锁并始终向上游换取新 token。" : "发生并发刷新或 token 轮换冲突时，允许复用数据库中仍有效的 access token。"
                })]
            }), d && n.jsx("div", {
                className: "rounded border border-[var(--warn)] bg-[var(--warn)]/10 px-3 py-2 text-[11px] leading-5 text-[var(--warn)]",
                children: "如果 refresh token 已失效或账号被上游限制，强制刷新会直接暴露该错误，账号也可能被停用。"
            }), t === "bulk" && i > 0 && n.jsxs("div", {
                className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-2",
                children: [n.jsx(bt, {
                    checked: m,
                    onChange: _ => x(_.target.checked),
                    disabled: a,
                    label: `包含 ${i} 个已停用账号`
                }), n.jsx("div", {
                    className: "mt-1.5 text-[11px] text-[var(--ink-3)]",
                    children: "为避免误操作，需要勾选后才能开始本次批量刷新。"
                })]
            })]
        })
    })
}

