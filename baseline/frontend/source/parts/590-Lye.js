function Lye(e, t, r) {
    const {
        active: s,
        payload: i,
        label: a
    } = e;
    return !s || !i || i.length === 0 ? null : n.jsxs("div", {
        style: {
            background: "var(--surface)",
            border: "1px solid var(--rule)",
            borderRadius: 4,
            padding: "6px 8px",
            color: "var(--ink)",
            fontSize: 11,
            fontFamily: "var(--font-mono, monospace)"
        },
        children: [n.jsx("div", {
            style: {
                color: "var(--ink-3)",
                marginBottom: 2
            },
            children: Uz(Number(a))
        }), t.map(o => {
            const u = i.find(d => d.dataKey === o.key);
            return u ? n.jsxs("div", {
                style: {
                    color: o.color
                },
                children: [o.label, ": ", r(Number(u.value))]
            }, o.key) : null
        })]
    })
}

