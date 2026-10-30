function p6({
    groups: e,
    selected: t,
    onToggle: r
}) {
    return e.length === 0 ? null : n.jsx(te, {
        label: "分组",
        children: n.jsx("div", {
            className: "flex flex-wrap gap-2",
            children: e.map(s => n.jsx(bt, {
                label: s.name,
                checked: t.includes(s.id),
                onChange: i => r(s.id, i.target.checked)
            }, s.id))
        })
    })
}

