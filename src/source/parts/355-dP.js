function dP({
    rows: e,
    labelHeader: t,
    emptyLabel: r
}) {
    const s = e.reduce((o, u) => Math.max(o, u.n), 0) || 1,
        i = [{
            key: "label",
            header: t,
            render: o => n.jsx("span", {
                className: "font-mono text-[11px] truncate inline-block max-w-[240px] align-middle",
                children: o.label
            })
        }, {
            key: "bar",
            header: "",
            render: o => n.jsx("div", {
                className: "w-full bg-[var(--rule-2)] h-2 rounded-[2px] overflow-hidden",
                children: n.jsx("div", {
                    className: "h-full bg-[var(--ink)]",
                    style: {
                        width: `${Math.max(2,o.n/s*100)}%`
                    }
                })
            }),
            style: {
                width: "60%"
            }
        }, {
            key: "n",
            header: "次数",
            render: o => n.jsx("span", {
                className: "font-mono text-[11px] tabular-nums",
                children: ha(o.n)
            }),
            style: {
                width: "80px"
            },
            className: "text-right"
        }],
        a = e.map((o, u) => ({
            ...o,
            id: `${o.label}-${u}`
        }));
    return n.jsx(Sr, {
        rows: a,
        columns: i,
        emptyLabel: r
    })
}

function Kre() {
    const e = Or(t => t.user);
    return n.jsx(Wre, {}, `${e==null?void 0:e.id}:${e==null?void 0:e.role}:${e==null?void 0:e.vendor_role}`)
}

