function rW(e, t) {
    if (!e) return "尚未启用";
    const r = new Date(e).getTime();
    if (!Number.isFinite(r)) return "尚未启用";
    const i = r + tW[t] - Date.now();
    if (i <= 0) return "即将重置";
    const a = i / 36e5;
    if (a < 1) return `${Math.max(1,Math.round(i/6e4))} 分钟后重置`;
    if (a < 24) return `${Math.round(a)} 小时后重置`;
    const o = Math.floor(a / 24),
        u = Math.round(a - o * 24);
    return u > 0 ? `${o} 天 ${u} 小时后重置` : `${o} 天后重置`
}

function GB({
    children: e
}) {
    return n.jsx("div", {
        className: "text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
        children: e
    })
}

