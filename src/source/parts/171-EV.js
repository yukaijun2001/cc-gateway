function EV({
    authKind: e,
    fieldId: t
}) {
    const [r, s] = p.useState(!1);
    if (e !== "oauth" || !YB[t]) return null;
    const i = YB[t];
    return n.jsxs("span", {
        className: "relative inline-flex",
        children: [n.jsx("button", {
            type: "button",
            className: "ml-1 text-[var(--warn)] cursor-help bg-transparent border-0 p-0 leading-none",
            title: i,
            onClick: a => {
                a.preventDefault(), s(o => !o)
            },
            "aria-label": "show warning",
            children: "⚠"
        }), r && n.jsx("span", {
            className: "absolute left-0 top-[1.4em] z-50 max-w-[420px] w-[max-content] bg-[var(--bg)] border border-[var(--warn)] text-[var(--ink)] text-[11px] leading-relaxed p-2 rounded shadow-lg whitespace-normal",
            onClick: () => s(!1),
            children: i
        })]
    })
}

