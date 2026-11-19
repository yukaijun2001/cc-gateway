import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import {Fragment} from 'react';
import {useFeatures} from '../../store/preserved-console.ts';
import {ConsoleButton,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleBadge,ConsoleInput,FieldLabel,ConsoleTable,ConsoleSelect,ConsoleToolbar,SegmentedControl,MetricGrid} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {modelMappingsResources,monitoringResources} from '../../api/extended-resources.ts';
import type {LifecycleSummary,LifecycleGroup,LifecycleResponse,LifecycleDependencies,ModelMapping,MappingToast} from './lifecycle-types.ts';
const Bk=()=>useFeatures(s=>s.enabled);
export function createLifecyclePages({Su}:LifecycleDependencies){
const Components={Su};
function $te() {
    const hasLoadedMappings = p.useRef(false);
    const e = Bk(),
        [t, r] = p.useState<ModelMapping[]>([]),
        [s, i] = p.useState(!0),
        [a, o] = p.useState<MappingToast|null>(null),
        [u, d] = p.useState<ModelMapping|null>(null),
        [h, m] = p.useState(!1),
        [x, g] = p.useState(""),
        [B, _] = p.useState(""),
        [b, y] = p.useState("medium"),
        [j, k] = p.useState(!0),
        [D, O] = p.useState(""),
        [N, S] = p.useState(!1),
        [E, M] = p.useState<ModelMapping|null>(null),
        [loadError, setLoadError] = p.useState<string|null>(null),
        A = p.useCallback(async () => {
            if (!hasLoadedMappings.current) i(true);
            setLoadError(null);
            try {
                const I = await modelMappingsResources.list<{items?:ModelMapping[]}>();
                r(I.items ?? []); hasLoadedMappings.current = true
            } catch (I) {
                setLoadError(I instanceof Error ? I.message : "加载模型映射失败");
                o({
                    message: I instanceof Error ? I.message : "加载失败",
                    tone: "err"
                })
            } finally { i(false); }
        }, []);
    p.useEffect(() => {
        A().finally(() => i(!1))
    }, [A]);
    useConsoleHydration(['/admin/claude-openai-model-mappings'], ([value]) => { r((value as {items?:ModelMapping[]}).items ?? []); hasLoadedMappings.current = true; i(false); });
    useConsoleRefresh(A,e);
    const z = () => {
            d(null), g(""), _(""), y("medium"), k(!0), O(""), m(!0)
        },
        G = (I:ModelMapping) => {
            d(I), g(I.source_model_pattern), _(I.target_model), y(I.reasoning_effort), k(I.enabled), O(""), m(!0)
        },
        R = async () => {
            const I = x.trim(),
                $ = B.trim();
            if (!I || !$) {
                O("请填写下游模型前缀和上游模型");
                return
            }
            S(!0), O("");
            try {
                const Y = JSON.stringify({
                    source_model_pattern: I,
                    target_model: $,
                    reasoning_effort: b,
                    enabled: j
                });
                u ? await modelMappingsResources.updateByIdSerialized(u.id, Y) : await modelMappingsResources.createSerialized(Y), o({
                    message: "映射已保存，网关配置已刷新",
                    tone: "ok"
                }), m(!1), await A()
            } catch (Y) {
                O(Y instanceof Error ? Y.message : "保存失败")
            } finally {
                S(!1)
            }
        }, K = async () => {
            if (E) try {
                await modelMappingsResources.removeById(E.id), o({
                    message: "映射已删除，网关配置已刷新",
                    tone: "ok"
                }), M(null), await A()
            } catch (I) {
                o({
                    message: I instanceof Error ? I.message : "删除失败",
                    tone: "err"
                })
            }
        }, P = [{
            key: "source",
            header: "Claude 下游模型前缀",
            render: (I:ModelMapping) => <code className={"text-[13px]"}>{I.source_model_pattern}</code>
        }, {
            key: "target",
            header: "OpenAI 上游模型",
            render: (I:ModelMapping) => <code className={"text-[13px]"}>{I.target_model}</code>
        }, {
            key: "effort",
            header: "Effort",
            render: (I:ModelMapping) => <ConsoleBadge tone={"info"}>{I.reasoning_effort}</ConsoleBadge>
        }, {
            key: "enabled",
            header: "状态",
            render: (I:ModelMapping) => <ConsoleBadge tone={I.enabled ? "ok" : "mute"}>{I.enabled ? "启用" : "停用"}</ConsoleBadge>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            className: "text-right",
            render: (I:ModelMapping) => <div className={"flex justify-end gap-1.5"}>{<ConsoleButton size={"sm"} onClick={() => G(I)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} onClick={() => M(I)}>{"删除"}</ConsoleButton>}</div>
        }];
    if (e && !t.length && (s || loadError)) return <div className="max-w-[1200px] mx-auto space-y-5"><h1 className="text-[26px] font-semibold">模型映射</h1>{loadError && !s ? <LoadError message={loadError} onRetry={() => void A()} /> : <DataPanelSkeleton label="正在加载模型映射" columns={5} rows={6} />}</div>;
    return e ? <div className={"max-w-[1040px] mx-auto space-y-6"}>{<MappingToast toast={a} onClose={() => o(null)} />}{<header className={"flex items-start justify-between gap-4"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"GPT模型映射"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"按下游 Claude 模型前缀最长匹配。OpenAI OAuth 账号转换为 Codex 上游模型和推理强度；OpenAI API Key 账号应用模型替换。"}</p>}</div>}{<ConsoleButton variant={"primary"} onClick={z}>{"新建映射"}</ConsoleButton>}</header>}{s ? <div className={"text-[14px] text-[var(--mute)]"}>{"Loading…"}</div> : <div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<ConsoleTable rows={t} columns={P} emptyLabel={"暂无模型映射。"} />}</div>}{<ConsoleModal open={h} title={u ? `编辑 ${u.source_model_pattern}` : "新建模型映射"} onClose={() => m(!1)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => m(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={N} onClick={R}>{N ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-3"}>{<FieldLabel label={"Claude 下游模型前缀"} hint={"例如 claude-sonnet-5；带日期的模型会按前缀匹配"}>{<ConsoleInput value={x} onChange={I => g(I.target.value)} placeholder={"claude-sonnet-5"} />}</FieldLabel>}{<FieldLabel label={"OpenAI 上游模型"}>{<ConsoleInput value={B} onChange={I => _(I.target.value)} placeholder={"gpt-5.6-terra"} />}</FieldLabel>}{<FieldLabel label={"Reasoning effort"}>{<select value={b} onChange={I => y(I.target.value)} className={"w-full h-9 px-3 rounded border bg-[var(--surface)] text-[14px] border-[var(--rule)]"}>{Ite.map(I => <option value={I} key={I}>{I}</option>)}</select>}</FieldLabel>}{<label className={"flex items-center gap-2 text-[14px]"}>{<input type={"checkbox"} checked={j} onChange={I => k(I.target.checked)} />}{" 启用此映射"}</label>}{D && <p className={"text-[13px] text-[var(--err)]"}>{D}</p>}</div>}</ConsoleModal>}{<ConsoleModal open={!!E} title={"删除模型映射"} onClose={() => M(null)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => M(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"danger"} onClick={K}>{"删除"}</ConsoleButton>}</Fragment>}>{<p className={"text-[14px]"}>{"确定删除 "}{<code>{E == null ? void 0 : E.source_model_pattern}</code>}{" 的映射吗？"}</p>}</ConsoleModal>}</div> : <div className={"max-w-[1040px] mx-auto space-y-6"}>{<header>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"GPT模型映射"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"OpenAI 功能已关闭，上号和模型映射均不可用。"}</p>}</header>}</div>
}

function ene() {
    const [appliedPreset, setAppliedPreset] = p.useState('7d');
    const e = p.useMemo(() => Qre(), []),
        [t, r] = p.useState("7d"),
        [s, i] = p.useState(e.from),
        [a, o] = p.useState(e.to),
        [u, d] = p.useState(Zre),
        [h, m] = p.useState(0),
        [x, g] = p.useState<LifecycleResponse|null>(null),
        [B, _] = p.useState<string|null>(null),
        [b, y] = p.useState(!0),
        [j, k] = p.useState<string|null>(null);
    p.useEffect(() => {
        const M = new AbortController;
        return monitoringResources.lifecycle<LifecycleResponse>(u!, M.signal, appliedPreset).then(A => g(A)).catch(A => {
            A instanceof Error && A.name === "AbortError" || k(A instanceof Error ? A.message : "加载账号生命周期数据失败")
        }).finally(() => {
            M.signal.aborted || y(!1)
        }), () => M.abort()
    }, [u, h]);
    useConsoleHydration(appliedPreset === 'custom' ? [] : [`/admin/account-lifecycle?range=${appliedPreset}`], ([value]) => { g(value as LifecycleResponse); y(false); });
    useConsoleRefresh(() => m(value => value + 1));
    const D = p.useMemo(() => ((x == null ? void 0 : x.groups) ?? []).map(M => ({
            ...M,
            id: O6(M.group_id)
        })), [x == null ? void 0 : x.groups]),
        O = B !== null ? D.find(M => M.id === B) ?? null : null,
        N = x ? Yre(x, B) : null;

    function S() {
        const M = D6(t, s, a);
        if (!M) {
            k("请选择有效的开始和结束时间，且开始时间必须早于结束时间。");
            return
        }
        setAppliedPreset(t); y(!0), k(null), _(null), d(M), m(A => A + 1)
    }
    if (!x) return <div className="max-w-[1280px] mx-auto space-y-6"><h1 className="text-[26px] font-semibold">账号生命周期</h1>{j && !b ? <LoadError message={j} onRetry={() => { y(true); k(null); m(value => value + 1); }} /> : <DataPanelSkeleton label="正在加载生命周期" cards={7} columns={6} rows={6} />}</div>;
    const E = [{
        key: "group",
        header: "分组",
        style: {
            minWidth: "150px"
        },
        render: (M:LifecycleGroup&{id:string}) => <span className={"inline-flex items-center gap-1.5"}>{<Components.Su id={M.group_id} name={M.group_name} />}{B === M.id && <ConsoleBadge tone={"info"}>{"当前"}</ConsoleBadge>}</span>
    }, {
        key: "new_accounts",
        header: "新增账号",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => ul(M.new_accounts)
    }, {
        key: "banned_accounts",
        header: "被封禁账号",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => ul(M.banned_accounts)
    }, {
        key: "token_error_accounts",
        header: "凭证失效账号",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => ul(M.token_error_accounts)
    }, {
        key: "avg_survival_ms",
        header: "平均存活时间",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => <LifecycleValue value={Rh(M.avg_survival_ms, M.survival_sample_count)} sample={Ih(M.survival_sample_count)} />
    }, {
        key: "avg_first_rate_limit_ms",
        header: "平均限流时间",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => <LifecycleValue value={Rh(M.avg_first_rate_limit_ms, M.first_rate_limit_sample_count)} sample={Ih(M.first_rate_limit_sample_count)} />
    }, {
        key: "avg_recovery_ms",
        header: "平均冷却恢复",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => <LifecycleValue value={Rh(M.avg_recovery_ms, M.recovery_sample_count)} sample={Ih(M.recovery_sample_count)} />
    }, {
        key: "recovery_rate",
        header: "限流恢复率",
        className: "text-right whitespace-nowrap",
        render: (M:LifecycleGroup&{id:string}) => <LifecycleValue value={fP(M.recovery_rate, M.rate_limited_accounts)} sample={`${ul(M.recovered_accounts)} / ${ul(M.rate_limited_accounts)}`} />
    }];
    return <div className={"max-w-[1280px] mx-auto space-y-6"}>{<header>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"账号生命周期"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"查看账号新增、封禁、首次限流与冷却恢复情况。"}</p>}</header>}{<ConsoleToolbar>{<FieldLabel label={"时间范围"}>{<SegmentedControl<string> value={t} options={Xre} onChange={r} />}</FieldLabel>}{t === "custom" && <Fragment>{<FieldLabel label={"开始时间"}>{<ConsoleInput type={"datetime-local"} value={s} onChange={M => i(M.target.value)} />}</FieldLabel>}{<FieldLabel label={"结束时间"}>{<ConsoleInput type={"datetime-local"} value={a} onChange={M => o(M.target.value)} />}</FieldLabel>}</Fragment>}{<div className={"ml-auto self-end"}>{<ConsoleButton variant={"primary"} onClick={S} disabled={b}>{b ? "查询中…" : "查询"}</ConsoleButton>}</div>}</ConsoleToolbar>}{j && <div className={"rounded border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--err)]"} role={"alert"}>{j}</div>}{(x == null ? void 0 : x.partial) && <div className={"rounded border border-[var(--warn)] bg-[var(--surface)] px-3 py-2 text-[13px] leading-relaxed text-[var(--warn)]"} role={"status"}>{"精确生命周期追踪自 "}{up(x!.tracking_started_at)}{" 起生效；更早账号仅按现存记录回填，已删除历史无法补齐，因此新增、封禁、存活和首次限流数据为部分统计。"}</div>}{(x == null ? void 0 : x.recovery_partial) && <div className={"rounded border border-[var(--warn)] bg-[var(--surface)] px-3 py-2 text-[13px] leading-relaxed text-[var(--warn)]"} role={"status"}>{"冷却恢复统计自 "}{up(x!.recovery_tracking_started_at)}{" 起重新校准；此前受并发请求影响的恢复样本已排除，恢复时间和恢复率只包含此后的完整首次限流样本。"}</div>}{b && !x ? <div className={"border border-[var(--rule)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--ink-3)] rounded-2xl shadow-[var(--shadow-xs)]"}>{"正在加载生命周期数据…"}</div> : x && N ? <Fragment>{<section className={"space-y-2.5"}>{<div className={"flex flex-wrap items-center justify-between gap-2"}>{<div className={"flex items-center gap-2"}>{<h2 className={"text-[14px] font-medium"}>{O ? "分组汇总" : "整体汇总"}</h2>}{O && <Components.Su id={O.group_id} name={O.group_name} />}</div>}{O && <ConsoleButton size={"sm"} variant={"ghost"} onClick={() => _(null)}>{"清除分组"}</ConsoleButton>}</div>}{<MetricGrid cols={4} items={[{
                        label: "新增账号数",
                        value: ul(N.new_accounts),
                        sub: "时间范围内新建"
                    }, {
                        label: "被封禁账号数",
                        value: ul(N.banned_accounts),
                        sub: "不可恢复停用",
                        tone: N.banned_accounts > 0 ? "warn" : ""
                    }, {
                        label: "凭证失效账号数",
                        value: ul(N.token_error_accounts),
                        sub: `未计入封禁 · 合计停用 ${ul(N.banned_accounts+N.token_error_accounts)}`,
                        tone: N.token_error_accounts > 0 ? "warn" : ""
                    }, {
                        label: "平均存活时间",
                        value: Rh(N.avg_survival_ms, N.survival_sample_count),
                        sub: Ih(N.survival_sample_count)
                    }]} />}{<MetricGrid cols={3} items={[{
                        label: "平均限流时间",
                        value: Rh(N.avg_first_rate_limit_ms, N.first_rate_limit_sample_count),
                        sub: `首次限流 · ${Ih(N.first_rate_limit_sample_count)}`
                    }, {
                        label: "平均冷却恢复时间",
                        value: Rh(N.avg_recovery_ms, N.recovery_sample_count),
                        sub: Ih(N.recovery_sample_count)
                    }, {
                        label: "限流恢复率",
                        value: fP(N.recovery_rate, N.rate_limited_accounts),
                        sub: `恢复 ${ul(N.recovered_accounts)} / 限流 ${ul(N.rate_limited_accounts)}`,
                        tone: N.rate_limited_accounts > 0 && N.recovery_rate === 0 ? "warn" : ""
                    }]} />}{<div className={"text-[12px] text-[var(--ink-3)]"}>{up(x.from)}{" → "}{up(x.to)}{" · "}{"数据截至 "}{up(x.as_of)}</div>}</section>}{<section className={"space-y-2.5"}>{<div>{<h2 className={"text-[14px] font-medium"}>{"分组明细"}</h2>}{<p className={"mt-0.5 text-[12.5px] text-[var(--ink-3)]"}>{"点击分组行可将该行切换为当前汇总。"}</p>}</div>}{<div className={"overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]"}>{<ConsoleTable rows={D} columns={E} onRowClick={M => _(M.id)} emptyLabel={"当前时间范围内暂无分组数据。"} />}</div>}</section>}</Fragment> : null}</div>
}

function MappingToast({
    toast: e,
    onClose: t
}: {toast:MappingToast|null;onClose():void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "ok" ? "var(--ok)" : "var(--err)";
    return <div className={"fixed top-6 right-6 z-[60]"}>{<div className={"bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{e.message}</div>}</div>
}

const Ite = ["low", "medium", "high", "xhigh", "max"];

const Jre = 1440 * 60 * 1e3;

function hP(e:Date) {
    const t = (r:number) => String(r).padStart(2, "0");
    return [e.getFullYear(), t(e.getMonth() + 1), t(e.getDate())].join("-") + `T${t(e.getHours())}:${t(e.getMinutes())}`
}

function D6(e:string, t:string, r:string, s = new Date) {
    if (e !== "custom") {
        const o = e === "30d" ? 30 : 7;
        return {
            from: new Date(s.getTime() - o * Jre).toISOString(),
            to: s.toISOString()
        }
    }
    const i = new Date(t),
        a = new Date(r);
    return !t || !r || !Number.isFinite(i.getTime()) || !Number.isFinite(a.getTime()) || i.getTime() >= a.getTime() ? null : {
        from: i.toISOString(),
        to: a.toISOString()
    }
}

function Yv(e:number) {
    return e >= 10 ? e.toFixed(0) : e.toFixed(1).replace(/\.0$/, "")
}

function Rh(e:number|null, t:number) {
    if (t <= 0 || e == null || !Number.isFinite(e) || e < 0) return "—";
    if (e < 1e3) return `${Math.round(e)} 毫秒`;
    const r = e / 1e3;
    if (r < 60) return `${Yv(r)} 秒`;
    const s = r / 60;
    if (s < 60) return `${Yv(s)} 分钟`;
    const i = s / 60;
    return i < 24 ? `${Yv(i)} 小时` : `${Yv(i/24)} 天`
}

function fP(e:number|null, t:number) {
    return t <= 0 || e == null || !Number.isFinite(e) ? "—" : `${(e*100).toFixed(1)}%`
}

function up(e?:string|null) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isFinite(t.getTime()) ? t.toLocaleString("zh-CN", {
        hour12: !1
    }) : "—"
}

function O6(e?:string|null) {
    return `group:${e??"shared"}`
}

function Yre(e:LifecycleResponse, t:string|null) {
    return t === null ? e.overall : e.groups.find(r => O6(r.group_id) === t) ?? e.overall
}

const Xre = [{
    value: "7d",
    label: "近 7 天"
}, {
    value: "30d",
    label: "近 30 天"
}, {
    value: "custom",
    label: "自定义"
}];

function Qre() {
    const e = new Date;
    return {
        from: hP(new Date(e.getTime() - 10080 * 60 * 1e3)),
        to: hP(e)
    }
}

function Zre() {
    return D6("7d", "", "")
}

function ul(e?:number|null) {
    return Number(e ?? 0).toLocaleString()
}

function Ih(e?:number|null, t="样本") {
    return `${t} ${ul(e)}`
}

function LifecycleValue({
    value: e,
    sample: t
}: {value:p.ReactNode;sample:p.ReactNode}) {
    return <span className={"inline-flex flex-col items-end"}>{<span className={"tabular-nums text-[var(--ink)]"}>{e}</span>}{<span className={"text-[12px] tabular-nums text-[var(--ink-3)]"}>{t}</span>}</span>
}
return {$te,ene,Fte:MappingToast,Ite,Jre,hP,D6,Yv,Rh,fP,up,O6,Yre,Xre,Qre,Zre,ul,Ih,Xv:LifecycleValue};
}
