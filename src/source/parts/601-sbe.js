function sbe({
    containers: e
}) {
    const t = e.map(r => ({
        ...r,
        id: r.id
    }));
    return n.jsx(Sr, {
        rows: t,
        columns: nbe,
        emptyLabel: "没有发现容器"
    })
}

function gB(e, t) {
    return e.reduce((r, s) => r + (s[t] || 0), 0)
}

function Dp(e, t) {
    return e.reduce((r, s) => Math.max(r, s[t] || 0), 0)
}

