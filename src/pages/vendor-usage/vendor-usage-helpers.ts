export const Ww = [{
    value: "day",
    label: "按天"
}, {
    value: "hour",
    label: "按小时"
}, {
    value: "minute",
    label: "按分钟"
}];
export function AI(e: string, t = new Date) {
    const r = new Date(t.getTime() + 288e5).toISOString().slice(0, 10);
    return {
        start: `${new Date(Date.parse(r)-(Number(e)-1)*864e5).toISOString().slice(0,10)}T00:00:00`,
        end: `${r}T23:59:59`
    }
}
export function Kp(e: string) {
    return new Date(Date.parse(e) + 8 * 36e5).toISOString().slice(0, 19)
}
export function Cbe(e: string, t: string) {
    if (t === "day") return e.slice(0, 10);
    const r = Kp(e).replace("T", " ");
    return t === "hour" ? r.slice(0, 13) + ":00" : r.slice(0, 16)
}
export const wbe = [{
        value: "1",
        label: "今日"
    }, {
        value: "7",
        label: "7 天"
    }, {
        value: "30",
        label: "30 天"
    }, {
        value: "all",
        label: "全部"
    }],
    jbe: Record<string,string> = {
        queued: "排队中",
        running: "查询中",
        succeeded: "查询完成",
        failed: "查询失败",
        cancelled: "已取消"
    },
    ay = (e: unknown) => Number(e) || 0,
    cd = (e: unknown) => ay(e).toLocaleString("zh-CN", {
        maximumFractionDigits: 0
    }),
    Jw = (e: unknown) => `$${ay(e).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`;
