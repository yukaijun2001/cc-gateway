function Pee({
    row: e
}) {
    const t = e.stats.rpm ?? 0,
        r = e.stats.tpm ?? 0,
        s = e.stats.concurrent ?? 0,
        i = e.max_rpm ?? 0,
        a = i > 0 && t >= i ? "err" : i > 0 && t / i >= .8 ? "warn" : "ok";
    return n.jsxs("div", {
        className: "grid grid-cols-3 gap-2 text-[11px]",
        children: [n.jsx(U0, {
            label: "RPM",
            value: t.toLocaleString(),
            tone: a,
            sub: i > 0 ? `/${i}` : void 0
        }), n.jsx(U0, {
            label: "TPM",
            value: r >= 1e3 ? `${(r/1e3).toFixed(1)}k` : String(r)
        }), n.jsx(U0, {
            label: "并发",
            value: String(s)
        })]
    })
}

