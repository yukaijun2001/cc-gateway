function mT(e) {
    const t = Qj(e == null ? void 0 : e.config) ? e.config : {};
    return {
        proxy_mode: YZ(t.proxy_mode),
        manual_proxy_id: typeof t.manual_proxy_id == "string" ? t.manual_proxy_id : null,
        assigned_proxy_id: typeof t.assigned_proxy_id == "string" ? t.assigned_proxy_id : null,
        test_proxies_before_run: t.test_proxies_before_run === !0,
        cc_template_id: typeof t.cc_template_id == "string" ? t.cc_template_id : null,
        group_ids: Array.isArray(t.group_ids) ? t.group_ids.map(String) : [],
        account_policy: Qj(t.account_policy) ? t.account_policy : Xk,
        account_options: n6(t.account_options)
    }
}

