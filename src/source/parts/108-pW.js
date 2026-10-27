function pW({
    log: e
}) {
    const t = Number(e.input_tokens ?? 0),
        r = Number(e.output_tokens ?? 0),
        s = Number(e.cache_write ?? 0),
        i = Number(e.cache_read ?? 0),
        a = t + r + s + i;
    return n.jsxs("div", {
        className: "bg-[var(--bg)] px-6 py-5 grid gap-4 md:grid-cols-2",
        children: [n.jsxs(Um, {
            title: "请求",
            children: [n.jsx(Sn, {
                label: "客户端",
                children: e.client_name
            }), n.jsx(Sn, {
                label: "方法",
                children: n.jsxs("span", {
                    className: "font-mono text-[12px]",
                    children: [e.method ?? "-", " ", e.path ?? ""]
                })
            }), n.jsx(Sn, {
                label: "模型",
                children: e.request_model ?? "-"
            }), n.jsx(Sn, {
                label: "流式",
                children: e.streaming ? "是" : "否"
            }), n.jsx(Sn, {
                label: "trace_id",
                children: n.jsx("span", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: e.trace_id
                })
            })]
        }), n.jsxs(Um, {
            title: "响应",
            children: [n.jsx(Sn, {
                label: "状态",
                children: O4(e)
            }), n.jsx(Sn, {
                label: "延迟",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: tf(e.latency_ms)
                })
            }), n.jsx(Sn, {
                label: "首 token",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: tf(e.first_token_ms)
                })
            }), n.jsx(Sn, {
                label: "重试",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: e.retry_count ?? 0
                })
            })]
        }), (e.stream_terminal_state || e.stream_diagnostics) && n.jsxs(Um, {
            title: "流完整性",
            children: [n.jsx(Sn, {
                label: "终止状态",
                children: e.stream_terminal_state ?? "-"
            }), n.jsx(Sn, {
                label: "错误码",
                children: e.stream_error_code ?? "-"
            }), n.jsx(Sn, {
                label: "终止帧",
                children: e.stream_saw_message_stop === null ? "-" : e.stream_saw_message_stop ? "已发送 message_stop" : "未发送 message_stop"
            }), n.jsx(Sn, {
                label: "断开方向",
                children: e.stream_client_disconnected ? "客户端断开" : "客户端保持连接"
            }), e.stream_diagnostics && n.jsxs(n.Fragment, {
                children: [n.jsx(Sn, {
                    label: "最后上游",
                    children: String(e.stream_diagnostics.last_upstream_event ?? "-")
                }), n.jsx(Sn, {
                    label: "最后客户端",
                    children: String(e.stream_diagnostics.last_client_event ?? "-")
                }), n.jsx(Sn, {
                    label: "上游字节",
                    children: Number(e.stream_diagnostics.bytes_from_upstream ?? 0).toLocaleString()
                }), n.jsx(Sn, {
                    label: "客户端字节",
                    children: Number(e.stream_diagnostics.bytes_to_client ?? 0).toLocaleString()
                }), n.jsx(Sn, {
                    label: "首块耗时",
                    children: tf(Number(e.stream_diagnostics.first_chunk_ms ?? 0))
                }), n.jsx(Sn, {
                    label: "末块耗时",
                    children: tf(Number(e.stream_diagnostics.last_chunk_ms ?? 0))
                }), n.jsx(D4, {
                    value: e.stream_diagnostics.first_content
                })]
            })]
        }), n.jsxs(Um, {
            title: "Token 用量",
            children: [n.jsx(Sn, {
                label: "输入",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: t.toLocaleString()
                })
            }), n.jsx(Sn, {
                label: "输出",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: r.toLocaleString()
                })
            }), n.jsx(Sn, {
                label: "缓存创建",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: s.toLocaleString()
                })
            }), n.jsx(Sn, {
                label: "缓存读取",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: i.toLocaleString()
                })
            }), n.jsx(Sn, {
                label: "合计",
                children: n.jsx("span", {
                    className: "tabular-nums font-medium",
                    children: a.toLocaleString()
                })
            })]
        }), (e.block_reason || e.error_message) && n.jsxs(Um, {
            title: "异常",
            children: [e.block_reason && n.jsxs(Sn, {
                label: "拦截原因",
                children: [n.jsx(he, {
                    tone: "warn",
                    children: e.block_reason
                }), n.jsxs("span", {
                    className: "ml-2 text-[12px] text-[var(--ink-3)]",
                    children: ["来源：", mW(e.block_source)]
                })]
            }), e.error_message && n.jsx(Sn, {
                label: "错误",
                children: n.jsx("span", {
                    className: "font-mono text-[12px] text-[var(--err)]",
                    children: e.error_message
                })
            })]
        })]
    })
}

