import * as p from 'react';
import {Fragment} from 'react';
import {LoadError, SkeletonText} from '../../components/skeleton.tsx';
import {invoicesResources} from '../../api/extended-resources.ts';
import {ConsoleButton,ConsoleToggle,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleTable,ConsoleBadge,FieldLabel,ConsoleInput,ConsoleSelect} from '../../components/console-controls.tsx';
import type {ConsoleColumn} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {jP,Sne} from './license-model-helpers.ts';
import type {LicenseModel,LicenseModelDraft,LicenseModelsDialogProps} from './license-model-types.ts';
export function LicenseModelsDialog({
    open: e,
    onClose: t,
    revision: r
}: LicenseModelsDialogProps) {
    const [loaded, setLoaded] = p.useState(false);
    const [s, i] = p.useState<LicenseModel[]>([]), [a, o] = p.useState(!0), [u, d] = p.useState<string | null>(null), [h, m] = p.useState<LicenseModel | null>(null), [x, g] = p.useState<LicenseModelDraft | null>(null), [B, _] = p.useState(!1), [b, y] = p.useState<string | null>(null), j = p.useCallback(async () => {
        o(!0), d(null);
        try {
            const A = await invoicesResources.listModelPricingSourceLicense<{model_pricing?: LicenseModel[]}>();
            i(A.model_pricing ?? []); setLoaded(true)
        } catch (A) {
            d(A instanceof Error ? A.message : "同步模型配置加载失败")
        } finally {
            o(!1)
        }
    }, []);
    p.useEffect(() => {
        e && j()
    }, [j, e]);

    function k() {
        B || (m(null), g(null), y(null), t())
    }

    function D(A: LicenseModel) {
        m(A), g(Sne(A)), y(null)
    }

    function O() {
        B || (m(null), g(null), y(null))
    }

    function N(A: boolean) {
        g(z => z && {
            ...z,
            effort_enabled: A,
            effort_levels: A && z.effort_levels.length === 0 ? ["low", "medium", "high"] : A ? z.effort_levels : [],
            default_effort: A ? z.default_effort ?? "high" : null,
            inject_default_effort: A ? z.inject_default_effort : !1
        })
    }

    function S(A: string, z: boolean) {
        g(G => {
            if (!G) return G;
            const R = z ? jP.filter(P => P === A || G.effort_levels.includes(P)) : G.effort_levels.filter(P => P !== A),
                K = G.default_effort && R.includes(G.default_effort) ? G.default_effort : R.includes("high") ? "high" : R[0] ?? null;
            return {
                ...G,
                effort_levels: R,
                default_effort: K,
                inject_default_effort: R.length > 0 && G.inject_default_effort
            }
        })
    }
    async function E() {
        if (!(!h || !x)) {
            if (x.effort_enabled && x.effort_levels.length === 0) {
                y("请至少选择一个 Effort 等级");
                return
            }
            if (x.inject_default_effort && !x.default_effort) {
                y("自动补齐时必须选择缺省 Effort");
                return
            }
            _(!0), y(null);
            try {
                await invoicesResources.updateModelPricingById(h.id, {
                        enabled: x.enabled,
                        input_mtok: Number(x.input_mtok),
                        output_mtok: Number(x.output_mtok),
                        cache_read_mtok: Number(x.cache_read_mtok),
                        cache_write_mtok: Number(x.cache_write_mtok),
                        cache_write_1h_mtok: Number(x.cache_write_1h_mtok),
                        effective_from: x.effective_from,
                        effort_enabled: x.effort_enabled,
                        effort_levels: x.effort_levels,
                        default_effort: x.default_effort,
                        inject_default_effort: x.inject_default_effort
                    }), m(null), g(null), y(null), await j()
            } catch (A) {
                y(A instanceof Error ? A.message : "保存失败")
            } finally {
                _(!1)
            }
        }
    }
    const M: ConsoleColumn<LicenseModel>[] = [{
        key: "model_pattern",
        header: "模型",
        render: A => <div className={"flex items-center gap-1.5 whitespace-nowrap"}>{<span className={"font-mono text-[var(--ink)]"}>{A.model_pattern}</span>}{<ConsoleBadge tone={"info"}>{"授权中心"}</ConsoleBadge>}{!A.enabled && <ConsoleBadge tone={"warn"}>{"停用"}</ConsoleBadge>}</div>
    }, {
        key: "effort",
        header: "Effort",
        render: A => A.effort_enabled ? <div className={"flex items-center gap-1.5 whitespace-nowrap"}>{<ConsoleBadge tone={"ok"}>{A.effort_levels.join(" / ")}</ConsoleBadge>}{A.inject_default_effort && A.default_effort && <ConsoleBadge tone={"accent"}>{"缺省 "}{A.default_effort}</ConsoleBadge>}</div> : <ConsoleBadge tone={"mute"}>{"未启用"}</ConsoleBadge>
    }, {
        key: "input_mtok",
        header: "Input / MTok",
        render: A => <span className={"tabular-nums"}>{Number(A.input_mtok).toFixed(4)}</span>
    }, {
        key: "output_mtok",
        header: "Output / MTok",
        render: A => <span className={"tabular-nums"}>{Number(A.output_mtok).toFixed(4)}</span>
    }, {
        key: "effective_from",
        header: "生效日",
        render: A => <span className={"font-mono"}>{A.effective_from.slice(0, 10)}</span>
    }, {
        key: "source_revision",
        header: "Revision",
        render: A => <span className={"font-mono"}>{A.source_revision ?? "—"}</span>
    }, {
        key: "actions",
        header: "",
        render: A => <ConsoleButton size={"sm"} variant={"ghost"} onClick={() => D(A)}>{"编辑"}</ConsoleButton>
    }];
    return <Fragment>{<ConsoleModal open={e} onClose={k} title={`已同步模型配置${r==null?"":` · revision ${r}`}`} size={"full"} footer={<ConsoleButton variant={"ghost"} disabled={B} onClick={k}>{"关闭"}</ConsoleButton>}>{<div className={"space-y-3"} aria-busy={a}>{<div className={"rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[13px] leading-5 text-[var(--ink-2)]"}>{"仅显示授权中心同步到本机的模型。保存会立即热加载价格与 Effort 能力；下一次授权中心发布新的价格 revision 时会覆盖本地价格修改及模型启用状态，能力配置保留本地设置。"}</div>}{<div className={"flex items-center justify-between gap-3"}>{<span className={"text-[13px] text-[var(--ink-3)]"}>{"共 "}{a && !loaded ? <SkeletonText width="3em" /> : u && s.length === 0 ? "—" : s.length}{" 条同步配置"}</span>}{<ConsoleButton size={"sm"} variant={"default"} disabled={a} onClick={() => void j()}>{a ? "加载中…" : "重新加载"}</ConsoleButton>}</div>}{u && s.length > 0 && <LoadError message={u} onRetry={() => void j()} compact />}{<div className={"overflow-hidden rounded border border-[var(--rule)]"}>{<ConsoleTable rows={s} columns={M} loading={a && !loaded} error={u} onRetry={() => void j()} emptyLabel={"当前没有授权中心同步的模型配置。"} />}</div>}</div>}</ConsoleModal>}{<ConsoleModal open={h !== null && x !== null} onClose={O} title={`编辑模型配置 · ${(h==null?void 0:h.model_pattern)??""}`} size={"lg"} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={B} onClick={O}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={B} onClick={() => void E()}>{B ? "保存中…" : "保存并热加载"}</ConsoleButton>}</Fragment>}>{x && <div className={"space-y-5"}>{<div className={"rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[13px] leading-5 text-[var(--ink-2)]"}>{"该模型价格来自授权中心。此处修改作为本地即时调整，下一次授权中心发布新的价格 revision 时会覆盖本地价格修改及模型启用状态。"}</div>}{b && <div className={"rounded border border-[var(--err)] px-3 py-2 text-[13px] text-[var(--err)]"}>{b}</div>}{<section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"模型能力"}</div>}{<div className={"mt-1 text-[12.5px] text-[var(--ink-3)]"}>{h == null ? void 0 : h.model_pattern}</div>}</div>}{<ConsoleToggle label={"启用模型"} checked={x.enabled} onChange={A => g(z => z && {
                                ...z,
                                enabled: A.target.checked
                            })} />}</div>}{<div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>{<div className={"flex items-end pb-1"}>{<ConsoleToggle label={"支持 Effort"} checked={x.effort_enabled} onChange={A => N(A.target.checked)} />}</div>}{<div />}{<FieldLabel label={"支持等级"} className={"sm:col-span-2"}>{<div className={"flex min-h-8 flex-wrap items-center gap-3"}>{jP.map(A => <ConsoleCheckbox label={A} disabled={!x.effort_enabled} checked={x.effort_levels.includes(A)} onChange={z => S(A, z.target.checked)} key={A} />)}</div>}</FieldLabel>}{<FieldLabel label={"缺省 Effort"}>{<ConsoleSelect disabled={!x.effort_enabled || x.effort_levels.length === 0} value={x.default_effort ?? ""} onChange={A => g(z => z && {
                                    ...z,
                                    default_effort: A.target.value || null,
                                    inject_default_effort: A.target.value ? z.inject_default_effort : !1
                                })}>{<option value={""}>{"不设置"}</option>}{x.effort_levels.map(A => <option value={A} key={A}>{A}</option>)}</ConsoleSelect>}</FieldLabel>}{<div className={"flex items-end pb-1"}>{<ConsoleToggle label={"缺失时自动补齐"} disabled={!x.effort_enabled || !x.default_effort} checked={x.inject_default_effort} onChange={A => g(z => z && {
                                    ...z,
                                    inject_default_effort: A.target.checked
                                })} />}</div>}</div>}</section>}{<section className={"space-y-3 border-t border-[var(--rule)] pt-4"}>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"模型价格"}</div>}{<div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>{<FieldLabel label={"生效日"}>{<ConsoleInput type={"date"} value={x.effective_from} onChange={A => g(z => z && {
                                    ...z,
                                    effective_from: A.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Input / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} value={x.input_mtok} onChange={A => g(z => z && {
                                    ...z,
                                    input_mtok: A.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Output / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} value={x.output_mtok} onChange={A => g(z => z && {
                                    ...z,
                                    output_mtok: A.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Read / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} value={x.cache_read_mtok} onChange={A => g(z => z && {
                                    ...z,
                                    cache_read_mtok: A.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Write / MTok"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} value={x.cache_write_mtok} onChange={A => g(z => z && {
                                    ...z,
                                    cache_write_mtok: A.target.value
                                })} />}</FieldLabel>}{<FieldLabel label={"Cache Write 1h / MTok"} hint={"通常 = Input×2"}>{<ConsoleInput type={"number"} min={"0"} step={"0.0001"} value={x.cache_write_1h_mtok} onChange={A => g(z => z && {
                                    ...z,
                                    cache_write_1h_mtok: A.target.value
                                })} />}</FieldLabel>}</div>}</section>}</div>}</ConsoleModal>}</Fragment>
}
