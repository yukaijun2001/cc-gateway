function xJ({
    series: e,
    granularity: t,
    height: r = 260
}) {
    const {
        xAxis: s,
        multiSeries: i
    } = p.useMemo(() => {
        const o = [...new Set(e.map(h => String(h.t)))].sort(),
            u = new Map;
        for (const h of e) {
            const m = String(h.t);
            u.has(h.label) || u.set(h.label, new Map), u.get(h.label).set(m, Number(h.v) || 0)
        }
        const d = [...u.entries()].map(([h, m]) => ({
            label: h,
            color: mJ(h),
            points: o.map(x => m.get(x) ?? 0)
        }));
        return {
            xAxis: o,
            multiSeries: d
        }
    }, [e]);
    return s.length === 0 || i.length === 0 ? n.jsx("div", {
        className: "border border-[var(--rule)] p-8 text-center text-[12px] text-[var(--ink-3)]",
        children: "暂无数据"
    }) : n.jsx(xf, {
        series: i,
        xLabels: s,
        height: r,
        formatX: a => pJ(a, t)
    })
}

