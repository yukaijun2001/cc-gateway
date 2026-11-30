import type {UsageWindow,UsageMetric,UsageRange,UsageLogQuery,UsagePricing,UsageLog} from './usage-types.ts';
export const SK: {value: UsageWindow;label: string}[] = [{
        value: "today",
        label: "今天"
    }, {
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }, {
        value: "30d",
        label: "30 天"
    }, {
        value: "all",
        label: "全部"
    }],
    kK: {value: UsageMetric;label: string}[] = [{
        value: "count",
        label: "请求数"
    }, {
        value: "tokens",
        label: "Token"
    }],
    Qh: [string,string,string,string,string,string] = ["var(--chart-model)", "var(--chart-blue)", "var(--chart-green)", "var(--chart-amber)", "var(--chart-purple)", "var(--chart-red)"];
export function BA(e: number) {
    return Qh[e % Qh.length]!
}
export const cf = 480 * 60 * 1e3;
export function $m(e: number) {
    return String(e).padStart(2, "0")
}
export function zB(e: Date) {
    const t = new Date(e.getTime() + cf);
    return [t.getUTCFullYear(), $m(t.getUTCMonth() + 1), $m(t.getUTCDate())].join("-") + `T${$m(t.getUTCHours())}:${$m(t.getUTCMinutes())}:${$m(t.getUTCSeconds())}`
}
export function Jp(e = new Date) {
    const t = new Date(e.getTime() + cf),
        r = t.getUTCFullYear(),
        s = t.getUTCMonth(),
        i = t.getUTCDate(),
        a = t.getUTCHours(),
        o = Date.UTC(r, s, i, 0, 0, 0) - cf,
        u = Date.UTC(r, s, i, a + 1, 0, 0) - cf;
    return {
        start: zB(new Date(o)),
        end: zB(new Date(u))
    }
}
export function Dk(e: UsageWindow, t = new Date): UsageRange {
    const r = t;
    return e === "today" ? {
        since: new Date(Math.floor((r.getTime() + cf) / 864e5) * 864e5 - cf),
        until: r,
        granularity: "hour"
    } : e === "all" ? {
        since: new Date(0),
        until: r,
        granularity: "day"
    } : e === "24h" ? {
        since: new Date(r.getTime() - 864e5),
        until: r,
        granularity: "hour"
    } : e === "7d" ? {
        since: new Date(r.getTime() - 7 * 864e5),
        until: r,
        granularity: "day"
    } : {
        since: new Date(r.getTime() - 30 * 864e5),
        until: r,
        granularity: "day"
    }
}
export function y4(e: UsageWindow, t = new Date) {
    if (e === "all") return {
        start: "",
        end: ""
    };
    if (e === "today") return Jp(t);
    const r = Dk(e, t);
    return {
        start: zB(r.since),
        end: zB(r.until)
    }
}
export const NK = /^(\d{4})([-/])(\d{2})\2(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;
export function vf(e: string) {
    const t = e.trim().match(NK);
    if (!t) return "";
    const [, r, , s, i, a, o, u] = t, d = Number(r), h = Number(s), m = Number(i), x = Number(a), g = Number(o), B = Number(u ?? "0"), _ = Date.UTC(d, h - 1, m, x, g, B) - cf, b = new Date(_ + cf);
    return b.getUTCFullYear() !== d || b.getUTCMonth() !== h - 1 || b.getUTCDate() !== m || b.getUTCHours() !== x || b.getUTCMinutes() !== g || b.getUTCSeconds() !== B ? "" : new Date(_).toISOString()
}
export function b4(e: URLSearchParams, t: string, r: string, s = "") {
    t && e.set("client_id", t), r && e.set("model", r), s && e.set("owner_user_id", s)
}
export function _A(e: string) {
    return new Date(new Date(e).getTime() + 1e3).toISOString()
}
export function C4(e: URLSearchParams, t: UsageRange, r: string, s = "") {
    const i = vf(r),
        a = vf(s);
    if (i && a) {
        const o = new Date(i).getTime(),
            u = new Date(a).getTime(),
            d = o <= u ? i : a,
            h = o <= u ? a : i;
        e.set("since", d), e.set("until", _A(h));
        return
    }
    if (i) {
        e.set("created_at", i);
        return
    }
    if (a) {
        e.set("since", t.since.toISOString()), e.set("until", _A(a));
        return
    }
    e.set("since", t.since.toISOString()), e.set("until", t.until.toISOString())
}
export function EK(e: UsageRange, t: string, r: string, s: string, i = "", a = "") {
    const o = new URLSearchParams({
        granularity: e.granularity
    });
    return C4(o, e, s, i), b4(o, t, r, a), o.toString()
}
export function DK(e: UsageLogQuery) {
    const t = new URLSearchParams({
        limit: "50"
    });
    return C4(t, e.range, e.timeSearch, e.timeSearchEnd ?? ""), b4(t, e.clientId, e.model, e.ownerUserId ?? ""), e.cursor && (t.set("cursor_at", e.cursor.createdAt), t.set("cursor_id", e.cursor.id)), t.toString()
}
export function OK(e: string, t: string) {
    const r = new Date(e);
    if (Number.isNaN(r.getTime())) return e.slice(5, 16);
    const s = (i: number) => String(i).padStart(2, "0");
    return t === "hour" ? `${s(r.getMonth()+1)}-${s(r.getDate())} ${s(r.getHours())}:00` : `${s(r.getMonth()+1)}-${s(r.getDate())}`
}
export function yA(e: number) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}
export function AK(e: string) {
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return e;
    const r = (s: number) => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())} ${r(t.getHours())}:${r(t.getMinutes())}:${r(t.getSeconds())}`
}
export function w4(e?: number | null) {
    return e == null ? "—" : e < 1e3 ? `${e}ms` : `${(e/1e3).toFixed(2)}s`
}
export function Kr(e: unknown): number {
    if (e == null) return 0;
    const t = typeof e == "string" ? Number(e) : e;
    return Number.isFinite(t) ? t as number : 0
}
export function nl(e: number) {
    return !Number.isFinite(e) || e === 0 ? "$0" : e < 1e-4 ? `$${e.toFixed(6)}` : e < .01 ? `$${e.toFixed(5)}` : e < 1 ? `$${e.toFixed(4)}` : `$${e.toFixed(3)}`
}
export function TK(e: UsagePricing) {
    const t = Kr(e.input_tokens),
        r = Kr(e.output_tokens),
        s = Kr(e.cache_read),
        i = Kr(e.cache_write),
        a = Kr(e.input_mtok),
        o = Kr(e.output_mtok),
        u = Kr(e.cache_read_mtok),
        d = Kr(e.cache_write_mtok),
        h = e.input_mtok != null,
        m = Math.min(Math.max(Kr(e.cache_write_1h), 0), i),
        x = i - m,
        g = Kr(e.cache_write_1h_mtok),
        B = g > 0 ? g : a * 2,
        _ = t / 1e6 * a,
        b = r / 1e6 * o,
        y = s / 1e6 * u,
        j = x / 1e6 * d + m / 1e6 * B,
        k = _ + b + y + j,
        D = Kr(e.cost),
        O = e.billing_multiplier != null ? Kr(e.billing_multiplier) : NaN,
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
export function PK(e: UsageLog) {
    return e.first_token_ms != null ? w4(e.first_token_ms) : e.streaming === !1 ? "— (非流式)" : "—"
}
export function MK(e?: Record<string, unknown> | null) {
    if (!e || typeof e != "object") return "—";
    const r = ["slot_index", "action", "hit", "reuse_count", "max_sessions", "sticky_key_hash"].flatMap(s => {
        const i = e[s];
        return i == null ? [] : `${s}=${String(i)}`
    });
    return r.length > 0 ? r.join(" · ") : JSON.stringify(e)
}
export function LK(e: unknown) {
    const t = e == null ? "" : String(e);
    return /[",\r\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t
}
export function RK(e: UsageLog) {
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

/** Effective [since, until] in ms for the stats query (mirrors C4's precedence). */
export function usageAxisRange(e: UsageRange, t: string, r: string): [number, number] {
    const s = t ? vf(t) : "", i = r ? vf(r) : "";
    if (s && i) {
        const a = Date.parse(s), o = Date.parse(i);
        return a <= o ? [a, o] : [o, a]
    }
    if (s) return [Date.parse(s), Date.parse(s)];
    if (i) return [e.since.getTime(), Date.parse(i)];
    return [e.since.getTime(), e.until.getTime()]
}
/** Every bucket label (same alignment as /me/usage: +08:00 days, whole hours) so empty slots render as zero. */
export function usageBucketAxis(e: number, t: number, r: "hour" | "day", s = 400): string[] {
    const i = r === "hour" ? 36e5 : 864e5, a = r === "hour" ? 0 : cf, o = (n: number) => Math.floor((n + a) / i) * i - a, u: string[] = [];
    if (!Number.isFinite(e) || !Number.isFinite(t) || e <= 0 || t < e) return u;
    if ((o(t) - o(e)) / i + 1 > s) return u;
    for (let n = o(e); n <= t; n += i) u.push(new Date(n).toISOString());
    return u
}
export function formatUsageRange(e: number, t: number) {
    const r = (n: number) => zB(new Date(n)).slice(5, 16).replace("T", " ");
    return `${r(e)} – ${r(t)}`
}
