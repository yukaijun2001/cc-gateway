export function oP(e: number) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}
export function cP(e: number) {
    return `$${e.toFixed(e>=10?2:4).replace(/\.?0+$/,"")}`
}
export function uP(e: string | null | undefined) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "-" : t.toLocaleString("zh-CN", {
        hour12: !1
    })
}
export function Ure(e: string) {
    return e === "active" || e === "approved" ? "ok" : e === "pending" ? "warn" : e === "disabled" || e === "suspended" ? "mute" : "err"
}
export function zre(e: string) {
    return e === "active" ? "启用" : e === "approved" ? "已批准" : e === "pending" ? "待审核" : e === "disabled" ? "已停用" : e === "suspended" ? "已暂停" : e
}
