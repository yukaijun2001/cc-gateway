import * as p from 'react';
import {Fragment} from 'react';
import {LoadError, SkeletonText} from '../../components/skeleton.tsx';
import {invoicesResources} from '../../api/extended-resources.ts';
import {ConsoleButton,ConsoleToggle,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleBadge,FieldLabel,ConsoleInput,ConsoleSelect} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {ConsoleTable} from '../../components/console-controls.tsx';
import type {ConsoleColumn} from '../../components/console-controls.tsx';
import type {ModelPricing,ModelPricingDraft,BillingFailure,ModelPricingDependencies} from './model-pricing-types.ts';
import {KT,S6,WT} from './model-pricing-helpers.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createModelPricingPage({At}: ModelPricingDependencies) {
function ModelPricingPage() {
    const [loaded, setLoaded] = p.useState(false);
    const [failuresLoading, setFailuresLoading] = p.useState(false), [failuresError, setFailuresError] = p.useState("");
    const loadFailures = p.useCallback(async () => {
        setFailuresLoading(true); setFailuresError("");
        try { const result = await invoicesResources.listBillingEvaluationFailures<{failures: BillingFailure[]}>(); D(result.failures.map(row => ({...row, id: row.trace_id}))); }
        catch (cause) { setFailuresError(cause instanceof Error ? cause.message : "加载待核对计费失败"); }
        finally { setFailuresLoading(false); }
    }, []);
    const [e, t] = p.useState<ModelPricing[]>([]), [r, s] = p.useState(!0), [i, a] = p.useState<string | null>(null), [o, u] = p.useState<ModelPricing | null>(null), [d, h] = p.useState(!1), [m, x] = p.useState(WT), [g, B] = p.useState(!1), [_, b] = p.useState('{"p":100000,"c":1000,"len":100000,"cr":0,"cc":0,"cc1h":0}'), [y, j] = p.useState(""), [k, D] = p.useState<BillingFailure[] | null>(null), O = p.useCallback(async () => {
        s(!0), a(null);
        try {
            const P = await invoicesResources.listModelPricing<{model_pricing?: ModelPricing[]}>();
            t(P.model_pricing ?? []); setLoaded(true)
        } catch (P) {
            a((P as {message?: string} | null)?.message ?? "加载失败")
        } finally {
            s(!1)
        }
    }, []);
    p.useEffect(() => {
        O()
    }, [O]);
    useConsoleHydration(['/admin/invoices/model-pricing'], ([value]) => { t((value as {model_pricing?:ModelPricing[]}).model_pricing ?? []); setLoaded(true); s(false); });
    useConsoleRefresh(O);

    function N() {
        u(null), h(!0), x(WT)
    }

    function S(P: ModelPricing) {
        var I;
        u(P), h(!1), x({
            billing_expression: P.billing_expression ?? "",
            model_pattern: P.model_pattern,
            input_mtok: String(P.input_mtok),
            output_mtok: String(P.output_mtok),
            cache_read_mtok: String(P.cache_read_mtok),
            cache_write_mtok: String(P.cache_write_mtok),
            cache_write_1h_mtok: String(P.cache_write_1h_mtok),
            effective_from: ((I = P.effective_from) == null ? void 0 : I.slice(0, 10)) ?? S6(),
            effort_enabled: P.effort_enabled === !0,
            effort_levels: Array.isArray(P.effort_levels) ? P.effort_levels : [],
            default_effort: P.default_effort ?? null,
            inject_default_effort: P.inject_default_effort === !0
        })
    }

    function E() {
        u(null), h(!1)
    }

    function M(P: string) {
        const I = e.find($ => $.model_pattern === P.trim());
        x($ => ({
            ...$,
            model_pattern: P,
            ...I ? {
                effort_enabled: I.effort_enabled,
                effort_levels: I.effort_levels,
                default_effort: I.default_effort,
                inject_default_effort: I.inject_default_effort
            } : {
                effort_enabled: !1,
                effort_levels: [],
                default_effort: null,
                inject_default_effort: !1
            }
        }))
    }
    async function A() {
        if (m.effort_enabled && m.effort_levels.length === 0) {
            await At.alert("请至少选择一个 Effort 等级");
            return
        }
        if (m.inject_default_effort && !m.default_effort) {
            await At.alert("自动补齐时必须选择缺省 Effort");
            return
        }
        B(!0);
        try {
            const P = {
                billing_expression: m.billing_expression.trim() || null,
                effort_enabled: m.effort_enabled,
                effort_levels: m.effort_levels,
                default_effort: m.default_effort,
                inject_default_effort: m.inject_default_effort
            };
            o ? await invoicesResources.updateModelPricingById(o.id, {
                    input_mtok: Number(m.input_mtok),
                    output_mtok: Number(m.output_mtok),
                    cache_read_mtok: Number(m.cache_read_mtok),
                    cache_write_mtok: Number(m.cache_write_mtok),
                    cache_write_1h_mtok: Number(m.cache_write_1h_mtok),
                    effective_from: m.effective_from,
                    ...P
                }) : await invoicesResources.createModelPricing({
                    model_pattern: m.model_pattern,
                    input_mtok: Number(m.input_mtok),
                    output_mtok: Number(m.output_mtok),
                    cache_read_mtok: Number(m.cache_read_mtok),
                    cache_write_mtok: Number(m.cache_write_mtok),
                    cache_write_1h_mtok: Number(m.cache_write_1h_mtok),
                    effective_from: m.effective_from,
                    ...P
                }), E(), await O()
        } catch (P) {
            await At.alert((P as {message?: string} | null)?.message ?? "保存失败")
        } finally {
            B(!1)
        }
    }
    async function z(P: ModelPricing) {
        var Y, V;
        const $ = e.filter(W => W.model_pattern === P.model_pattern).length === 1 ? `删除 ${P.model_pattern} 在 ${(Y=P.effective_from)==null?void 0:Y.slice(0,10)} 的定价？这是该模型最后一条定价，Effort 能力配置会一并删除。` : `删除 ${P.model_pattern} 在 ${(V=P.effective_from)==null?void 0:V.slice(0,10)} 的定价？`;
        if (await At.confirm($, {
                danger: !0
            })) try {
            await invoicesResources.removeModelPricingById(P.id), await O()
        } catch (W) {
            await At.alert((W as {message?: string} | null)?.message ?? "删除失败")
        }
    }

    function G(P: boolean) {
        x(I => ({
            ...I,
            effort_enabled: P,
            effort_levels: P && I.effort_levels.length === 0 ? ["low", "medium", "high"] : P ? I.effort_levels : [],
            default_effort: P ? I.default_effort ?? "high" : null,
            inject_default_effort: P ? I.inject_default_effort : !1
        }))
    }

    function R(P: string, I: boolean) {
        x($ => {
            const Y = I ? KT.filter(W => W === P || $.effort_levels.includes(W)) : $.effort_levels.filter(W => W !== P),
                V = $.default_effort && Y.includes($.default_effort) ? $.default_effort : Y.includes("high") ? "high" : Y[0] ?? null;
            return {
                ...$,
                effort_levels: Y,
                default_effort: V,
                inject_default_effort: Y.length > 0 && $.inject_default_effort
            }
        })
    }
    const K: ConsoleColumn<ModelPricing>[] = [{
        key: "model_pattern",
        header: "模型",
        render: P => <div className={"flex items-center gap-1.5 whitespace-nowrap"}>{<span className={"font-mono text-[var(--ink)]"}>{P.model_pattern}</span>}{P.billing_expression && <ConsoleBadge tone={"info"}>{"表达式计费"}</ConsoleBadge>}{P.source === "license" && <ConsoleBadge tone={"info"}>{"授权中心"}</ConsoleBadge>}</div>
    }, {
        key: "effort",
        header: "Effort",
        render: P => P.effort_enabled ? <div className={"flex items-center gap-1.5 whitespace-nowrap"}>{<ConsoleBadge tone={"ok"}>{P.effort_levels.join(" / ")}</ConsoleBadge>}{P.inject_default_effort && P.default_effort && <ConsoleBadge tone={"info"}>{"缺省 "}{P.default_effort}</ConsoleBadge>}</div> : <ConsoleBadge tone={"mute"}>{"未启用"}</ConsoleBadge>
    }, {
        key: "input_mtok",
        header: "Input / MTok",
        render: P => <span className={"tabular-nums"}>{Number(P.input_mtok).toFixed(4)}</span>
    }, {
        key: "output_mtok",
        header: "Output / MTok",
        render: P => <span className={"tabular-nums"}>{Number(P.output_mtok).toFixed(4)}</span>
    }, {
        key: "cache_read_mtok",
        header: "CacheR / MTok",
        render: P => <span className={"tabular-nums"}>{Number(P.cache_read_mtok).toFixed(4)}</span>
    }, {
        key: "cache_write_mtok",
        header: "CacheW / MTok",
        render: P => <span className={"tabular-nums"}>{Number(P.cache_write_mtok).toFixed(4)}</span>
    }, {
        key: "cache_write_1h_mtok",
        header: "CacheW1h / MTok",
        render: P => <span className={"tabular-nums"}>{Number(P.cache_write_1h_mtok).toFixed(4)}</span>
    }, {
        key: "effective_from",
        header: "生效日",
        render: P => {
            var I;
            return <span className={"font-mono"}>{((I = P.effective_from) == null ? void 0 : I.slice(0, 10)) ?? "-"}</span>
        }
    }, {
        key: "actions",
        header: "",
        render: P => <div className={"flex items-center gap-1 whitespace-nowrap"}>{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => S(P)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} className={"text-[var(--err)]"} disabled={P.source === "license"} title={P.source === "license" ? "授权中心发布的费率，请在价格中心停用" : void 0} onClick={() => z(P)}>{"删除"}</ConsoleButton>}</div>
    }];
    return <div className={"space-y-3"} aria-busy={r}>{<div className={"flex items-center justify-between"}>{<div className={"text-[13px] text-[var(--ink-3)]"}>{"共 "}{r && !loaded ? <SkeletonText width="3em" /> : i && e.length === 0 ? "—" : e.length}{" 条定价记录"}</div>}{<div className={"flex gap-2"}>{<ConsoleButton size={"sm"} onClick={() => { D([]); void loadFailures(); }}>{"待核对计费"}</ConsoleButton>}{<ConsoleButton variant={"primary"} size={"sm"} onClick={N}>{"新建定价"}</ConsoleButton>}</div>}</div>}{i && e.length > 0 && <LoadError message={i} onRetry={() => void O()} compact />}{<div className={"border border-[var(--rule)] rounded-[12px] overflow-hidden"}>{<ConsoleTable rows={e} columns={K} loading={r && !loaded} error={i} onRetry={() => void O()} emptyLabel={"暂无定价。"} />}</div>}{<ConsoleModal open={k !== null} onClose={() => D(null)} title={"待核对计费（最近 100 条）"} size={"lg"}>{<p className={"mb-3 text-xs"}>{"这些请求的费用尚未最终结算。请根据请求用量、预扣金额和原规则核对；修正规则不会自动再次扣费。"}</p>}{<ConsoleTable rows={k ?? []} loading={failuresLoading} error={failuresError} onRetry={() => void loadFailures()} columns={[{
                    key: "trace_id",
                    header: "请求",
                    render: P => <span className={"font-mono text-xs"}>{P.trace_id}</span>
                }, {
                    key: "model",
                    header: "模型",
                    render: P => {
                        var I;
                        return ((I = P.usage_snapshot) == null ? void 0 : I.model) ?? "—"
                    }
                }, {
                    key: "prebill_usd",
                    header: "已预扣",
                    render: P => `$${P.prebill_usd}`
                }, {
                    key: "error",
                    header: "原因",
                    render: P => P.error
                }]} emptyLabel={"没有待核对计费。"} />}</ConsoleModal>}{<ConsoleModal open={o !== null || d} onClose={E} title={o ? `编辑 ${o.model_pattern}` : "新建模型配置"} size={"lg"} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={E}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={g || !m.model_pattern} onClick={A}>{g ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-5"}>{<section className={"space-y-3"}>{<FieldLabel label={"计费表达式（留空使用固定单价）"}>{<textarea className={"w-full rounded border p-2 text-xs"} rows={5} maxLength={4096} value={m.billing_expression} onChange={P => {
                                x(I => ({
                                    ...I,
                                    billing_expression: P.target.value
                                })), j("")
                            }} placeholder={'v1:len <= 100000 ? tier("standard", p*2+c*10) : tier("long", p*4+c*20)'} />}</FieldLabel>}{<p className={"text-xs text-[var(--ink-3)]"}>{"表达式独立决定价格，单价单位为美元/百万 token。p 为未缓存输入，c 为输出，cr 为缓存读，cc 为缓存写总量，cc1h 为其中 1h 部分，5m 写量应使用 cc-cc1h；len 保留现有表达式长度规则。支持条件判断、min/max 和白名单参数 speed、service_tier、stream、output_config.effort、thinking.type。"}</p>}{m.model_pattern === "claude-fable-5-2" && <p className={"text-xs text-[var(--ink-3)]"}>{"Fable 5.2 表格单价为 Standard；内置表达式包含 Fast×2、Batch×0.5，且两者互斥。试算可在 JSON 的 request 中填写 speed: fast 或 service_tier: batch。实际 Messages 调用按上游 usage.speed 结算；Batch 仅用于异步批处理费率试算，当前同步接口不执行 Batch。"}</p>}{<FieldLabel label={"试算 token JSON"}>{<textarea className={"w-full rounded border p-2 text-xs"} rows={2} value={_} onChange={P => b(P.target.value)} />}</FieldLabel>}{<ConsoleButton size={"sm"} disabled={!m.billing_expression.trim()} onClick={async () => {
                            try {
                                const P = JSON.parse(_),
                                    I = await invoicesResources.createModelPricingPreview<{cost: number | string;tier?: string | null}>({
                                            billing_expression: m.billing_expression,
                                            tokens: P.tokens ?? P,
                                            request: P.request
                                        });
                                j(`金额 $${I.cost}；档位 ${I.tier??"未标记"}（未乘分组倍率）`)
                            } catch (P) {
                                j((P as {message?: string} | null)?.message ?? "试算失败")
                            }
                        }}>{"试算表达式"}</ConsoleButton>}{y && <p className={"text-xs"}>{y}</p>}</section>}{<section className={"space-y-3"}>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"模型能力"}</div>}{<div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>{<FieldLabel label={"模型 Pattern"}>{<ConsoleInput value={m.model_pattern} disabled={!!o} onChange={P => M(P.target.value)} placeholder={"claude-sonnet-4-6"} />}</FieldLabel>}{<div className={"flex items-end pb-1"}>{<ConsoleToggle label={"支持 Effort"} checked={m.effort_enabled} onChange={P => G(P.target.checked)} />}</div>}{<FieldLabel label={"支持等级"} className={"sm:col-span-2"}>{<div className={"flex min-h-8 flex-wrap items-center gap-3"}>{KT.map(P => <ConsoleCheckbox label={P} disabled={!m.effort_enabled} checked={m.effort_levels.includes(P)} onChange={I => R(P, I.target.checked)} key={P} />)}</div>}</FieldLabel>}{<FieldLabel label={"缺省 Effort"}>{<ConsoleSelect disabled={!m.effort_enabled || m.effort_levels.length === 0} value={m.default_effort ?? ""} onChange={P => {
                                    const I = P.target.value || null;
                                    x($ => ({
                                        ...$,
                                        default_effort: I,
                                        inject_default_effort: I ? $.inject_default_effort : !1
                                    }))
                                }}>{<option value={""}>{"不设置"}</option>}{m.effort_levels.map(P => <option value={P} key={P}>{P}</option>)}</ConsoleSelect>}</FieldLabel>}{<div className={"flex items-end pb-1"}>{<ConsoleToggle label={"缺失时自动补齐"} disabled={!m.effort_enabled || !m.default_effort} checked={m.inject_default_effort} onChange={P => x({
                                    ...m,
                                    inject_default_effort: P.target.checked
                                })} />}</div>}</div>}</section>}{<section className={"space-y-3 border-t border-[var(--rule)] pt-4"}>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"模型价格"}</div>}{<div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>{<FieldLabel label={"生效日"}>{<ConsoleInput type={"date"} value={m.effective_from} onChange={P => x({
                                    ...m,
                                    effective_from: P.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Input / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} disabled={!!m.billing_expression.trim()} value={m.input_mtok} onChange={P => x({
                                    ...m,
                                    input_mtok: P.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Output / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} disabled={!!m.billing_expression.trim()} value={m.output_mtok} onChange={P => x({
                                    ...m,
                                    output_mtok: P.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Read / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} disabled={!!m.billing_expression.trim()} value={m.cache_read_mtok} onChange={P => x({
                                    ...m,
                                    cache_read_mtok: P.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Write / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} disabled={!!m.billing_expression.trim()} value={m.cache_write_mtok} onChange={P => x({
                                    ...m,
                                    cache_write_mtok: P.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Write 1h / MTok"} hint={"通常 = Input×2"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} disabled={!!m.billing_expression.trim()} value={m.cache_write_1h_mtok} onChange={P => x({
                                    ...m,
                                    cache_write_1h_mtok: P.target.value
                                })} />}</FieldLabel>}</div>}</section>}</div>}</ConsoleModal>}</div>
}
return {ModelPricingPage};
}
