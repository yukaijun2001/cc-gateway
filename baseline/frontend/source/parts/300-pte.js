function pte(e) {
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
        account_policy: dte(e.account_policy) ? e.account_policy : eN,
        account_options: hte(e.account_options)
    }
}

function xte(e, t, r) {
    const s = Number(e[t] ?? r);
    return Number.isFinite(s) ? String(s) : String(r)
}

function gte(e) {
    return [e.name, e.host, e.display_url, e.username ?? "", ...e.bound_accounts.map(t => t.name)].join(" ").toLowerCase()
}

function iS(e) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t}/${r}` : `${t}`
}

function vte(e, t, r, s) {
    const i = t.trim().toLowerCase(),
        a = e.filter(u => !i || gte(u).includes(i)).filter(u => !s || u.id !== r).filter(u => u.bound_account_limit <= 0 || u.bound_account_count < u.bound_account_limit),
        [o] = [...a].sort((u, d) => u.bound_account_count !== d.bound_account_count ? u.bound_account_count - d.bound_account_count : u.weight !== d.weight ? d.weight - u.weight : u.created_at.localeCompare(d.created_at));
    return o ?? null
}

