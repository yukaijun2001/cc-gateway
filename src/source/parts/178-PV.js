function PV({
    size: e = 20,
    className: t = ""
}) {
    return n.jsx("span", {
        className: `inline-flex shrink-0 items-center justify-center ${t}`,
        style: {
            width: e,
            height: e,
            color: eF
        },
        title: "Docker 内置运行时账号",
        role: "img",
        "aria-label": "Docker 内置运行时账号",
        children: n.jsx("svg", {
            viewBox: "0 0 24 24",
            width: e,
            height: e,
            fill: "currentColor",
            "aria-hidden": "true",
            children: n.jsx("path", {
                d: TV
            })
        })
    })
}

