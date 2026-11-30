import * as p from 'react';
import { Fragment } from 'react';
import type { Terminal as yZ } from '@xterm/xterm';
import { PreservedFit as hY } from '../../terminal/fit.ts';
import { ConsoleBadge } from '../../components/console-controls.tsx';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { DataPanelSkeleton, LoadError, Skeleton, SkeletonRegion, SkeletonText } from '../../components/skeleton.tsx';
import { dockerConsoleResources } from '../../api/resources.ts';
import type { ConsoleSessionRecord, ConsoleLogRecord, LogQuery } from '../../api/docker-console.ts';
export type ConsoleTab='sessions'|'pty'|'repl'|'logs';
export type LogMode='qm'|'wire'|'srv'|'http'|'cc';
export interface SessionCardProps {session:ConsoleSessionRecord;busy:boolean;onRestart():void;onRemove():void}
export interface DockerConsoleProps {accountId:string}
export interface TerminalPanelProps {accountId:string;session:string;kind:'pty'|'repl'}
export interface LogPanelProps {accountId:string;session:string}
export interface LogBlob {$ref:string;len?:number}
export interface LogFilter {key:string;kind:'select'|'text';placeholder:string;options?:{value:string;label:string}[]}
export interface LogModule {key:LogMode;label:string;blurb:string;path:string;filters:LogFilter[];empty:string}
export interface DockerConsoleDependencies {copyText(text:string):Promise<void>}
const {sessions:qV,restartSession:KV,removeSession:WV,ticket:VV,logs:_0,log:YV,blob:QV}=dockerConsoleResources;
const RAW_TEXT_FIELDS = new Set(["resBody", "resBodyB64"]);
export function formatLogText(e:string,t?:string) {
    if (t && RAW_TEXT_FIELDS.has(t)) return e;
    try {
        return JSON.stringify(JSON.parse(e), null, 2)
    } catch {
        return e
    }
}
const LOG_LEVEL_FILTER:LogFilter = {
        key: "level",
        kind: "select",
        placeholder: "级别",
        options: [{
            value: "",
            label: "全部级别"
        }, {
            value: "debug",
            label: "debug 起"
        }, {
            value: "info",
            label: "info 起"
        }, {
            value: "warn",
            label: "warn 起"
        }, {
            value: "error",
            label: "只看 error"
        }]
    },
    INTERNAL_LOG_LEVEL_FILTER:LogFilter = {
        key: "level",
        kind: "select",
        placeholder: "级别",
        options: [{
            value: "",
            label: "全部级别"
        }, {
            value: "verbose",
            label: "verbose 起"
        }, {
            value: "debug",
            label: "debug 起"
        }, {
            value: "info",
            label: "info 起"
        }, {
            value: "warn",
            label: "warn 起"
        }, {
            value: "error",
            label: "只看 error"
        }]
    },
    LOG_MODULES:LogModule[] = [{
        key: "qm",
        label: "queryModel",
        blurb: "复用 CC 请求管线跑的每次模型调用：入参（system/tools/options）与返回",
        path: "logs",
        filters: [{
            key: "status",
            kind: "text",
            placeholder: "筛状态 (ok/error…)"
        }],
        empty: "暂无调用日志"
    }, {
        key: "wire",
        label: "wire 报文",
        blurb: "claude 进程出站打给 api.anthropic.com / OTLP 的真实报文（补丁的 fetch hook 抓的）",
        path: "wire",
        filters: [{
            key: "q",
            kind: "text",
            placeholder: "筛 URL…"
        }],
        empty: "暂无 wire 报文（需在会话里发过消息）"
    }, {
        key: "srv",
        label: "logs",
        blurb: "server 自己的分级日志：DB、闸门、管线、路由出的每个错都落在这里",
        path: "srvlogs",
        filters: [LOG_LEVEL_FILTER, {
            key: "q",
            kind: "text",
            placeholder: "筛 msg / scope…"
        }],
        empty: "暂无日志"
    }, {
        key: "http",
        label: "HTTP 往返",
        blurb: "打进容器 server.js 的 /v1/messages：请求与响应的 header+body，合成一条",
        path: "httplogs",
        filters: [{
            key: "mode",
            kind: "select",
            placeholder: "驱动",
            options: [{
                value: "",
                label: "全部驱动"
            }, {
                value: "loop",
                label: "loop"
            }, {
                value: "direct",
                label: "direct"
            }]
        }, {
            key: "status",
            kind: "text",
            placeholder: "筛状态码"
        }],
        empty: "暂无 HTTP 往返（打一次 /v1/messages 就有了）"
    }, {
        key: "cc",
        label: "内部日志",
        blurb: "CC 内部的调试日志（logForDebugging 镜像）：补丁插在 CC 自己的 --debug 门控之前，故不开 --debug 也抓全量",
        path: "cclogs",
        filters: [INTERNAL_LOG_LEVEL_FILTER, {
            key: "q",
            kind: "text",
            placeholder: "筛消息…"
        }],
        empty: "暂无内部日志（需用打了内部日志 hook 的二进制起进程）"
    }];
