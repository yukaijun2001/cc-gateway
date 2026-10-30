function Su({
    id: e,
    name: t,
    color: r
}) {
    if (!e) return n.jsx("span", {
        className: "inline-block px-2 py-[2px] rounded text-[11px] font-mono whitespace-nowrap bg-[var(--mute-bg)] text-[var(--ink-2)]",
        children: "共享池"
    });
    const s = t ?? e.slice(0, 6),
        i = S9({
            color: r,
            name: s
        });
    return n.jsx("span", {
        className: "inline-block px-2 py-[2px] rounded text-[11px] font-mono whitespace-nowrap",
        style: {
            background: i.bg,
            color: i.fg
        },
        title: s,
        children: s
    })
}

function tj({
    children: e,
    className: t = ""
}) {
    return n.jsx("span", {
        className: `inline-block px-1.5 py-[1px] rounded-[3px] text-[10px] font-mono bg-[var(--mute-bg)] text-[var(--ink-2)] ${t}`,
        children: e
    })
}

