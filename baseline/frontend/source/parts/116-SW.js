function SW({
    state: e,
    onClose: t
}) {
    const [r, s] = p.useState(!1);
    if (p.useEffect(() => {
            s(!1)
        }, [e]), !e) return null;
    const i = async () => {
        try {
            await Tf(e.token), s(!0), setTimeout(() => s(!1), 1800)
        } catch {}
    };
    return n.jsxs(ir, {
        open: !0,
        title: e.title,
        onClose: t,
        footer: n.jsx(F, {
            variant: "primary",
            onClick: t,
            children: "我已保存"
        }),
        children: [n.jsx("p", {
            className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), n.jsxs("div", {
            className: "mt-4 relative bg-[var(--surface-2)] border border-[var(--rule)] rounded p-3",
            children: [n.jsx("pre", {
                className: "font-mono text-[11px] text-[var(--ink)] break-all whitespace-pre-wrap leading-relaxed pr-14 select-all m-0",
                children: e.token
            }), n.jsx("button", {
                onClick: i,
                className: "absolute top-2 right-2 px-2 py-1 text-[10px] font-mono uppercase tracking-wider border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)] rounded",
                children: r ? "已复制" : "复制"
            })]
        }), n.jsx("p", {
            className: "mt-3 text-[11px] text-[var(--ink-3)]",
            children: "关闭后将无法再次查看此 Token，请立即保存。"
        })]
    })
}

