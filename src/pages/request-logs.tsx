import * as p from 'react';
import { LoadError, SkeletonRegion, SkeletonTableRows } from '../components/skeleton.tsx';
import * as n from 'react/jsx-runtime';
import type { ChangeEvent, ReactNode } from 'react';
import { clientResources } from '../api/resources.ts';
import { personalResources } from '../api/extended-resources.ts';
import { ConsoleToolbar, FieldLabel, ConsoleSelect, ConsoleBadge } from '../components/console-controls.tsx';
import { ConsoleButton, ConsoleToggle } from '../components/console-buttons.tsx';
import type { RequestLog, LogCursor } from './request-log-types.ts';
import { mergeRequestLogPage } from './request-log-pagination.ts';
import {useConsoleHydration,useConsoleRefresh} from '../api/use-console-read.ts';
import type {RequestLogResult} from './request-log-types.ts';

export function RequestLogsPage() {
    const [loadError, setLoadError] = p.useState<string | null>(null);
    const [pageMessage, setPageMessage] = p.useState('');
    const activeRequest = p.useRef<AbortController | null>(null);
    const firstAddedId = p.useRef<string | null>(null);
    const firstAddedRow = p.useRef<HTMLTableRowElement | null>(null);
    const tableId = p.useId();
    const [e, t] = p.useState<RequestLog[]>([]), [r, s] = p.useState<LogCursor | null>(null), [i, a] = p.useState(!1), [o, u] = p.useState(""), [d, h] = p.useState(!1), [m, x] = p.useState<{id: string;name: string}[]>([]), [g, B] = p.useState<Record<string, boolean>>({});
    p.useEffect(() => {
        clientResources.list().then(y => {
            const j = Array.isArray(y) ? y : Array.isArray(y == null ? void 0 : y.items) ? y.items! : [];
            x(j.map(k => ({
                id: k.id,
                name: k.name
            })))
        }).catch(() => x([]))
    }, []);
    async function _(y: boolean) {
        if (!y && (activeRequest.current || !r)) return;
        activeRequest.current?.abort();
        const controller = new AbortController();
        activeRequest.current = controller;
        let timedOut = false;
        // This deadline only bounds the console history read, never inference.
        const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 30_000);
        a(!0); setLoadError(null); setPageMessage('');
        try {
            const j = new URLSearchParams;
            j.set("limit", "50"), o && j.set("client_id", o), d && j.set("blocked", "true"), !y && r && (j.set("cursor_at", r.createdAt), j.set("cursor_id", r.id));
            const k = await personalResources.logs(j.toString(), controller.signal);
            if (controller.signal.aborted) return;
            const page = mergeRequestLogPage(y ? [] : e, k, y ? null : r);
            firstAddedId.current = !y ? page.firstAddedId : null;
            t(page.items); s(page.cursor);
            if (!y) setPageMessage(page.added ? `本次新增 ${page.added} 条` : '没有更多日志了');
        } catch (cause) {
            if (timedOut) setLoadError('日志读取超过 30 秒，请重试；已加载的记录已保留');
            else if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : '日志加载失败，请重试');
        } finally {
            clearTimeout(timeout);
            if (activeRequest.current === controller) { activeRequest.current = null; a(!1); }
        }
    }
    p.useEffect(() => {
        t([]); s(null); B({}); firstAddedId.current = null; void _(!0);
        return () => { activeRequest.current?.abort(); activeRequest.current = null; };
    }, [o, d]);
    const firstQuery = new URLSearchParams({limit:'50'});
    if (o) firstQuery.set('client_id',o);
    if (d) firstQuery.set('blocked','true');
    useConsoleHydration([`/me/logs?${firstQuery}`], ([value]) => {
        if (activeRequest.current || e.length > 50) return;
        const page = mergeRequestLogPage([], value as RequestLogResult, null); t(page.items); s(page.cursor); a(false);
    });
    useConsoleRefresh(() => !activeRequest.current && e.length <= 50 ? _(true) : undefined);
    p.useLayoutEffect(() => {
        if (!firstAddedId.current) return;
        firstAddedRow.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        firstAddedId.current = null; firstAddedRow.current = null;
    }, [e]);

    function b(y: string) {
        B(j => ({
            ...j,
            [y]: !j[y]
        }))
    }
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-semibold tracking-tight",
                children: "请求日志"
            }), n.jsx("p", {
                className: "text-[14px] text-[var(--mute)] mt-1",
                children: "点击行展开查看 Token 用量与请求详情"
            })]
        }), n.jsxs(ConsoleToolbar, {
            children: [n.jsx(FieldLabel, {
                label: "客户端",
                children: n.jsxs(ConsoleSelect, {
                    value: o,
                    onChange: (y: ChangeEvent<HTMLSelectElement>) => u(y.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), m.map(y => n.jsx("option", {
                        value: y.id,
                        children: y.name
                    }, y.id))]
                })
            }), n.jsx(ConsoleToggle, {
                label: "仅看被拦截",
                checked: d,
                onChange: (y: ChangeEvent<HTMLInputElement>) => h(y.target.checked)
            })]
        }), e.length === 0 ? i ? <SkeletonRegion label="正在加载请求日志" className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
                <thead><tr className="border-b border-[var(--rule)] text-left text-[12px] text-[var(--ink-3)]">{['', '时间', '客户端', '模型', '状态', '延迟', '首 token', 'Token 用量', '流式'].map((header, index) => <th key={index} className={`px-3 py-2 ${index === 0 ? 'w-6' : ''} ${index >= 5 && index <= 7 ? 'text-right' : ''}`}>{header}</th>)}</tr></thead>
                <tbody><SkeletonTableRows columns={9} rows={10} cellClassName="px-3 py-2.5" widths={['0.6em', '9em', '6em', '9em', '3em', '3em', '3em', '5em', '2em']} /></tbody>
            </table>
        </SkeletonRegion> : loadError ? <LoadError className="m-3" title="请求日志加载失败" message={loadError} onRetry={() => void _(!0)} /> : n.jsx("div", {
            className: "p-6 text-center text-[var(--ink-3)] text-[13px]",
            children: "没有日志。"
        }) : n.jsxs("table", {
            id: tableId,
            'aria-busy': i,
            className: "w-full border-collapse text-[13px]",
            children: [n.jsx("thead", {
                children: n.jsxs("tr", {
                    className: "border-b border-[var(--rule)] text-left text-[12px] text-[var(--ink-3)]",
                    children: [n.jsx("th", {
                        className: "px-3 py-2 w-6"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "时间"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "客户端"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "模型"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "状态"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "延迟"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "首 token"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "Token 用量"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "流式"
                    })]
                })
            }), n.jsx("tbody", {
                children: e.map(y => {
                    const logId = y.id || y.trace_id;
                    const j = !!g[logId];
                    return n.jsxs(p.Fragment, {
                        children: [n.jsxs("tr", {
                            ref: (row: HTMLTableRowElement | null) => { if (logId === firstAddedId.current) firstAddedRow.current = row; },
                            onClick: () => b(logId),
                            className: `border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)] ${j?"bg-[var(--rule-2)]":""}`,
                            children: [n.jsx("td", {
                                className: "px-3 py-2 text-[var(--ink-3)] select-none",
                                children: n.jsx("span", {
                                    className: "inline-block transition-transform",
                                    style: {
                                        transform: j ? "rotate(90deg)" : "rotate(0deg)"
                                    },
                                    children: "›"
                                })
                            }), n.jsx("td", {
                                className: "px-3 py-2 tabular-nums whitespace-nowrap",
                                children: new Date(y.created_at).toLocaleString()
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.client_name
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.request_model ?? "-"
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: requestLogStatus(y)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: requestLatencyText(y.latency_ms)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: requestLatencyText(y.first_token_ms)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: Number(y.total_tokens) > 0 ? Number(y.total_tokens).toLocaleString() : "-"
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.streaming ? "是" : "否"
                            })]
                        }), j && n.jsx("tr", {
                            className: "border-b border-[var(--rule)]",
                            children: n.jsx("td", {
                                colSpan: requestLogColumns,
                                className: "p-0",
                                children: n.jsx(RequestLogDetail, {
                                    log: y
                                })
                            })
                        }, `${logId}-x`)]
                    }, logId)
                })
            })]
        }), <div className="space-y-2 text-center">
            <p role="status" aria-atomic="true" className="text-[13px] text-[var(--ink-3)]">
                {pageMessage && `${pageMessage} · `}已加载 {e.length} 条{e.length > 0 && !r && !i && !loadError ? ' · 已全部加载' : ''}
            </p>
            {loadError && e.length > 0 && <div role="alert" className="rounded border border-[var(--err)] p-3 text-[13px] text-[var(--err)]">{loadError}</div>}
            <div className="flex items-center justify-center gap-2">
                {i && <progress aria-label="正在加载请求日志" className="h-1 w-24" />}
                {(r || (loadError && e.length > 0)) && <ConsoleButton type="button" variant="ghost" disabled={i} aria-controls={tableId} aria-busy={i} onClick={() => void _(e.length === 0)}>
                    {i ? '加载中…' : loadError ? '重试加载' : '加载更多'}
                </ConsoleButton>}
                {loadError && e.length > 0 && <ConsoleButton type="button" variant="ghost" disabled={i} onClick={() => void _(!0)}>重新加载</ConsoleButton>}
            </div>
        </div>]
    })
}

