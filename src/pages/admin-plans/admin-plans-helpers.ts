import type {PlanDraft} from './admin-plans-types.ts';
export const qT: PlanDraft = {
    name: "",
    type: "quota",
    subtype: "monthly",
    price: "0",
    currency: "CNY",
    quota_amount: "0",
    duration_days: 30,
    max_concurrent: 1,
    sort_order: 0,
    description: "",
    features: "",
    enabled: !0,
    recommended: !1,
    limit_5h_usd: "",
    limit_1d_usd: "",
    limit_7d_usd: "",
    limit_30d_usd: ""
};
export function qv(e: string) {
    const t = e.trim();
    if (t === "") return null;
    const r = Number(t);
    return !Number.isFinite(r) || r === 0 ? null : r
}
export function Kv(e: unknown) {
    if (e == null || e === "") return "不限";
    const t = typeof e == "number" ? e : Number(e);
    if (!Number.isFinite(t) || t === 0) return "不限";
    const r = Math.abs(t),
        s = r >= 1 ? 2 : r >= .01 ? 4 : 6;
    return `$${t.toFixed(s).replace(/\.?0+$/,"")}`
}
export function Wv(e: unknown) {
    if (e == null || e === "") return "";
    const t = typeof e == "number" ? e : Number(e);
    return !Number.isFinite(t) || t === 0 ? "" : String(Number(t.toFixed(6)))
}
export function Vte(e: string) {
    return e === "active" ? "ok" : e === "pending" ? "warn" : e === "cancelled" ? "mute" : "err"
}
export const Xte = [{
    value: "plans",
    label: "套餐"
}, {
    value: "pricing",
    label: "模型定价"
}, {
    value: "subs",
    label: "订阅"
}];
