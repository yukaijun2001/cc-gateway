function Ree({
    open: e,
    count: t,
    busy: r,
    onClose: s,
    onConfirm: i
}) {
    const [a, o] = p.useState("archive"), [u, d] = p.useState(null), h = p.useId();
    p.useEffect(() => {
        e && (o("archive"), d(null))
    }, [e]);
    const m = async () => {
        d(null);
        try {
            await i(a)
        } catch (x) {
            d(x instanceof Error ? x.message : "删除失败，请重试")
        }
    };
    return n.jsxs(ir, {
        open: e,
        title: `删除 ${t} 个代理`,
        onClose: () => {
            r || s()
        },
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                disabled: r,
                onClick: s,
                children: "取消"
            }), n.jsx(F, {
                variant: "danger",
                disabled: r || t === 0,
                onClick: () => {
                    m()
                },
                children: r ? "处理中…" : "确认删除"
            })]
        }),
        children: [n.jsxs("fieldset", {
            className: "space-y-3",
            disabled: r,
            children: [n.jsx("legend", {
                className: "mb-3 text-sm",
                children: "这些代理绑定的账号如何处理？"
            }), n.jsxs("label", {
                className: "flex items-start gap-2 rounded border border-border p-3",
                children: [n.jsx("input", {
                    type: "radio",
                    name: h,
                    value: "archive",
                    checked: a === "archive",
                    onChange: () => o("archive")
                }), n.jsxs("span", {
                    children: [n.jsx("strong", {
                        children: "归档绑定账号"
                    }), n.jsx("span", {
                        className: "block text-sm text-muted-foreground",
                        children: "账号停止使用，保留历史记录。"
                    })]
                })]
            }), n.jsxs("label", {
                className: "flex items-start gap-2 rounded border border-border p-3",
                children: [n.jsx("input", {
                    type: "radio",
                    name: h,
                    value: "reassign",
                    checked: a === "reassign",
                    onChange: () => o("reassign")
                }), n.jsxs("span", {
                    children: [n.jsx("strong", {
                        children: "自动分配新代理"
                    }), n.jsx("span", {
                        className: "block text-sm text-muted-foreground",
                        children: "按账号所属供应商、代理健康状态和绑定额度选择新代理，保留账号原有状态。"
                    })]
                })]
            }), n.jsx("p", {
                className: "text-sm text-muted-foreground",
                children: "新代理不足或正在被其他操作分配时，取消整批删除，账号保留原绑定。共享代理被删除后，其供应商授权也会移除。"
            })]
        }), u && n.jsx("div", {
            role: "alert",
            className: "mt-3 rounded border border-[var(--err)]/30 bg-[var(--err)]/5 p-3 text-sm text-[var(--err)]",
            children: u
        })]
    })
}
const u6 = [{
        value: "1h",
        label: "1 小时"
    }, {
        value: "6h",
        label: "6 小时"
    }, {
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }],
    hf = {
        auth_failed: "代理鉴权失败",
        connect_timeout: "连接代理超时",
        timeout: "超时",
        connection_refused: "连接被拒绝",
        connection_reset: "连接被重置",
        connection_closed: "连接提前关闭",
        dns_failed: "DNS 失败",
        tls_error: "TLS 错误",
        tunnel_rejected: "隧道被拒绝",
        sidecar_proxy: "Sidecar 代理失败",
        docker_proxy: "Docker 代理失败",
        http_error: "HTTP 异常",
        other: "其他"
    },
    tx = {
        gateway_request: "网关请求",
        docker_proxy: "Docker 推理",
        oauth_refresh: "网关 OAuth 刷新",
        ip_check: "出口 IP 探测",
        api_external: "控制面外呼",
        health_check: "健康检查"
    };

function nS(e) {
    return e === "auth_failed" ? "err" : "warn"
}

function rx(e) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }) : "—"
}

function nx(e) {
    return Object.entries(e).sort((t, r) => r[1] - t[1])
}

function d6(e) {
    return `/admin/proxy-errors/${encodeURIComponent(e)}`
}
const BT = 50,
    Iee = {
        failed: "Cloudflare 未通过",
        slow: "测速未通过",
        disabled: "已禁用",
        ok: "可用",
        cancelled: "已停止"
    },
    _T = "outbound_proxy_max_accounts_per_proxy";

function yT(e) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "—"
}

function Fee(e) {
    return e === "healthy" ? "可用" : e === "unhealthy" ? "异常" : "未测"
}

function $ee(e) {
    return e === "healthy" ? "ok" : e === "unhealthy" ? "err" : "mute"
}

function Hee(e) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t} / ${r}` : `${t} / 不限`
}

