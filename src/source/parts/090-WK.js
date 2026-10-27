function WK(e) {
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

function JK(e, t) {
    return e.first_token_ms != null ? N4(e.first_token_ms) : e.streaming === !1 ? `— ${t("keyUsage.notStreaming")}` : "—"
}

