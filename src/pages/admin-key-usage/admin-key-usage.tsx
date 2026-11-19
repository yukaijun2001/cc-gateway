import * as p from 'react';
import {Fragment} from 'react';
import {LoadError, SkeletonMetricGrid, SkeletonText} from '../../components/skeleton.tsx';
import {monitoringResources} from '../../api/extended-resources.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {ConsoleTable,ConsoleBadge,FieldLabel,ConsoleInput,ConsoleSelect,ConsoleToolbar,MetricGrid} from '../../components/console-controls.tsx';
import type {ConsoleColumn} from '../../components/console-controls.tsx';
import {oP,cP,uP,Ure,zre} from './admin-key-usage-helpers.ts';
import type {AdminKeyUsageResult,AdminKeyUsageRow} from './admin-key-usage-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function AdminKeyUsagePage() {
    const requestSequence = p.useRef(0);
    const [e, t] = p.useState("today"), [r, s] = p.useState(""), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState("all"), [m, x] = p.useState("cost"), [g, B] = p.useState("desc"), [_, b] = p.useState(1), [y, j] = p.useState<AdminKeyUsageResult | null>(null), [k, D] = p.useState(!0), [O, N] = p.useState<string | null>(null), S = p.useMemo(() => {
        if (e === "custom" && (!r || !i)) return null;
        const R = new URLSearchParams;
        return R.set("range", e), R.set("page", String(_)), R.set("limit", "50"), R.set("sort", m), R.set("direction", g), o.trim() && R.set("q", o.trim()), d !== "all" && R.set("status", d), e === "custom" && (r && R.set("from", new Date(r).toISOString()), i && R.set("to", new Date(i).toISOString())), R.toString()
    }, [g, r, _, o, e, m, d, i]), E = p.useCallback(async () => {
        if (!S) {
            N("请选择完整的自定义时间范围"); D(false);
            return
        }
        const sequence = ++requestSequence.current;
        if (!y) D(!0); N(null);
        try {
            const R = await monitoringResources.keyUsage<AdminKeyUsageResult>(S);
            if (sequence === requestSequence.current) j(R)
        } catch (R) {
            if (sequence === requestSequence.current) N(R instanceof Error ? R.message : "Failed to load key usage")
        } finally {
            if (sequence === requestSequence.current) D(!1)
        }
    }, [S]);
    p.useEffect(() => {
        E();
        return () => { requestSequence.current++; };
    }, [E]);
    useConsoleHydration(S ? [`/admin/usage/keys?${S}`] : [], ([value]) => { j(value as AdminKeyUsageResult); D(false); });
    useConsoleRefresh(E);

    function M(R: string) {
        m === R ? B(K => K === "desc" ? "asc" : "desc") : (x(R), B("desc")), b(1)
    }

    function A(R: string, K: string) {
        const P = m === R;
        return <button type={"button"} onClick={() => M(R)} className={`inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[12px] ${P?"text-[var(--ink)]":"text-[var(--ink-3)] hover:text-[var(--ink)]"}`}>{K}{<span className={"text-[12px]"}>{P ? g === "desc" ? "↓" : "↑" : "↕"}</span>}</button>
    }
    const z: ConsoleColumn<AdminKeyUsageRow>[] = [{
            key: "name",
            header: A("name", "Key"),
            render: R => <div className={"flex flex-col min-w-0"}>{<span className={"font-medium text-[14px] text-[var(--ink)] truncate"}>{R.name}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{R.token_mask}</span>}</div>
        }, {
            key: "owner",
            header: A("owner", "用户"),
            render: R => <div className={"flex flex-col min-w-0"}>{<span className={"text-[13px] text-[var(--ink)] truncate"}>{R.email}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{R.username}</span>}</div>
        }, {
            key: "status",
            header: A("status", "状态"),
            render: R => <ConsoleBadge tone={Ure(R.status)}>{zre(R.status)}</ConsoleBadge>
        }, {
            key: "requests",
            header: A("requests", "请求"),
            className: "text-right",
            render: R => <span className={"tabular-nums"}>{R.request_count.toLocaleString()}</span>
        }, {
            key: "tokens",
            header: A("tokens", "Tokens"),
            className: "text-right",
            render: R => <span className={"tabular-nums"} title={R.total_tokens.toLocaleString()}>{oP(R.total_tokens)}</span>
        }, {
            key: "cost",
            header: A("cost", "费用"),
            className: "text-right",
            render: R => <span className={"tabular-nums"}>{cP(R.total_cost)}</span>
        }, {
            key: "last_used",
            header: A("last_used", "最近使用"),
            render: R => <span className={"text-[12.5px] text-[var(--ink-3)]"}>{uP(R.last_used_at)}</span>
        }, {
            key: "created_at",
            header: A("created_at", "创建时间"),
            render: R => <span className={"text-[12.5px] text-[var(--ink-3)]"}>{uP(R.created_at)}</span>
        }],
        G = y == null ? void 0 : y.summary;
    return <div className={"max-w-[1280px] mx-auto space-y-6"} aria-busy={k}>{<header className={"flex items-end justify-between gap-4 flex-wrap"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"Key 用量"}</h1>}{<p className={"text-[14px] text-[var(--ink-3)] mt-1"}>{"按接入 Key 查询请求量、Token 和费用。"}</p>}</div>}</header>}{!y ? O && !k ? null : <SkeletonMetricGrid labels={["Key 数量", "请求数", "Tokens", "费用"]} /> : <MetricGrid cols={4} items={[{
                label: "Key 数量",
                value: ((G == null ? void 0 : G.total_keys) ?? 0).toLocaleString(),
                sub: "当前筛选"
            }, {
                label: "请求数",
                value: ((G == null ? void 0 : G.total_requests) ?? 0).toLocaleString(),
                sub: "时间范围内"
            }, {
                label: "Tokens",
                value: oP((G == null ? void 0 : G.total_tokens) ?? 0),
                sub: ((G == null ? void 0 : G.total_tokens) ?? 0).toLocaleString()
            }, {
                label: "费用",
                value: cP((G == null ? void 0 : G.total_cost) ?? 0),
                sub: "计费价"
            }]} />}{<ConsoleToolbar>{<FieldLabel label={"时间"}>{<ConsoleSelect value={e} onChange={R => {
                        t(R.target.value), b(1)
                    }}>{<option value={"today"}>{"今天"}</option>}{<option value={"24h"}>{"最近 24 小时"}</option>}{<option value={"7d"}>{"最近 7 天"}</option>}{<option value={"30d"}>{"最近 30 天"}</option>}{<option value={"all"}>{"全部历史"}</option>}{<option value={"custom"}>{"自定义"}</option>}</ConsoleSelect>}</FieldLabel>}{e === "custom" && <Fragment>{<FieldLabel label={"开始"}>{<ConsoleInput type={"datetime-local"} value={r} onChange={R => {
                            s(R.target.value), b(1)
                        }} />}</FieldLabel>}{<FieldLabel label={"结束"}>{<ConsoleInput type={"datetime-local"} value={i} onChange={R => {
                            a(R.target.value), b(1)
                        }} />}</FieldLabel>}</Fragment>}{<FieldLabel label={"状态"}>{<ConsoleSelect value={d} onChange={R => {
                        h(R.target.value), b(1)
                    }}>{<option value={"all"}>{"全部"}</option>}{<option value={"active"}>{"启用"}</option>}{<option value={"approved"}>{"已批准"}</option>}{<option value={"pending"}>{"待审核"}</option>}{<option value={"disabled"}>{"已停用"}</option>}{<option value={"suspended"}>{"已暂停"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"搜索"}>{<ConsoleInput value={o} onChange={R => {
                        u(R.target.value), b(1)
                    }} placeholder={"Key 名称 / 用户 / 邮箱 / token 前缀"} />}</FieldLabel>}{<div className={"ml-auto flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"共 "}{y ? y.total : O && !k ? "—" : <SkeletonText width="3em" />}</span>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => void E()} disabled={k}>{"刷新"}</ConsoleButton>}</div>}</ConsoleToolbar>}{O && y && <LoadError message={O} onRetry={() => void E()} compact />}{<div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<ConsoleTable rows={(y == null ? void 0 : y.items) ?? []} columns={z} loading={k && !y} error={O} onRetry={() => void E()} emptyLabel={"没有匹配的 Key。"} />}</div>}{<div className={"flex justify-end items-center gap-2"}>{<ConsoleButton size={"sm"} variant={"ghost"} disabled={_ <= 1 || k} onClick={() => b(R => Math.max(1, R - 1))}>{"上一页"}</ConsoleButton>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{_}{" / "}{(y == null ? void 0 : y.pages) ?? 1}</span>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={_ >= ((y == null ? void 0 : y.pages) ?? 1) || k} onClick={() => b(R => R + 1)}>{"下一页"}</ConsoleButton>}</div>}</div>
}
