function Xv({
    value: e,
    sample: t
}) {
    return n.jsxs("span", {
        className: "inline-flex flex-col items-end",
        children: [n.jsx("span", {
            className: "font-mono tabular-nums text-[var(--ink)]",
            children: e
        }), n.jsx("span", {
            className: "font-mono text-[10px] tabular-nums text-[var(--ink-3)]",
            children: t
        })]
    })
}
const tne = [{
        value: "active",
        label: "当前告警"
    }, {
        value: "rules",
        label: "告警规则"
    }, {
        value: "channels",
        label: "通知渠道"
    }, {
        value: "deliveries",
        label: "投递记录"
    }],
    rne = {
        available_accounts: "可用账号数",
        rpm: "RPM"
    },
    e1 = {
        standard: "标准 Webhook",
        bark: "Bark",
        wecom: "企业微信机器人",
        feishu: "飞书机器人",
        custom: "自定义 JSON",
        email: "邮件 (SMTP)"
    },
    o_ = {
        standard: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "event_id": "{{event_id}}",
  "event": "{{event_type}}",
  "title": "{{alert_title}}",
  "content": "{{alert_content}}",
  "severity": "{{severity}}",
  "scope": "{{scope_name}}",
  "current_value": "{{current_value}}",
  "threshold": "{{threshold}}",
  "alert_url": "{{alert_url}}"
}`
        },
        bark: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "title": "{{alert_title}}",
  "body": "{{alert_content}}",
  "group": "2Coding 告警",
  "url": "{{alert_url}}"
}`
        },
        wecom: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "msgtype": "text",
  "text": {
    "content": "{{alert_title}}\\n{{alert_content}}"
  }
}`
        },
        feishu: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "msg_type": "text",
  "content": {
    "text": "{{alert_title}}\\n{{alert_content}}"
  }
}`
        },
        custom: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "title": "{{alert_title}}",
  "content": "{{alert_content}}"
}`
        }
    },
    mP = {
        name: "",
        metric: "available_accounts",
        scope_type: "all",
        scope_id: "",
        operator: "lt",
        threshold: "2",
        duration_seconds: "120",
        severity: "warning",
        channel_ids: [],
        enabled: !0
    },
    pP = {
        name: "",
        preset: "standard",
        url: "",
        headers: o_.standard.headers,
        body_template: o_.standard.body,
        enabled: !0
    },
    nne = {
        normal: 0,
        pending: 0,
        firing: 0,
        unacknowledged: 0,
        data_unavailable: 0,
        failed_deliveries: 0
    };

function OB(e) {
    return e && typeof e == "object" && !Array.isArray(e) ? e : null
}

function Fh(e, t) {
    if (Array.isArray(e)) return e;
    const r = OB(e);
    if (!r) return [];
    for (const s of t)
        if (Array.isArray(r[s])) return r[s];
    return []
}

function sne(e) {
    return e === "active" || e === "rules" || e === "channels" || e === "deliveries"
}

function t1(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleString()
}

function ine(e) {
    return e >= 60 && e % 60 === 0 ? `${e/60} 分钟` : `${e} 秒`
}

function ane(e) {
    return rne[e] ?? e
}

function lne(e) {
    return e === "lt" ? "<" : ">"
}

function xP(e) {
    return e === "critical" ? n.jsx(he, {
        tone: "err",
        children: "严重"
    }) : n.jsx(he, {
        tone: "warn",
        children: "警告"
    })
}

function one(e) {
    return e === "sent" || e === "delivered" || e === "success" ? "ok" : e === "failed" || e === "dead" ? "err" : e === "pending" || e === "retrying" ? "warn" : "mute"
}

function cne(e) {
    return e === "triggered" ? "触发" : e === "recovered" ? "恢复" : e === "closed" ? "关闭" : "测试"
}

