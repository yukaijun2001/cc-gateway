function fte() {
    return {
        id: null,
        name: "Claude SK 自动上号",
        enabled: !1,
        condition_mode: "all",
        check_interval_seconds: "60",
        available_accounts_operator: "lt",
        min_available_accounts: "10",
        rpm_operator: "gt",
        min_rpm: "",
        request_concurrency_operator: "gt",
        request_concurrency: "",
        batch_size: "1",
        proxy_mode: "direct",
        manual_proxy_id: "",
        test_proxies_before_run: !1,
        cc_template_id: "",
        group_ids: [],
        account_policy: eN,
        account_options: La
    }
}

function rp(e, t, r) {
    if (!/^\d+$/.test(e.trim())) return !1;
    const s = Number(e);
    return Number.isSafeInteger(s) && s >= t && s <= r
}

function mte(e) {
    const t = e.name.trim();
    return t ? t.length > 80 ? "规则名称不能超过 80 个字符" : rp(e.check_interval_seconds, 10, 86400) ? !e.min_available_accounts.trim() && !e.min_rpm.trim() && !e.request_concurrency.trim() ? "至少启用一个触发条件" : e.min_available_accounts.trim() && !rp(e.min_available_accounts, 0, Number.MAX_SAFE_INTEGER) ? "可用账号阈值必须是非负整数" : e.min_rpm.trim() && !rp(e.min_rpm, 0, Number.MAX_SAFE_INTEGER) ? "RPM 阈值必须是非负整数" : e.request_concurrency.trim() && !rp(e.request_concurrency, 0, Number.MAX_SAFE_INTEGER) ? "全局并发阈值必须是非负整数" : rp(e.batch_size, 1, 500) ? e.proxy_mode === "manual" && !e.manual_proxy_id ? "指定代理模式下必须选择代理" : null : "每次上号数量必须是 1-500 的整数" : "检测间隔必须是 10-86400 秒的整数" : "请输入规则名称"
}

