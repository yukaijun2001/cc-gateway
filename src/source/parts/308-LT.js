function LT(e) {
    const t = [{
        label: "结果",
        value: aS(e),
        tone: e.outcome === "failed" ? "error" : e.outcome === "success" ? "success" : "default"
    }, {
        label: "规则",
        value: e.task_name ?? "未关联规则"
    }, {
        label: "绑定",
        value: e.proxy_display ?? "-"
    }, {
        label: "事件类型",
        value: e.event_type
    }, {
        label: "创建时间",
        value: Ml(e.created_at)
    }, {
        label: "队列 ID",
        value: e.queue_id ?? "队列已删除"
    }];
    return e.message && t.push({
        label: "日志",
        value: e.message,
        tone: e.outcome === "failed" ? "error" : "default"
    }), t
}

function sp(e) {
    const t = [];
    if (e.min_available_accounts !== null && t.push(`可用账号 ${q0(e.available_accounts_operator??"lt")} ${e.min_available_accounts}`), e.min_rpm !== null && t.push(`全局 RPM ${q0(e.rpm_operator??"gt")} ${e.min_rpm}`), e.request_concurrency !== null && t.push(`全局并发 ${q0(e.request_concurrency_operator??"gt")} ${e.request_concurrency}`), t.length === 0) return "未设置触发条件";
    const r = t.join(e.condition_mode === "all" ? " 且 " : " 或 ");
    return `${t.length>1?`（${r}）`:r} 且待上号 ≥ ${e.batch_size} · 每 ${e.check_interval_seconds??60} 秒检测`
}

function ip(e) {
    const t = e.cc_template_id ? "指定模板" : "默认模板";
    return `${e.batch_size} 个 · ${v6(e.proxy_mode)} · ${t}`
}

function ap(e) {
    const t = e.group_ids.length > 0 ? `${e.group_ids.length} 个分组` : "不指定分组",
        r = String(e.account_policy.account_type ?? "max"),
        s = String(e.account_policy.max_rpm ?? 60);
    return `${t} · ${r} · 单账号 RPM ${s}`
}

function Uv(e, t) {
    return e.enabled ? t ? "规则已启用" : "已启用（执行器关闭）" : "规则已停用"
}

