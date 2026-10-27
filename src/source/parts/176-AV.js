function AV({
    provider: e,
    size: t = 24,
    className: r = ""
}) {
    const s = Z4[e];
    return n.jsx("span", {
        className: `inline-flex shrink-0 items-center justify-center ${r}`,
        style: {
            width: t,
            height: t,
            color: s.logoColor
        },
        title: `${s.label} 账号`,
        role: "img",
        "aria-label": `${s.label} 账号`,
        children: n.jsx("svg", {
            viewBox: "0 0 24 24",
            width: t,
            height: t,
            fill: "currentColor",
            "aria-hidden": "true",
            children: n.jsx("path", {
                fillRule: s.fillRule,
                clipRule: s.fillRule,
                d: s.path
            })
        })
    })
}

