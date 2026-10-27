function eee(e) {
    return {
        id: e.id,
        name: e.name,
        enabled: e.enabled,
        condition_mode: e.condition_mode,
        check_interval_seconds: String(e.check_interval_seconds ?? 60),
        available_accounts_operator: e.available_accounts_operator ?? "lt",
        min_available_accounts: e.min_available_accounts === null ? "" : String(e.min_available_accounts),
        rpm_operator: e.rpm_operator ?? "gt",
        min_rpm: e.min_rpm === null ? "" : String(e.min_rpm),
        request_concurrency_operator: e.request_concurrency_operator ?? "gt",
        request_concurrency: e.request_concurrency === null ? "" : String(e.request_concurrency),
        batch_size: String(e.batch_size),
        proxy_mode: e.proxy_mode,
        manual_proxy_id: e.manual_proxy_id ?? "",
        test_proxies_before_run: e.test_proxies_before_run,
        cc_template_id: e.cc_template_id ?? "",
        group_ids: e.group_ids ?? [],
        account_policy: Qj(e.account_policy) ? e.account_policy : Xk,
        account_options: n6(e.account_options)
    }
}

function I0(e) {
    const t = e.trim();
    if (!t) return null;
    const r = Number(t);
    return Number.isFinite(r) && r >= 0 ? Math.round(r) : null
}

function tee(e) {
    for (const t of e)
        if (t.is_default) return t;
    return null
}

