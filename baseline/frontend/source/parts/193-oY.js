function oY({
    accountId: e,
    session: t,
    name: r,
    value: s
}) {
    const {
        text: i,
        error: a,
        pending: o,
        len: u
    } = lY(e, t, r, s), [d, h] = p.useState("idle"), m = p.useRef(null);
    p.useEffect(() => () => {
        m.current !== null && window.clearTimeout(m.current)
    }, []);
    const x = p.useCallback(async () => {
        if (i !== null) {
            try {
                await Tf(i), h("ok")
            } catch {
                h("fail")
            }
            m.current !== null && window.clearTimeout(m.current), m.current = window.setTimeout(() => h("idle"), 1500)
        }
    }, [i]);
    return n.jsxs("div", {
        className: "mb-2",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2 mb-1",
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] flex-1 truncate",
                children: r
            }), n.jsx("button", {
                type: "button",
                onClick: () => void x(),
                disabled: i === null,
                className: "font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)] hover:text-[var(--ink-2)] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors",
                children: d === "ok" ? "已复制" : d === "fail" ? "失败" : "复制"
            })]
        }), a !== null && n.jsxs("div", {
            className: "text-[11px] text-[var(--err)]",
            children: ["取内容失败：", a]
        }), a === null && o && n.jsxs("div", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: ["载入中…", u != null && ` (${u}B)`]
        }), a === null && !o && i === null && n.jsx("span", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "—"
        }), a === null && !o && i !== null && n.jsx("pre", {
            className: "text-[10px] leading-relaxed whitespace-pre-wrap break-all max-h-[45vh] overflow-auto bg-[var(--mute-bg)] rounded p-2 text-[var(--ink-2)]",
            children: i
        })]
    })
}

