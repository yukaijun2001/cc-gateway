function Bre(e) {
    return e == null || e === 0 ? n.jsx(he, {
        tone: "err",
        children: "日志丢失"
    }) : e >= 200 && e < 300 ? n.jsx(he, {
        tone: "ok",
        children: e
    }) : n.jsx(he, {
        tone: "err",
        children: e
    })
}
const _re = {
    rate_limited: "限流",
    plan_forbidden_model: "禁模型",
    quota_exceeded: "配额",
    auth_missing: "缺鉴权",
    ip_not_allowed: "IP 白名单",
    malformed_block: "格式错误",
    upstream_5xx: "上游5xx",
    upstream_429: "上游429",
    post_rewrite_prompt_too_long: "上下文预压缩"
};

