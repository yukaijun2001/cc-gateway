function d3() {
    return n.jsx("svg", {
        viewBox: "0 0 12 12",
        className: "pointer-events-none absolute left-0 bottom-0 z-[1] h-3 w-3",
        style: {
            color: eF
        },
        "aria-hidden": "true",
        children: n.jsx("path", {
            d: "M0 0v12h12L0 0z",
            fill: "currentColor"
        })
    })
}

function fo(e) {
    if (!e) return "从未使用";
    const t = Date.now() - new Date(e).getTime(),
        r = Math.floor(t / 6e4);
    if (r < 1) return "刚刚";
    if (r < 60) return `${r}分钟前`;
    const s = Math.floor(r / 60);
    return s < 24 ? `${s}小时前` : `${Math.floor(s/24)}天前`
}

function MV(e) {
    if (!e) return "-";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "-";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0");
    return `${r}-${s}-${i}`
}

function Zp(e) {
    if (!e) return "-";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "-";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0"),
        a = String(t.getHours()).padStart(2, "0"),
        o = String(t.getMinutes()).padStart(2, "0");
    return `${r}-${s}-${i} ${a}:${o}`
}

function fd(e) {
    if (!e) return "";
    const t = new Date(e).getTime() - Date.now();
    if (t <= 0) return "已重置";
    const r = Math.floor(t / 36e5),
        s = Math.floor(t % 36e5 / 6e4);
    return r >= 24 ? `${Math.floor(r/24)}天${r%24}时后重置` : r > 0 ? `${r}时${s}分后重置` : `${s}分钟后重置`
}

function Lk(e) {
    const t = Math.max(0, Math.floor(e ?? 0));
    if (t <= 0) return "0秒";
    const r = Math.floor(t / 60),
        s = t % 60;
    if (r <= 0) return `${s}秒`;
    if (r < 60) return s > 0 ? `${r}分${s}秒` : `${r}分`;
    const i = Math.floor(r / 60),
        a = r % 60;
    return a > 0 ? `${i}时${a}分` : `${i}时`
}

function vu(e) {
    return !e || e.utilization === null || e.utilization === void 0 ? 0 : Math.min(100, Math.max(0, e.utilization))
}

