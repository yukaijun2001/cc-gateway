function TK(e) {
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

function PK(e) {
    return e.first_token_ms != null ? w4(e.first_token_ms) : e.streaming === !1 ? "— (非流式)" : "—"
}

function MK(e) {
    if (!e || typeof e != "object") return "—";
    const r = ["slot_index", "action", "hit", "reuse_count", "max_sessions", "sticky_key_hash"].flatMap(s => {
        const i = e[s];
        return i == null ? [] : `${s}=${String(i)}`
    });
    return r.length > 0 ? r.join(" · ") : JSON.stringify(e)
}

function LK(e) {
    const t = e == null ? "" : String(e);
    return /[",\r\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t
}

