function EZ({
    accountId: e
}) {
    const [t, r] = p.useState(!1), [s, i] = p.useState(!1), [a, o] = p.useState(null), u = p.useCallback(async () => {
        if (window.confirm(`确认重启该账号的容器？

容器会被销毁并按当前配置重建：全部会话中断重来，容器 env（机器码、控制台开关等）随之刷新。
重建在后台进行，可能需要几分钟。`)) {
            i(!0), o(null);
            try {
                await JV(e), o({
                    tone: "ok",
                    text: "已提交重建，容器在后台重启中；可打开控制台观察会话恢复。"
                })
            } catch (d) {
                o({
                    tone: "err",
                    text: d instanceof Error ? d.message : String(d)
                })
            } finally {
                i(!1)
            }
        }
    }, [e]);
    return n.jsxs("div", {
        className: "border-t border-[var(--rule)] pt-4",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2",
            children: [n.jsx(F, {
                variant: "default",
                size: "sm",
                onClick: () => r(!0),
                children: "打开容器控制台"
            }), n.jsx(F, {
                variant: "default",
                size: "sm",
                disabled: s,
                onClick: () => void u(),
                children: s ? "提交中…" : "重启容器"
            })]
        }), a && n.jsx("div", {
            className: `text-[11px] mt-2 leading-relaxed ${a.tone==="ok"?"text-[var(--ink-3)]":"text-[var(--err)]"}`,
            children: a.text
        }), n.jsx(ir, {
            open: t,
            title: "容器控制台",
            size: "full",
            onClose: () => r(!1),
            children: n.jsx(NZ, {
                accountId: e
            })
        })]
    })
}

function WF(e) {
    return e.open ? n.jsx(DZ, {
        ...e
    }) : null
}