export function RequestLogDetail({
    log: e
}: {log: RequestLog}) {
    const t = Number(e.input_tokens ?? 0),
        r = Number(e.output_tokens ?? 0),
        s = Number(e.cache_write ?? 0),
        i = Number(e.cache_read ?? 0),
        a = t + r + s + i;
    return n.jsxs("div", {
        className: "bg-[var(--bg)] px-6 py-5 grid gap-4 md:grid-cols-2",
        children: [n.jsxs(RequestLogSection, {
            title: "请求",
            children: [n.jsx(RequestLogField, {
                label: "客户端",
                children: e.client_name
            }), n.jsx(RequestLogField, {
                label: "方法",
                children: n.jsxs("span", {
                    className: "font-mono text-[12.5px]",
                    children: [e.method ?? "-", " ", e.path ?? ""]
                })
            }), n.jsx(RequestLogField, {
                label: "模型",
                children: e.request_model ?? "-"
            }), n.jsx(RequestLogField, {
                label: "流式",
                children: e.streaming ? "是" : "否"
            }), n.jsx(RequestLogField, {
                label: "trace_id",
                children: n.jsx("span", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: e.trace_id
                })
            })]
        }), n.jsxs(RequestLogSection, {
            title: "响应",
            children: [n.jsx(RequestLogField, {
                label: "状态",
                children: requestLogStatus(e)
            }), n.jsx(RequestLogField, {
                label: "延迟",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: requestLatencyText(e.latency_ms)
                })
            }), n.jsx(RequestLogField, {
                label: "首 token",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: requestLatencyText(e.first_token_ms)
                })
            }), n.jsx(RequestLogField, {
                label: "重试",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: e.retry_count ?? 0
                })
            })]
        }), (e.stream_terminal_state || e.stream_diagnostics) && n.jsxs(RequestLogSection, {
            title: "流完整性",
            children: [n.jsx(RequestLogField, {
                label: "终止状态",
                children: e.stream_terminal_state ?? "-"
            }), n.jsx(RequestLogField, {
                label: "错误码",
                children: e.stream_error_code ?? "-"
            }), n.jsx(RequestLogField, {
                label: "终止帧",
                children: e.stream_saw_message_stop === null ? "-" : e.stream_saw_message_stop ? "已发送 message_stop" : "未发送 message_stop"
            }), n.jsx(RequestLogField, {
                label: "断开方向",
                children: e.stream_client_disconnected ? "客户端断开" : "客户端保持连接"
            }), e.stream_diagnostics && n.jsxs(n.Fragment, {
                children: [n.jsx(RequestLogField, {
                    label: "最后上游",
                    children: String(e.stream_diagnostics.last_upstream_event ?? "-")
                }), n.jsx(RequestLogField, {
                    label: "最后客户端",
                    children: String(e.stream_diagnostics.last_client_event ?? "-")
                }), n.jsx(RequestLogField, {
                    label: "上游字节",
                    children: Number(e.stream_diagnostics.bytes_from_upstream ?? 0).toLocaleString()
                }), n.jsx(RequestLogField, {
                    label: "客户端字节",
                    children: Number(e.stream_diagnostics.bytes_to_client ?? 0).toLocaleString()
                }), n.jsx(RequestLogField, {
                    label: "首块耗时",
                    children: requestLatencyText(Number(e.stream_diagnostics.first_chunk_ms ?? 0))
                }), n.jsx(RequestLogField, {
                    label: "末块耗时",
                    children: requestLatencyText(Number(e.stream_diagnostics.last_chunk_ms ?? 0))
                }), n.jsx(FirstContentDiagnostics, {
                    value: e.stream_diagnostics.first_content
                })]
            })]
        }), n.jsxs(RequestLogSection, {
            title: "Token 用量",
            children: [n.jsx(RequestLogField, {
                label: "输入",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: t.toLocaleString()
                })
            }), n.jsx(RequestLogField, {
                label: "输出",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: r.toLocaleString()
                })
            }), n.jsx(RequestLogField, {
                label: "缓存创建",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: s.toLocaleString()
                })
            }), n.jsx(RequestLogField, {
                label: "缓存读取",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: i.toLocaleString()
                })
            }), n.jsx(RequestLogField, {
                label: "合计",
                children: n.jsx("span", {
                    className: "tabular-nums font-medium",
                    children: a.toLocaleString()
                })
            })]
        }), (e.block_reason || e.error_message) && n.jsxs(RequestLogSection, {
            title: "异常",
            children: [e.block_reason && n.jsxs(RequestLogField, {
                label: "拦截原因",
                children: [n.jsx(ConsoleBadge, {
                    tone: "warn",
                    children: e.block_reason
                }), n.jsxs("span", {
                    className: "ml-2 text-[13px] text-[var(--ink-3)]",
                    children: ["来源：", blockSourceText(e.block_source)]
                })]
            }), e.error_message && n.jsx(RequestLogField, {
                label: "错误",
                children: n.jsx("span", {
                    className: "text-[13px] text-[var(--err)] whitespace-pre-wrap break-all select-text",
                    children: e.error_message
                })
            })]
        })]
    })
}