export function getLogModule(e:string):LogModule {
    return LOG_MODULES.find(t => t.key === e) ?? LOG_MODULES[0]!
}
export function isLogBlob(e:unknown):e is LogBlob {
    return !!e && typeof e == "object" && "$ref" in e && typeof e.$ref == "string"
}
export function logRecordId(e:ConsoleLogRecord):string {
    return "id" in e ? e.id! : e._wid!
}
const LOG_LIMIT = 1e3,
    LOG_POLL_MS = 3e3;
export function logLevelTone(e?:string) {
    return e === "error" ? "err" : e === "warn" ? "warn" : e === "info" ? "info" : "mute"
}
export function logStatusTone(e?:string|number|null) {
    if (e == null) return "mute";
    const t = Number(e);
    return Number.isFinite(t) ? t >= 500 ? "err" : t >= 400 ? "warn" : t >= 200 ? "ok" : "mute" : e === "ok" ? "ok" : e === "pending" ? "warn" : "err"
}
export function logTimeLabel(e:string) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleTimeString("zh-CN", {
        hour12: !1
    })
}
const CONNECTION_LABELS:Record<string,string> = {
    connecting: "连接中…",
    open: "已连接",
    closed: "已断开",
    error: "连接失败"
};
const CONSOLE_TABS:{value:ConsoleTab;label:string}[] = [{
        value: "sessions",
        label: "会话"
    }, {
        value: "pty",
        label: "终端"
    }, {
        value: "repl",
        label: "REPL"
    }, {
        value: "logs",
        label: "日志"
    }],
    SESSION_STATE_TONES:Record<string,string> = {
        ready: "ok",
        starting: "warn",
        draining: "warn",
        failed: "err",
        stopped: "mute"
    },
    SESSION_POLL_MS = 5e3;
