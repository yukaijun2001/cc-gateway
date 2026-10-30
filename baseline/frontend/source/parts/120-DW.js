function DW(e) {
    switch ((e ?? "").toUpperCase()) {
        case "USD":
            return "$ ";
        case "EUR":
            return "€ ";
        case "GBP":
            return "£ ";
        case "JPY":
            return "¥ ";
        case "CNY":
        case "RMB":
        case "":
            return "¥ ";
        default:
            return `${e} `
    }
}

function Pp(e, t) {
    return `${DW(t)}${Number(e??0).toFixed(2)}`
}

function o0(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    })
}

function OW(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })
}

function AW(e) {
    return e === "quota" ? "额度" : e === "pool" ? "订阅" : e
}

function TW(e) {
    return e === "quota"
}

function PW(e) {
    return e === "paid" ? "ok" : e === "pending" ? "warn" : e === "failed" ? "err" : "mute"
}

function MW(e) {
    return e === "paid" ? "已支付" : e === "pending" ? "待支付" : e === "failed" ? "失败" : e || "-"
}

function LW(e) {
    return e === "active" ? "进行中" : e === "pending" ? "待支付" : e === "cancelled" ? "已取消" : e === "merged" ? "已合并" : e
}

function RW(e) {
    return e === "active" ? "ok" : e === "pending" ? "warn" : e === "merged" ? "info" : "mute"
}

