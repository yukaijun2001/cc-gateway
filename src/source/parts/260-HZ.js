function HZ(e) {
    return {
        account_type: e.account_type ?? Qr.account_type,
        weight: e.weight ?? Qr.weight,
        max_rpm: e.max_rpm ?? Qr.max_rpm,
        max_tpm: e.max_tpm ?? Qr.max_tpm,
        max_concurrent: e.max_concurrent ?? Qr.max_concurrent,
        max_sessions: e.max_sessions ?? Qr.max_sessions,
        session_ttl_seconds: e.session_ttl_seconds ?? Qr.session_ttl_seconds,
        cooldown_seconds: e.cooldown_seconds ?? Qr.cooldown_seconds,
        max_retries: e.max_retries ?? Qr.max_retries,
        max_daily_req: e.max_daily_req ?? Qr.max_daily_req,
        max_daily_tok: e.max_daily_tok ?? Qr.max_daily_tok,
        max_daily_cost: e.max_daily_cost ?? Qr.max_daily_cost
    }
}

function UZ(e, t) {
    return Object.keys(e).every(r => e[r] === t[r])
}

function dT(e) {
    return e ? e.resets_at ? fd(e.resets_at) : "重置时间未知" : ""
}

