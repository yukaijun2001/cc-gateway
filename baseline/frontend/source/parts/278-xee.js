function xee(e) {
    return {
        account_type: typeof e.account_type == "string" && pee.has(e.account_type) ? e.account_type : Qr.account_type,
        weight: Al(e.weight, Qr.weight),
        max_rpm: Al(e.max_rpm, Qr.max_rpm),
        max_tpm: Al(e.max_tpm, Qr.max_tpm),
        max_concurrent: Al(e.max_concurrent, Qr.max_concurrent),
        max_sessions: Al(e.max_sessions, Qr.max_sessions),
        session_ttl_seconds: Al(e.session_ttl_seconds, Qr.session_ttl_seconds),
        cooldown_seconds: Al(e.cooldown_seconds, Qr.cooldown_seconds),
        max_retries: Al(e.max_retries, Qr.max_retries),
        max_daily_req: Al(e.max_daily_req, Qr.max_daily_req),
        max_daily_tok: Al(e.max_daily_tok, Qr.max_daily_tok),
        max_daily_cost: Al(e.max_daily_cost, Qr.max_daily_cost)
    }
}

