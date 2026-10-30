function nre({
    value: e
}) {
    if (!e || typeof e != "object" || Array.isArray(e)) return null;
    const t = e;
    return n.jsxs("div", {
        className: "mt-3 text-[11px] text-[var(--ink-2)] space-y-1",
        children: [n.jsxs("div", {
            className: "font-medium",
            children: ["原生流连接诊断 · ", rre[String(t.failure_phase)] ?? "已完成"]
        }), n.jsxs("div", {
            children: ["传输错误 ", String(t.error_code ?? "未记录"), " · Socket 错误 ", String(t.socket_error_code ?? "未记录"), " · 出站方式 ", String(t.mode ?? "-"), " · 尝试 ", Number(t.attempt ?? 0) + 1]
        }), n.jsxs("div", {
            children: ["响应头 ", Jv(t.header_ms), " · 最后接收 ", Jv(t.last_wire_byte_ms), " · 最后发送 ", Jv(t.last_client_chunk_ms), " · 终止时刻 ", Jv(t.observed_at_ms)]
        }), n.jsxs("div", {
            children: ["上游编码 ", String(t.content_encoding ?? "-"), " · 原始接收 ", Number(t.wire_bytes ?? 0).toLocaleString(), " 字节"]
        }), n.jsxs("div", {
            className: "font-mono break-all",
            children: ["上游请求 ID：", String(t.upstream_request_id ?? "未返回")]
        }), n.jsxs("div", {
            className: "font-mono break-all",
            children: ["当次代理：", String(t.proxy_id ?? "无绑定"), " · ", Y0(t.proxy_host, t.proxy_port)]
        }), n.jsxs("div", {
            className: "font-mono break-all",
            children: ["本地连接 ", Y0(t.local_address, t.local_port), " → 对端 ", Y0(t.peer_address, t.peer_port)]
        }), n.jsxs("div", {
            children: ["原始响应完整：", t.raw_response_complete === !0 ? "是" : "否", " · 收到 aborted：", t.raw_response_aborted === !0 ? "是" : "否", " · Socket timeout：", t.socket_timeout_seen === !0 ? "是" : "未观察到", " · Socket close：", t.socket_close_seen === !0 ? "是" : "未观察到"]
        }), n.jsx("div", {
            className: "text-[var(--ink-3)]",
            children: "对端地址表示网关直接连接的一跳；使用代理时仍需结合代理日志判断最终断开来源。"
        })]
    })
}
const sre = 1e4,
    ire = [{
        value: "rate_limited",
        label: "限流"
    }, {
        value: "plan_forbidden_model",
        label: "套餐禁模型"
    }, {
        value: "quota_exceeded",
        label: "配额耗尽"
    }, {
        value: "auth_missing",
        label: "缺失鉴权"
    }, {
        value: "ip_not_allowed",
        label: "IP 不在白名单"
    }, {
        value: "malformed_block",
        label: "格式错误"
    }, {
        value: "upstream_5xx",
        label: "上游 5xx"
    }, {
        value: "upstream_429",
        label: "上游 429"
    }, {
        value: "post_rewrite_prompt_too_long",
        label: "上下文预压缩"
    }, {
        value: "content_moderation_blocked",
        label: "审核拦截"
    }, {
        value: "content_moderation_error",
        label: "审核异常"
    }],
    are = [{
        value: "all",
        label: "全部"
    }, {
        value: "success",
        label: "成功"
    }, {
        value: "error",
        label: "错误"
    }],
    lre = [{
        value: "",
        label: "全部"
    }, {
        value: "gw",
        label: "网关"
    }, {
        value: "up",
        label: "上游"
    }],
    ore = [{
        value: "",
        label: "全部"
    }, {
        value: "true",
        label: "流式"
    }, {
        value: "false",
        label: "非流式"
    }];

function cre(e) {
    const t = e && typeof e == "object" ? e.system_rewrite : null;
    return !Array.isArray(t) || !t.length ? "无命中记录" : t.filter(r => r && typeof r.name == "string" && typeof r.count == "number").map(r => `${r.name}: ${r.count} 处`).join("；") || "无命中记录"
}
const XT = {
    requestHeadersIn: !0,
    requestHeadersOut: !0,
    requestBodyIn: !0,
    requestBodyOut: !0,
    responseHeaders: !0,
    responseBody: !0,
    moderationDecision: !0,
    moderationResponse: !0
};

function Zo(e) {
    return String(e).padStart(2, "0")
}

function ure(e) {
    return [e.getFullYear(), Zo(e.getMonth() + 1), Zo(e.getDate())].join("-") + `T${Zo(e.getHours())}:${Zo(e.getMinutes())}`
}

