function vn({
    label: e,
    checked: t,
    onChange: r,
    authKind: s,
    fieldId: i,
    disabled: a,
    reason: o
}) {
    return n.jsxs("div", {
        className: "flex items-center gap-1",
        children: [n.jsx(bt, {
            label: e,
            checked: t,
            onChange: u => r(u.target.checked),
            disabled: a
        }), n.jsx(EV, {
            authKind: s,
            fieldId: i
        }), a && o && n.jsx("span", {
            className: "text-[10px] text-[var(--ink-3)] ml-1",
            children: o
        })]
    })
}