export function requestLogStatus(e: RequestLog) {
    return e.stream_terminal_state === "client_cancelled" || e.response_status === 499 ? n.jsx(ConsoleBadge, {
        tone: "warn",
        children: "调用方断开"
    }) : e.stream_terminal_state && failedStreamStates.has(e.stream_terminal_state) || e.stream_terminal_state === "incomplete" && e.stream_error_code ? n.jsx(ConsoleBadge, {
        tone: "err",
        children: "流失败"
    }) : e.block_reason ? n.jsx(ConsoleBadge, {
        tone: "warn",
        children: e.block_reason
    }) : e.response_status ? n.jsx(ConsoleBadge, {
        tone: e.response_status < 300 ? "ok" : "err",
        children: e.response_status
    }) : n.jsx(ConsoleBadge, {
        tone: "err",
        children: "日志丢失"
    })
}

export function requestLatencyText(e: {toLocaleString(): string} | null | undefined) {
    return e == null ? "-" : `${e.toLocaleString()} ms`
}

export const requestLogColumns = 9;

export function RequestLogSection({
    title: e,
    children: t
}: {title?: ReactNode; children?: ReactNode}) {
    return n.jsxs("section", {
        children: [n.jsx("h3", {
            className: "text-[12.5px] font-medium text-[var(--ink-2)] mb-1.5",
            children: e
        }), n.jsx("div", {
            className: "rounded-[8px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-1",
            children: t
        })]
    })
}

