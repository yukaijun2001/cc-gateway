function jne({
    onToast: e
}) {
    const [t, r] = p.useState(!1), [s, i] = p.useState(null), [a, o] = p.useState(!1), [u, d] = p.useState(!1);
    p.useEffect(() => {
        let m = !0;
        return Q("/admin/settings").then(x => {
            var B;
            if (!m) return;
            const g = ((B = x.find(_ => _.key === wP)) == null ? void 0 : B.value) === "true";
            r(g), i(g)
        }).catch(() => {
            m && d(!0)
        }), () => {
            m = !1
        }
    }, []);
    async function h() {
        o(!0);
        try {
            const m = await Q(`/admin/settings/${wP}`, {
                method: "PUT",
                body: JSON.stringify({
                    value: t
                })
            });
            i(m.value === "true"), r(m.value === "true"), e({
                message: "代理自动切换设置已保存",
                tone: "ok"
            })
        } catch {
            e({
                message: "保存失败，请重试",
                tone: "err"
            })
        } finally {
            o(!1)
        }
    }
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            children: [n.jsx("h2", {
                className: "font-serif text-[18px] text-[var(--ink)]",
                children: "代理认证失败自动切换"
            }), n.jsx("p", {
                className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                children: "后台确认代理出现 HTTP 407 或 SOCKS 认证失败时，为绑定账号切换到有使用权限、未满额且检测通过的代理。 账号认证失效不会触发切换；没有可用代理时保留原绑定，等待恢复。"
            })]
        }), n.jsxs("div", {
            className: "border border-[var(--rule)] rounded p-4 flex flex-wrap items-center gap-4",
            children: [n.jsx(bt, {
                label: "开启自动切换",
                checked: t,
                onChange: m => r(m.target.checked),
                disabled: a || s === null
            }), n.jsxs("span", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: [u ? "读取失败，请刷新页面" : s === null ? "读取中…" : `当前：${s?"已开启":"已关闭"}`, s !== null && " · 同一账号两次自动切换至少间隔 10 分钟"]
            }), n.jsx(F, {
                variant: "primary",
                disabled: a || s === null || s === t,
                onClick: h,
                children: a ? "保存中…" : "保存"
            })]
        }), n.jsx("p", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "关闭后停止自动更换绑定。代理冷却结束后仍会自动检测，检测通过即恢复使用；此检测不依赖主动刷新开关。"
        })]
    })
}
const jP = ["low", "medium", "high", "xhigh", "max"];