export function shortSessionId(e:string) {
    return e.length > 13 ? `${e.slice(0,8)}…${e.slice(-4)}` : e
}
export function createDockerConsolePanels({copyText:Tf}:DockerConsoleDependencies) {
function useConsoleLogs(e:string,t:string) {
    const scopeGeneration = p.useRef(0);
    const [errorSource, setErrorSource] = p.useState<'list' | 'more' | 'detail' | null>(null);
    const [r, s] = p.useState<LogMode>("srv"), [i, a] = p.useState<ConsoleLogRecord[]>([]), [o, u] = p.useState<string|null>(null), [d, h] = p.useState<ConsoleLogRecord|null>(null), [m, x] = p.useState<Record<string,string>>({}), [g, B] = p.useState(!1), [_, b] = p.useState(!0), [y, j] = p.useState(!1), [k, D] = p.useState(!1), [O, N] = p.useState<string|null>(null), [S, E] = p.useState(!1), M = getLogModule(r), A = p.useRef({
        items: i,
        filter: m,
        mode: r,
        session: t
    });
    A.current = {
        items: i,
        filter: m,
        mode: r,
        session: t
    };
    const z = p.useCallback(($:LogQuery = {}) => {
            const Y = {
                ...$
            };
            for (const [V, W] of Object.entries(A.current.filter)) W && (Y[V] = W);
            return Y
        }, []),
        G = p.useCallback(async () => {
            const generation = scopeGeneration.current;
            const {
                session: $,
                mode: Y
            } = A.current;
            if ($) {
                b(!0), N(null), E(!1);
                try {
                    const V = await _0(e, $, getLogModule(Y).path, z());
                    if (generation !== scopeGeneration.current) return;
                    a(V), E(V.length === 0)
                } catch (V) {
                    if (generation === scopeGeneration.current) { N(V instanceof Error ? V.message : String(V)); setErrorSource('list'); }
                } finally {
                    if (generation === scopeGeneration.current) b(!1)
                }
            }
        }, [e, z]),
        R = p.useCallback(async () => {
            const generation = scopeGeneration.current;
            const {
                items: $,
                session: Y,
                mode: V
            } = A.current;
            if (!(y || S || !Y || $.length === 0)) {
                j(!0); N(null);
                try {
                    const W = logRecordId($[$.length - 1]!),
                        X = await _0(e, Y, getLogModule(V).path, z({
                            before: W
                        }));
                    if (generation !== scopeGeneration.current) return;
                    X.length === 0 ? E(!0) : a(L => [...L, ...X].slice(-LOG_LIMIT))
                } catch (W) {
                    if (generation === scopeGeneration.current) { N(W instanceof Error ? W.message : String(W)); setErrorSource('more'); }
                } finally {
                    if (generation === scopeGeneration.current) j(!1)
                }
            }
        }, [e, S, y, z]),
        K = p.useCallback(async ($:string) => {
            const generation = scopeGeneration.current;
            const {
                session: Y,
                mode: V
            } = A.current;
            if (Y) {
                D(!0), h(null), N(null);
                try {
                    const detail = await YV(e, Y, getLogModule(V).path, $);
                    if (generation === scopeGeneration.current) { h(detail); N(null); }
                } catch (W) {
                    if (generation === scopeGeneration.current) { N(W instanceof Error ? W.message : String(W)); setErrorSource('detail'); }
                } finally {
                    if (generation === scopeGeneration.current) D(!1)
                }
            }
        }, [e]),
        P = p.useCallback(async () => {
            const generation = scopeGeneration.current;
            const {
                items: $,
                session: Y,
                mode: V
            } = A.current;
            if (Y) {
                if ($.length === 0) return G();
                try {
                    const W = logRecordId($[0]!),
                        X = await _0(e, Y, getLogModule(V).path, z({
                            since: W
                        }));
                    if (generation !== scopeGeneration.current) return;
                    X.length > 0 && a(L => {
                        const H = [...X, ...L];
                        return H.length > LOG_LIMIT && E(!1), H.slice(0, LOG_LIMIT)
                    }), u(L => {
                        if (L === null) return L;
                        const H = $.find(ue => logRecordId(ue) === L);
                        return (!(H != null && H.status !== "pending" && H.status != null) || X.some(ue => logRecordId(ue) === L)) && K(L), L
                    })
                } catch (W) {
                    if (generation === scopeGeneration.current) { N(W instanceof Error ? W.message : String(W)); setErrorSource('list'); }
                }
            }
        }, [e, G, K, z]),
        I = p.useCallback(($:string) => {
            u($), K($)
        }, [K]);
    return p.useEffect(() => {
        scopeGeneration.current += 1;
        u(null), h(null), a([]), j(false), D(false), void G();
        return () => { scopeGeneration.current += 1; };
    }, [e, r, t, m, G]), p.useEffect(() => {
        x({})
    }, [r]), p.useEffect(() => {
        if (!g) return;
        const $ = setInterval(() => {
            P()
        }, LOG_POLL_MS);
        return () => clearInterval($)
    }, [g, P]), {
        mode: r,
        setMode: s,
        module: M,
        items: i,
        selectedId: o,
        detail: d,
        select: I,
        filter: m,
        setFilter: x,
        auto: g,
        setAuto: B,
        loading: _,
        loadingMore: y,
        loadingDetail: k,
        error: O,
        retry: () => errorSource === 'detail' && o ? K(o) : errorSource === 'more' ? R() : G(),
        exhausted: S,
        load: G,
        loadMore: R,
        refresh: P
    }
}
function LogRowSummary({
    mode: e,
    row: t
}:{mode:LogMode;row:ConsoleLogRecord}) {
    if (e === "qm") {
        const s = t;
        return <Fragment>{<ConsoleBadge tone={logStatusTone(s.status)}>{s.status}</ConsoleBadge>}{<span className={"flex-1 truncate text-[var(--ink-2)]"}>{s.model ?? "-"}</span>}{s.mode && <span className={"text-[var(--ink-3)] shrink-0"}>{s.mode}</span>}{<span className={"text-[var(--ink-3)] tabular-nums shrink-0"}>{s.inTokens ?? 0}{"/"}{s.outTokens ?? 0}</span>}</Fragment>
    }
    if (e === "wire") {
        const s = t;
        return <Fragment>{<ConsoleBadge tone={logStatusTone(s.resStatus)}>{s.resStatus ?? "—"}</ConsoleBadge>}{<span className={"text-[var(--ink-3)] shrink-0"}>{s.method ?? "-"}</span>}{<span className={"flex-1 truncate text-[var(--ink-2)]"}>{s.url ?? "-"}</span>}</Fragment>
    }
    if (e === "srv") {
        const s = t;
        return <Fragment>{<ConsoleBadge tone={logLevelTone(s.level)}>{s.level}</ConsoleBadge>}{<span className={"text-[var(--ink-3)] shrink-0"}>{s.scope ?? "-"}</span>}{<span className={"flex-1 truncate text-[var(--ink-2)]"}>{s.msg}</span>}</Fragment>
    }
    if (e === "http") {
        const s = t;
        return <Fragment>{<ConsoleBadge tone={logStatusTone(s.status)}>{s.status ?? "—"}</ConsoleBadge>}{<span className={"flex-1 truncate text-[var(--ink-2)]"}>{s.path ?? "-"}</span>}{s.mode && <span className={"text-[var(--ink-3)] shrink-0"}>{s.mode}</span>}{<span className={"text-[var(--ink-3)] tabular-nums shrink-0"}>{s.durationMs ?? 0}{"ms"}</span>}</Fragment>
    }
    const r = t;
    return <Fragment>{<ConsoleBadge tone={logLevelTone(String(r.level))}>{r.level}</ConsoleBadge>}{<span className={"flex-1 truncate text-[var(--ink-2)]"}>{r.preview}</span>}{r.truncated && <span className={"text-[var(--ink-3)] shrink-0"}>{"…"}{r.len}{"B"}</span>}</Fragment>
}
function useLogField(e:string,t:string,r:string,s:unknown) {
    const i = isLogBlob(s) ? s : null,
        a = (i == null ? void 0 : i.$ref) ?? null,
        [revision, setRevision] = p.useState(0),
        [o, u] = p.useState<{text:string|null;error:string|null}>({
            text: null,
            error: null
        });
    return p.useEffect(() => {
        if (a === null) return;
        u({ text: null, error: null });
        let h = !0;
        return QV(e, t, a).then(m => {
            h && u({
                text: formatLogText(m, r),
                error: null
            })
        }).catch(m => {
            h && u({
                text: null,
                error: m instanceof Error ? m.message : String(m)
            })
        }), () => {
            h = !1
        }
    }, [e, t, a, r, revision]), i ? {
        text: o.text,
        error: o.error,
        pending: o.text === null && o.error === null,
        retry: () => setRevision(value => value + 1),
        len: i.len
    } : s == null ? {
        text: null,
        error: null,
        pending: !1,
        retry: () => undefined,
        len: null
    } : {
        text: (typeof s == "string" ? formatLogText(s, r) : JSON.stringify(s, null, 2)!),
        error: null,
        pending: !1,
        retry: () => undefined,
        len: null
    }
}
function LogField({
    accountId: e,
    session: t,
    name: r,
    value: s
}:{accountId:string;session:string;name:string;value:unknown}) {
    const {
        text: i,
        error: a,
        pending: o,
        retry,
        len: u
    } = useLogField(e, t, r, s), [d, h] = p.useState("idle"), m = p.useRef<number|null>(null);
    p.useEffect(() => () => {
        m.current !== null && window.clearTimeout(m.current)
    }, []);
    const x = p.useCallback(async () => {
        if (i !== null) {
            try {
                await Tf(i), h("ok")
            } catch {
                h("fail")
            }
            m.current !== null && window.clearTimeout(m.current), m.current = window.setTimeout(() => h("idle"), 1500)
        }
    }, [i]);
    return <div className={"mb-2"}>{<div className={"flex items-center gap-2 mb-1"}>{<div className={"text-[12px] text-[var(--ink-3)] flex-1 truncate"}>{r}</div>}{<button type={"button"} onClick={() => void x()} disabled={i === null} className={"text-[12px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)] hover:text-[var(--ink-2)] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"}>{d === "ok" ? "已复制" : d === "fail" ? "失败" : "复制"}</button>}</div>}{a !== null && <LoadError compact message={a} onRetry={retry} />}{a === null && o && <DataPanelSkeleton label={`正在读取内容${u != null ? `（${u}B）` : ""}`} columns={1} rows={4} />}{a === null && !o && i === null && <span className={"text-[12.5px] text-[var(--ink-3)]"}>{"—"}</span>}{a === null && !o && i !== null && <pre className={"text-[12px] leading-relaxed whitespace-pre-wrap break-all max-h-[45vh] overflow-auto bg-[var(--mute-bg)] rounded p-2 text-[var(--ink-2)]"}>{i}</pre>}</div>
}
function ConsoleLogsPanel({
    accountId: e,
    session: t
}:LogPanelProps) {
    const r = useConsoleLogs(e, t),
        s = p.useRef<HTMLDivElement|null>(null),
        i = p.useCallback(() => {
            const o = s.current;
            o && o.scrollHeight - o.scrollTop - o.clientHeight < 60 && r.loadMore()
        }, [r]),
        a = r.detail ? Object.entries(r.detail).filter(([o]) => o !== "id" && o !== "_wid") : [];
    return <div className={"flex flex-col gap-3 flex-1 min-h-0"}>{<div className={"flex flex-wrap gap-1 shrink-0"}>{LOG_MODULES.map(o => <button type={"button"} onClick={() => r.setMode(o.key)} className={`text-[12px] px-2 py-1 rounded border transition-colors ${r.mode===o.key?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)]"}`} key={o.key}>{o.label}</button>)}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)] leading-relaxed shrink-0"}>{r.module.blurb}</div>}{<div className={"flex flex-wrap items-center gap-2 shrink-0"}>{r.module.filters.map(o => {
                var u;
                return o.kind === "select" ? <select value={r.filter[o.key] ?? ""} onChange={d => r.setFilter({
                        ...r.filter,
                        [o.key]: d.target.value
                    })} className={"text-[12.5px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)]"} key={o.key}>{(u = o.options) == null ? void 0 : u.map(d => <option value={d.value} key={d.value}>{d.label}</option>)}</select> : <input value={r.filter[o.key] ?? ""} placeholder={o.placeholder} onChange={d => r.setFilter({
                        ...r.filter,
                        [o.key]: d.target.value
                    })} className={"text-[12.5px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] w-[160px]"} key={o.key} />
            })}{<label className={"flex items-center gap-1 text-[12px] text-[var(--ink-3)] cursor-pointer"}>{<input type={"checkbox"} checked={r.auto} onChange={o => r.setAuto(o.target.checked)} />}{"自动刷新"}</label>}{<button type={"button"} onClick={() => void r.refresh()} disabled={r.loading} className={"text-[12px] px-2 py-1 rounded border border-[var(--rule)] text-[var(--ink-2)] hover:bg-[var(--mute-bg)] disabled:opacity-50"}>{"刷新"}</button>}{<span className={"text-[12px] text-[var(--ink-3)] tabular-nums"}>{r.items.length}{" 条"}</span>}</div>}{r.error && <LoadError compact message={r.error} onRetry={() => void r.retry()} retrying={r.loading || r.loadingDetail} />}{<div className={"grid grid-cols-2 gap-3 flex-1 min-h-0"}>{<div ref={s} onScroll={i} className={"min-h-0 overflow-auto rounded border border-[var(--rule)]"}>{r.loading && r.items.length === 0 && <DataPanelSkeleton label="正在加载容器日志" rows={8} columns={3} />}{!r.loading && !r.error && r.items.length === 0 && <div className={"p-3 text-[12.5px] text-[var(--ink-3)] whitespace-pre-line"}>{r.module.empty}</div>}{r.items.map(o => {
                    const u = logRecordId(o),
                        d = r.selectedId === u;
                    return <button type={"button"} onClick={() => r.select(u)} className={`w-full text-left px-2 py-1.5 flex items-center gap-2 text-[12.5px] border-b border-[var(--rule)] transition-colors ${d?"bg-[var(--surface-2)]":"hover:bg-[var(--mute-bg)]"}`} key={u}>{<span className={"text-[var(--ink-3)] tabular-nums shrink-0"}>{logTimeLabel(o.time)}</span>}{<LogRowSummary mode={r.mode} row={o} />}</button>
                })}{r.loadingMore && <div className={"p-2 text-[12.5px] text-[var(--ink-3)]"}>{"载入更多…"}</div>}{r.exhausted && r.items.length > 0 && <div className={"p-2 text-[12px] text-[var(--ink-3)] text-center"}>{"— 到底了 —"}</div>}</div>}{<div className={"min-h-0 overflow-auto rounded border border-[var(--rule)] p-2"}>{r.selectedId === null && <div className={"text-[12.5px] text-[var(--ink-3)]"}>{"选一条看详情"}</div>}{r.loadingDetail && <DataPanelSkeleton label="正在加载容器日志详情" rows={4} columns={1} formFields={2} />}{!r.loadingDetail && r.detail && a.map(([o, u]) => <LogField accountId={e} session={t} name={o} value={u} key={`${r.selectedId}:${o}`} />)}</div>}</div>}</div>
}
// xterm (~320KB) is only needed once a Docker terminal opens; load it on demand.
let xtermModule: Promise<typeof import('@xterm/xterm')> | null = null;
const loadXterm = () => xtermModule ??= import('@xterm/xterm');
function TerminalPanel({
    accountId: e,
    session: t,
    kind: r
}:TerminalPanelProps) {
    const s = p.useRef<HTMLDivElement|null>(null),
        i = p.useRef<yZ|null>(null),
        a = p.useRef<hY|null>(null),
        o = p.useRef<WebSocket|null>(null),
        [u, d] = p.useState("connecting"),
        [h, m] = p.useState<string|null>(null),
        [x, g] = p.useState(0),
        [Xterm, setXterm] = p.useState<typeof yZ | null>(null),
        B = p.useCallback(() => {
            m(null), g(_ => _ + 1)
        }, []);
    p.useEffect(() => {
        let alive = true;
        loadXterm().then(module => { if (alive) setXterm(() => module.Terminal); }, (error: unknown) => {
            xtermModule = null;
            if (alive) { d("error"); m(error instanceof Error ? error.message : "终端组件加载失败"); }
        });
        return () => { alive = false; };
    }, [x]);
    return p.useEffect(() => {
        const _ = s.current;
        if (!_ || !Xterm) return;
        d('connecting'); m(null);
        const b = new Xterm({
                convertEol: !1,
                cursorBlink: r === "pty",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 12,
                scrollback: 5e3,
                theme: {
                    background: "#0b0d10",
                    foreground: "#d6dae0"
                }
            }),
            y = new hY;
        b.loadAddon(y), b.open(_), y.fit(), i.current = b, a.current = y;
        let j = !1,
            k:WebSocket|null = null;
        const D = async () => {
            try {
                const {
                    ticket: A
                } = await VV(e);
                if (j) return;
                const G = `${window.location.protocol==="https:"?"wss":"ws"}://${window.location.host}/_console/ws/${r}?ticket=${encodeURIComponent(A!)}&session=${encodeURIComponent(t)}`;
                k = new WebSocket(G), k.binaryType = "arraybuffer", o.current = k, k.onopen = () => {
                    j || (d("open"), r === "pty" && (y.fit(), k == null || k.send(JSON.stringify({
                        type: "resize",
                        rows: b.rows,
                        cols: b.cols
                    }))), b.focus())
                }, k.onmessage = R => {
                    if (r === "pty") {
                        R.data instanceof ArrayBuffer ? b.write(new Uint8Array(R.data)) : b.write(String(R.data));
                        return
                    }
                    try {
                        const K = JSON.parse(String(R.data));
                        K.type === "result" && typeof K.data == "string" ? b.write(K.data + `\r
`) : b.write(String(R.data) + `\r
`)
                    } catch {
                        b.write(String(R.data) + `\r
`)
                    }
                }, k.onerror = () => {
                    j || (d("error"), m("WebSocket 连接失败。票可能已过期，或容器控制台未启用。"))
                }, k.onclose = R => {
                    j || (d("closed"), R.code !== 1e3 && R.code !== 1005 && m(`连接已关闭（code ${R.code}）。点「重连」再试。`))
                }
            } catch (A) {
                if (j) return;
                d("error"), m(A instanceof Error ? A.message : String(A))
            }
        };
        let O = "";
        const N = b.onData(A => {
                const z = o.current;
                if (!(!z || z.readyState !== WebSocket.OPEN)) {
                    if (r === "pty") {
                        z.send(new TextEncoder().encode(A));
                        return
                    }
                    for (const G of A) G === "\r" || G === `
` ? (b.write(`\r
`), z.send(JSON.stringify({
                        type: "line",
                        line: O
                    })), O = "") : G === "" || G === "\b" ? O.length > 0 && (O = O.slice(0, -1), b.write("\b \b")) : G >= " " && (O += G, b.write(G))
                }
            }),
            S = b.onResize(({
                rows: A,
                cols: z
            }) => {
                const G = o.current;
                r === "pty" && G && G.readyState === WebSocket.OPEN && G.send(JSON.stringify({
                    type: "resize",
                    rows: A,
                    cols: z
                }))
            });
        let E = 0;
        const M = new ResizeObserver(() => {
            cancelAnimationFrame(E), E = requestAnimationFrame(() => {
                try {
                    y.fit()
                } catch {}
            })
        });
        return M.observe(_), D(), () => {
            j = !0, M.disconnect(), cancelAnimationFrame(E), N.dispose(), S.dispose();
            try {
                k == null || k.close()
            } catch {}
            o.current = null, b.dispose(), i.current = null, a.current = null
        }
    }, [e, t, r, x, Xterm]), <div className={"flex flex-col gap-2 flex-1 min-h-0"}>{<div className={"flex items-center gap-2 shrink-0"}>{<span className={"w-[6px] h-[6px] rounded-full shrink-0"} style={{
                    background: u === "open" ? "var(--ok)" : u === "connecting" ? "var(--warn)" : "var(--err)"
                }} />}{<span className={"text-[12px] text-[var(--ink-3)]"}>{CONNECTION_LABELS[u]}</span>}{u !== "open" && <button type={"button"} onClick={B} className={"text-[12px] px-2 py-[2px] rounded border border-[var(--rule)] text-[var(--ink-2)] hover:bg-[var(--mute-bg)]"}>{"重连"}</button>}</div>}{h && <div className={"text-[12.5px] text-[var(--err)] leading-relaxed shrink-0"}>{h}</div>}{<div className={"relative flex-1 min-h-0 rounded border border-[var(--rule)] overflow-hidden bg-[#0b0d10]"}>{<div ref={s} className={"absolute inset-0"} />}{u === "connecting" && <SkeletonRegion label="正在连接容器终端" className="absolute inset-0 pointer-events-none space-y-3 bg-[#0b0d10] p-4"><SkeletonText width="45%" /><Skeleton className="h-3 w-2/3 cg-skeleton-inset" /><Skeleton className="h-3 w-1/2 cg-skeleton-inset" /></SkeletonRegion>}</div>}</div>
}
function SessionCard({
    session: e,
    busy: t,
    onRestart: r,
    onRemove: s
}:SessionCardProps) {
    const i = e.bootstrapUsage;
    return <div className={"rounded border border-[var(--rule)] p-2 mb-2"}>{<div className={"flex items-center gap-2 mb-1.5"}>{<span className={"text-[12px] text-[var(--ink-3)] border border-[var(--rule)] rounded w-[18px] h-[18px] flex items-center justify-center bg-[var(--surface)] shrink-0"}>{e.index}</span>}{<ConsoleBadge tone={SESSION_STATE_TONES[e.state] ?? "mute"}>{e.state}</ConsoleBadge>}{<button type={"button"} title={"点击复制完整 sessionId"} onClick={() => {
                    var a;
                    return void((a = navigator.clipboard) == null ? void 0 : a.writeText(e.gatewaySessionId))
                }} className={"text-[12.5px] text-[var(--ink-2)] flex-1 truncate text-left hover:text-[var(--ink)]"}>{shortSessionId(e.gatewaySessionId)}</button>}{<ConsoleButton variant={"ghost"} size={"sm"} disabled={t} onClick={r}>{"重启"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} disabled={t} onClick={s}>{"删除"}</ConsoleButton>}</div>}{<div className={"grid grid-cols-4 gap-x-3 gap-y-0.5 text-[12px] text-[var(--ink-3)]"}>{<span>{"pid "}{e.pid ?? "—"}</span>}{<span>{e.alive ? "alive" : "dead"}</span>}{<span>{"gen "}{e.generation}</span>}{<span>{"srv :"}{e.serverPort ?? "—"}</span>}</div>}{e.workdir && <div className={"text-[12px] text-[var(--ink-3)] truncate mt-0.5"}>{e.workdir}</div>}{i && <div className={"text-[12px] text-[var(--ink-3)] mt-0.5"}>{"bootstrap: "}{i.model}{" · in "}{i.inputTokens}{" / out "}{i.outputTokens}{" "}{"· cache "}{i.cacheReadInputTokens}{"r/"}{i.cacheCreationInputTokens}{"w"}{" "}{"· 尝试 "}{i.sdkAttempts}</div>}{e.lastError && <div className={"text-[12px] text-[var(--err)] mt-1 break-all"}>{e.lastError.code}{": "}{e.lastError.message}</div>}</div>
}
function DockerConsole({
    accountId: e
}:DockerConsoleProps) {
    const sessionGeneration = p.useRef(0);
    const [t, r] = p.useState<ConsoleTab>("sessions"), [s, i] = p.useState<ConsoleSessionRecord[]|null>(null), [a, o] = p.useState<string|null>(null), [u, d] = p.useState(!1), [h, m] = p.useState<string|null>(null), x = p.useCallback(async () => {
        const generation = sessionGeneration.current;
        m(null);
        try {
            const b = (await qV(e)).sessions ?? [];
            if (generation !== sessionGeneration.current) return;
            i(b), m(null), o(y => {
                var j, k;
                return y && b.some(D => D.gatewaySessionId === y) ? y : ((j = b.find(D => D.ready)) == null ? void 0 : j.gatewaySessionId) ?? ((k = b[0]) == null ? void 0 : k.gatewaySessionId) ?? null
            })
        } catch (_) {
            if (generation === sessionGeneration.current) m(_ instanceof Error ? _.message : String(_))
        }
    }, [e]);
    p.useEffect(() => {
        sessionGeneration.current += 1; i(null); o(null); void x();
        return () => { sessionGeneration.current += 1; };
    }, [x]), p.useEffect(() => {
        if (t !== "sessions" || u) return;
        const _ = setInterval(() => {
            x()
        }, SESSION_POLL_MS);
        return () => clearInterval(_)
    }, [t, u, x]);
    const g = p.useCallback(async (_:"restart"|"remove", b:ConsoleSessionRecord) => {
            const y = _ === "restart" ? "重启" : "删除",
                j = _ === "restart" ? "进程会被终止并用同一槽位重新拉起，sessionId 会变。" : "该会话进程会被终止。";
            if (window.confirm(`确认${y}会话 #${b.index}？

${j}`)) {
                d(!0), m(null);
                try {
                    _ === "restart" ? await KV(e, b.index) : await WV(e, b.index), await x()
                } catch (k) {
                    m(k instanceof Error ? k.message : String(k))
                } finally {
                    d(!1)
                }
            }
        }, [e, x]),
        B = (s == null ? void 0 : s.filter(_ => _.ready)) ?? [];
    return <div className={"flex h-full min-h-0 flex-col"}>{<div className={"flex items-center justify-between pb-3 shrink-0"}>{<div className={"text-[12.5px] text-[var(--ink-2)]"}>{"容器控制台"}</div>}{<div className={"flex gap-1"}>{CONSOLE_TABS.map(_ => <button type={"button"} onClick={() => r(_.value)} className={`text-[12px] px-2 py-1 rounded border transition-colors ${t===_.value?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)]"}`} key={_.value}>{_.label}</button>)}</div>}</div>}{h && <div className={"text-[12.5px] text-[var(--err)] mb-2 leading-relaxed shrink-0"}><LoadError compact message={h} onRetry={() => void x()} />{<div className={"text-[var(--ink-3)] mt-1"}>{"若提示 docker_console_unavailable：容器尚未创建，或部署未开"}{<span className={"font-mono"}>{" CLAUDE_DOCKER_CONSOLE_ENABLED"}</span>}{"（改这个开关需重建容器）。"}</div>}</div>}{s !== null && s.length === 0 && !h && <div className={"text-[12.5px] text-[var(--ink-3)] shrink-0"}>{"该账号当前没有容器会话。"}</div>}{s === null && !h && <DataPanelSkeleton label="正在加载容器会话" columns={3} rows={5} />}{t === "sessions" && <div className={"flex-1 min-h-0 overflow-auto"}>{s == null ? void 0 : s.map(_ => <SessionCard session={_} busy={u} onRestart={() => void g("restart", _)} onRemove={() => void g("remove", _)} key={_.gatewaySessionId} />)}</div>}{t !== "sessions" && s !== null && <div className={"flex flex-1 min-h-0 flex-col"}>{B.length > 1 && <div className={"flex items-center gap-2 mb-2 shrink-0"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"会话"}</span>}{<select value={a ?? ""} onChange={_ => o(_.target.value)} className={"text-[12.5px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)]"}>{B.map(_ => <option value={_.gatewaySessionId} key={_.gatewaySessionId}>{"#"}{_.index}{" · "}{shortSessionId(_.gatewaySessionId)}</option>)}</select>}</div>}{a === null || B.length === 0 ? <div className={"text-[12.5px] text-[var(--ink-3)]"}>{"没有就绪的会话可连接。"}</div> : t === "logs" ? <ConsoleLogsPanel accountId={e} session={a} /> : <Fragment>{t === "pty" && <div className={"text-[12px] text-[var(--warn)] mb-2 leading-relaxed shrink-0"}>{"终端是对容器内 claude 进程的**完全交互控制**；REPL 可在其中执行任意 JS。 操作会被记入审计日志。"}</div>}{<TerminalPanel accountId={e} session={a} kind={t === "pty" ? "pty" : "repl"} />}</Fragment>}</div>}</div>
}
return {DockerConsole,SessionCard,TerminalPanel,ConsoleLogsPanel,LogField,LogRowSummary,useConsoleLogs,useLogField};
}