export function RequestLogField({
    label: e,
    children: t
}: {label?: ReactNode; children?: ReactNode}) {
    return n.jsxs("div", {
        className: "flex items-baseline gap-3 py-1 border-b border-[var(--rule-2)] last:border-b-0",
        children: [n.jsx("span", {
            className: "w-20 shrink-0 text-[12.5px] text-[var(--ink-3)]",
            children: e
        }), n.jsx("span", {
            className: "flex-1 text-[14px] text-[var(--ink)] break-all",
            children: t
        })]
    })
}

export function FirstContentDiagnostics({
    value: e
}: {value?: unknown}) {
    if (!e || typeof e != "object" || Array.isArray(e)) return null;
    const t = e as Record<string, unknown>,
        r = t.event_counts && typeof t.event_counts == "object" && !Array.isArray(t.event_counts) ? Object.entries(t.event_counts).filter(([, s]) => typeof s == "number").map(([s, i]) => `${s}: ${i}`).join(" · ") : "";
    return n.jsxs("div", {
        className: "mt-3 text-[12.5px] text-[var(--ink-2)] space-y-1",
        children: [n.jsxs("div", {
            className: "font-medium",
            children: ["首 token 等待：", firstContentPhases[String(t.phase)] ?? "阶段未知"]
        }), n.jsxs("div", {
            children: ["上游状态 ", typeof t.upstream_status == "number" ? t.upstream_status : "未收到", " · 响应头 ", firstContentLatencyText(t.header_ms), " · 首字节 ", firstContentLatencyText(t.first_wire_byte_ms), " · 首事件 ", firstContentLatencyText(t.first_event_ms)]
        }), n.jsxs("div", {
            children: ["本次尝试 ", firstContentLatencyText(t.attempt_elapsed_ms), " · 整次请求 ", firstContentLatencyText(t.request_elapsed_ms), " · 剩余预算 ", firstContentLatencyText(t.remaining_budget_ms)]
        }), r && n.jsx("div", {
            className: "font-mono break-all",
            children: r
        })]
    })
}

export function blockSourceText(e: unknown) {
    return e === "gw" ? "网关" : e === "up" ? "上游" : e === "client" ? "调用方" : "-"
}

export const failedStreamStates = new Set(["failed", "upstream_error", "adapter_error"]);

export const firstContentPhases: Record<string, string> = {
        awaiting_headers: "等待上游响应头",
        awaiting_body: "已有响应头，等待响应字节",
        awaiting_decoded_body: "已有响应字节，等待解码",
        awaiting_content: "已有事件，等待有效内容",
        awaiting_event: "已解码，等待完整 SSE 事件",
        gate_released: "已放行内容或终止事件"
    },
    firstContentLatencyText = (e: unknown) => typeof e == "number" && Number.isFinite(e) ? `${e.toLocaleString()} ms` : "未收到";
