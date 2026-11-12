import {RV} from './account-support-helpers.ts';
import {accountUsageColor as tF} from './account-display-helpers.ts';
import type {AccountUsageDialProps,AccountDetailValueProps,AccountNoticeProps} from './account-support-types.ts';
export function AccountUsageDial({
    label: e,
    percentage: t,
    color: r,
    resetIn: s,
    emptyLabel: i = "暂无用量数据"
}: AccountUsageDialProps) {
    const a = RV(t, s, i),
        o = 2 * Math.PI * 34,
        u = o - a.percentage / 100 * o,
        d = tF(a.percentage, r);
    return <div className={"text-center p-3 bg-[var(--mute-bg)] rounded-lg"}>{<svg width={"84"} height={"84"} viewBox={"0 0 84 84"} className={"mx-auto"}>{<circle cx={"42"} cy={"42"} r={"34"} fill={"none"} stroke={"var(--rule)"} strokeWidth={"7"} />}{a.available && <circle cx={"42"} cy={"42"} r={"34"} fill={"none"} stroke={d} strokeWidth={"7"} strokeLinecap={"round"} strokeDasharray={o} strokeDashoffset={u} transform={"rotate(-90 42 42)"} />}{<text x={"42"} y={"40"} textAnchor={"middle"} dominantBaseline={"middle"} fontSize={"17"} fontWeight={"700"} fill={"var(--ink)"}>{a.valueLabel}</text>}{<text x={"42"} y={"55"} textAnchor={"middle"} fontSize={"9"} fill={"var(--ink-3)"}>{e}</text>}</svg>}{<div className={"text-[12px] text-[var(--ink-3)] mt-1"}>{a.caption}</div>}</div>
}
export function AccountDetailValue({
    label: e,
    value: t
}: AccountDetailValueProps) {
    return <div className={"flex items-center justify-between text-[13px]"}>{<span className={"text-[var(--ink-3)]"}>{e}</span>}{<span className={"tabular-nums font-medium text-[var(--ink)]"}>{t}</span>}</div>
}
export function AccountDetailStatistic({
    label: e,
    value: t
}: AccountDetailValueProps) {
    return <div className={"text-center"}>{<div className={"text-[12.5px] text-[var(--ink-3)] font-medium"}>{e}</div>}{<div className={"mt-1 text-[22px] font-semibold tracking-tight text-[var(--ink)] tabular-nums"}>{t}</div>}</div>
}
export function AccountNotice({
    notice: e,
    onClose: t
}: AccountNoticeProps) {
    return e ? <div className={"flex items-center gap-3 border px-3 py-2.5 rounded text-[13px]"} style={{
            borderColor: e.tone === "err" ? "var(--err)" : "var(--ok)",
            color: e.tone === "err" ? "var(--err)" : "var(--ok)"
        }}>{<span className={"min-w-0 flex-1 break-all"}>{e.message}</span>}{<button onClick={t} className={"shrink-0 text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div> : null
}
