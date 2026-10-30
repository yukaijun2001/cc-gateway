function wte(e) {
    return {
        name: e.name.trim() || "Claude SK 自动上号",
        enabled: e.enabled,
        condition_mode: e.condition_mode,
        check_interval_seconds: Math.max(10, Math.min(86400, Number(e.check_interval_seconds) || 60)),
        available_accounts_operator: e.available_accounts_operator,
        min_available_accounts: I0(e.min_available_accounts),
        rpm_operator: e.rpm_operator,
        min_rpm: I0(e.min_rpm),
        request_concurrency_operator: e.request_concurrency_operator,
        request_concurrency: I0(e.request_concurrency),
        batch_size: Math.max(1, Math.min(500, Number(e.batch_size) || 1)),
        proxy_mode: e.proxy_mode,
        manual_proxy_id: e.proxy_mode === "manual" && e.manual_proxy_id || null,
        test_proxies_before_run: e.test_proxies_before_run,
        cc_template_id: e.cc_template_id || null,
        group_ids: e.group_ids,
        account_policy: e.account_policy,
        account_options: e.account_options
    }
}

