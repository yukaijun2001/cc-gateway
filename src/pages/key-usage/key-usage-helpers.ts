import type {Translate} from '../../locale/locale.tsx';
import type {UsageRange,UsageMetric,UsageWindow,UsagePricing,UsageLog} from '../usage/usage-types.ts';
import {vf} from '../usage/usage-helpers.ts';
import type {KeyUsageQuery,KeyUsageTimeFilter,KeyUsageTimelineQuery,KeyUsageLogsQuery} from './key-usage-types.ts';
export const j4 = "__unlimited__";
export function S4(e: unknown) {
    return typeof e != "number" || !isFinite(e) ? "$0.0000" : "$" + e.toFixed(4)
}
export function bA(e: unknown) {
    return typeof e != "number" || !isFinite(e) ? "0" : Math.round(e).toLocaleString("en-US")
}
export function FK(e: unknown) {
    return e == null ? j4 : S4(e)
}
export function $K(e: unknown) {
    if (e && typeof e == "object" && "retry_after" in e) {
        const t = e.retry_after;
        if (typeof t == "number" && isFinite(t) && t >= 0) return Math.floor(t)
    }
    return 0
}
export function CA(e: string) {
    return new Date(new Date(e).getTime() + 1e3).toISOString()
}
export function k4(e: UsageRange, t: string, r: string): KeyUsageTimeFilter {
    const s = vf(t),
        i = vf(r);
    if (s && i) {
        const a = new Date(s).getTime(),
            o = new Date(i).getTime(),
            u = a <= o ? s : i,
            d = a <= o ? i : s;
        return {
            since: u,
            until: CA(d)
        }
    }
    return s ? {
        created_at: s
    } : i ? {
        since: e.since.toISOString(),
        until: CA(i)
    } : {
        since: e.since.toISOString(),
        until: e.until.toISOString()
    }
}
export function HK(e: KeyUsageQuery): KeyUsageTimelineQuery {
    const t: KeyUsageTimelineQuery = {
        token: e.token,
        granularity: e.range.granularity,
        ...k4(e.range, e.timeSearch, e.timeSearchEnd ?? "")
    };
    return e.model && (t.model = e.model), t
}
export function UK(e: KeyUsageQuery): KeyUsageLogsQuery {
    const t: KeyUsageLogsQuery = {
        token: e.token,
        limit: 50,
        ...k4(e.range, e.timeSearch, e.timeSearchEnd ?? "")
    };
    return e.model && (t.model = e.model), e.cursor && (t.cursor_at = e.cursor.createdAt, t.cursor_id = e.cursor.id), t
}
export const zK = (e: Translate): {value: UsageMetric;label: string}[] => [{
        value: "count",
        label: e("keyUsage.metricRequests")
    }, {
        value: "tokens",
        label: e("keyUsage.metricTokens")
    }],
    GK: {value: UsageWindow;label: string}[] = [{
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }, {
        value: "30d",
        label: "30 天"
    }],
    Zh: [string,string,string,string,string,string] = ["var(--chart-model)", "var(--chart-blue)", "var(--chart-green)", "var(--chart-amber)", "var(--chart-purple)", "var(--chart-red)"];
export function wA(e: number) {
    return Zh[e % Zh.length]!
}
export function qK(e: string, t: string) {
    const r = new Date(e);
    if (Number.isNaN(r.getTime())) return e.slice(5, 16);
    const s = (i: number) => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}
export function jA(e: number) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}
export function KK(e: string) {
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return e;
    const r = (s: number) => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())} ${r(t.getHours())}:${r(t.getMinutes())}:${r(t.getSeconds())}`
}
export function N4(e?: number | null) {
    return e == null ? "—" : e < 1e3 ? `${e}ms` : `${(e/1e3).toFixed(2)}s`
}
export function Wr(e: unknown): number {
    if (e == null) return 0;
    const t = typeof e == "string" ? Number(e) : e;
    return Number.isFinite(t) ? t as number : 0
}
export function sl(e: number) {
    return !Number.isFinite(e) || e === 0 ? "$0" : e < 1e-4 ? `$${e.toFixed(6)}` : e < .01 ? `$${e.toFixed(5)}` : e < 1 ? `$${e.toFixed(4)}` : `$${e.toFixed(3)}`
}
export function WK(e: UsagePricing) {
    const t = Wr(e.input_tokens),
        r = Wr(e.output_tokens),
        s = Wr(e.cache_read),
        i = Wr(e.cache_write),
        a = Wr(e.input_mtok),
        o = Wr(e.output_mtok),
        u = Wr(e.cache_read_mtok),
        d = Wr(e.cache_write_mtok),
        h = e.input_mtok != null,
        m = Math.min(Math.max(Wr(e.cache_write_1h), 0), i),
        x = i - m,
        g = Wr(e.cache_write_1h_mtok),
        B = g > 0 ? g : a * 2,
        _ = t / 1e6 * a,
        b = r / 1e6 * o,
        y = s / 1e6 * u,
        j = x / 1e6 * d + m / 1e6 * B,
        k = _ + b + y + j,
        D = Wr(e.cost),
        O = e.billing_multiplier != null ? Wr(e.billing_multiplier) : NaN,
        N = k > 0 ? D / k : 1,
        S = Number.isFinite(O) && O > 0 ? O : N,
        E = i > 0 ? j / (i / 1e6) : d;
    return {
        inputUsd: _,
        outputUsd: b,
        cacheReadUsd: y,
        cacheWriteUsd: j,
        baseUsd: k,
        totalUsd: D,
        multiplier: S,
        inputMtok: a,
        outputMtok: o,
        cacheReadMtok: u,
        cacheWriteMtok: E,
        hasPricing: h
    }
}
export function JK(e: UsageLog, t: Translate) {
    return e.first_token_ms != null ? N4(e.first_token_ms) : e.streaming === !1 ? `— ${t("keyUsage.notStreaming")}` : "—"
}
export function VK(e: UsageLog) {
    if (e.block_reason) return {
        text: e.block_reason,
        tone: e.block_source === "gw" ? "warn" : "err"
    };
    const t = e.response_status ?? 0;
    return t >= 200 && t < 300 ? {
        text: String(t),
        tone: "ok"
    } : t >= 400 && t < 500 ? {
        text: String(t),
        tone: "warn"
    } : t >= 500 ? {
        text: String(t),
        tone: "err"
    } : {
        text: "—",
        tone: "mute"
    }
}
export const YK = "w-full h-10 px-3.5 border border-[var(--input)] rounded-[10px] text-[14px] text-[var(--ink)] outline-none bg-[var(--surface)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow] hover:border-[var(--ink-3)] focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] placeholder:text-[var(--ink-3)]";
