import * as p from 'react';
import {Fragment} from 'react';
import * as uy from 'react-dom';
import {oauthAccountsResources} from '../../api/extended-resources.ts';
import {ConsoleButton,ConsoleCheckbox,ConsoleToggle} from '../../components/console-buttons.tsx';
import {FieldLabel,ConsoleSelect,ConsoleInput,ConsoleBadge,SegmentedControl} from '../../components/console-controls.tsx';
import type {OnboardingTaskEditorProps,OnboardingQueueConfigProps,OnboardingSectionProps,OnboardingGroupsProps,OnboardingPolicyProps,OnboardingHintProps,OnboardingStatisticProps,OnboardingActionProps,OnboardingBindingLogsProps,OnboardingComponentDependencies,OnboardingProxyPreview} from './onboarding-component-types.ts';

export function createOnboardingComponents({Components,Vk,Jk,mte,pte,fte,vte,iS,gy,xte,eN,LT,aS,Ml}: OnboardingComponentDependencies) {
const NT = 320, au = 12, Hv = 8;
function OnboardingTaskEditor({
    draft: e,
    tasks: t,
    templates: r,
    groups: s,
    proxies: i,
    workerEnabled: a,
    onChange: o,
    onPolicyChange: u,
    onGroupToggle: d,
    onDeleteTask: h,
    busy: m
}: OnboardingTaskEditorProps) {
    const [x, g] = p.useState(!1), [B, _] = p.useState(!1), b = p.useRef<HTMLDivElement | null>(null), y = mte(e), j = e.min_available_accounts.trim() !== "", k = e.min_rpm.trim() !== "", D = e.request_concurrency.trim() !== "", O = Number(j) + Number(k) + Number(D), N = e.condition_mode === "all" ? " 且 " : " 或 ", S = (z: string) => z === "lt" ? "<" : ">", E = [j ? `可用账号 ${S(e.available_accounts_operator)} ${e.min_available_accounts}` : "", k ? `全局 RPM ${S(e.rpm_operator)} ${e.min_rpm}` : "", D ? `全局并发 ${S(e.request_concurrency_operator)} ${e.request_concurrency}` : ""].filter(Boolean).join(N), M = O > 1 ? `当（${E}）且待上号队列 ≥ ${e.batch_size||"?"} 时，每次上号 ${e.batch_size||"?"} 个` : `当 ${E} 且待上号队列 ≥ ${e.batch_size||"?"} 时，每次上号 ${e.batch_size||"?"} 个`, A = [e.group_ids.length > 0 ? `${e.group_ids.length} 个分组` : "不指定分组", `权重 ${String(e.account_policy.weight??10)}`, `单账号 RPM ${String(e.account_policy.max_rpm??60)}`].join(" · ");
    return p.useEffect(() => {
        if (!x) return;
        const z = window.requestAnimationFrame(() => {
            var G;
            (G = b.current) == null || G.scrollIntoView({
                block: "start",
                behavior: "smooth"
            })
        });
        return () => window.cancelAnimationFrame(z)
    }, [x]), <div className={"flex min-w-0 flex-col gap-5"}>{t.length > 1 && <FieldLabel label={"当前规则"}>{<ConsoleSelect value={e.id ?? ""} onChange={z => {
                    const G = t.find(R => R.id === z.target.value);
                    o(G ? pte(G) : fte())
                }}>{t.map(z => <option value={z.id} key={z.id}>{z.name}</option>)}{<option value={""}>{"创建新规则"}</option>}</ConsoleSelect>}</FieldLabel>}{<div className={"grid gap-3 border-y border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-3 sm:grid-cols-[minmax(0,1fr)_180px_220px] sm:items-end"}>{<FieldLabel label={"规则名称"}>{<ConsoleInput aria-label={"规则名称"} value={e.name} onChange={z => o({
                        ...e,
                        name: z.target.value
                    })} placeholder={"例如：低库存自动上号"} maxLength={80} />}</FieldLabel>}{<FieldLabel label={"检测间隔"} hint={"每隔多长时间检查一次账号池"}>{<div className={"flex items-center gap-2"}>{<ConsoleInput aria-label={"检测间隔"} type={"number"} min={10} max={86400} step={10} value={e.check_interval_seconds} onChange={z => o({
                            ...e,
                            check_interval_seconds: z.target.value
                        })} />}{<span className={"shrink-0 font-mono text-[10px] text-[var(--ink-3)]"}>{"秒"}</span>}</div>}</FieldLabel>}{<div className={"flex h-[30px] items-center justify-between gap-3"}>{<span className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{"规则状态"}</span>}{<ConsoleToggle label={e.enabled ? a ? "规则已启用" : "已启用（执行器关闭）" : "规则已停用"} checked={e.enabled} onChange={z => o({
                        ...e,
                        enabled: z.target.checked
                    })} />}</div>}{y && <div className={"text-[10px] text-[var(--err)] sm:col-span-3"} role={"alert"}>{y}</div>}</div>}{<OnboardingSection number={"01 · Trigger"} title={"触发条件"} caption={"满足后执行上号动作"}>{<div className={"space-y-3"}>{<div className={"divide-y divide-[var(--rule)] border-y border-[var(--rule)]"}>{<div className={"grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3"}>{<ConsoleToggle aria-label={"启用可用账号条件"} className={"min-h-11 min-w-11 justify-center"} checked={j} onChange={z => o({
                                ...e,
                                min_available_accounts: z.target.checked ? e.min_available_accounts || "10" : ""
                            })} />}{<div className={"min-w-0"}>{<div className={"text-[12px] font-medium text-[var(--ink)]"}>{"可用账号数量"}</div>}{<div className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"当前可用账号数与阈值比较"}</div>}</div>}{<div className={"grid grid-cols-[76px_80px] items-center justify-end gap-2"}>{<ConsoleSelect aria-label={"可用账号比较方式"} disabled={!j} value={e.available_accounts_operator} onChange={z => o({
                                    ...e,
                                    available_accounts_operator: z.target.value
                                })} className={"disabled:opacity-40"}>{<option value={"lt"}>{"小于"}</option>}{<option value={"gt"}>{"大于"}</option>}</ConsoleSelect>}{<ConsoleInput aria-label={"可用账号阈值"} type={"number"} min={0} step={1} disabled={!j} value={e.min_available_accounts} onChange={z => o({
                                    ...e,
                                    min_available_accounts: z.target.value
                                })} className={"w-20 text-right disabled:opacity-40"} />}</div>}</div>}{<div className={"grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3"}>{<ConsoleToggle aria-label={"启用 RPM 条件"} className={"min-h-11 min-w-11 justify-center"} checked={k} onChange={z => o({
                                ...e,
                                min_rpm: z.target.checked ? e.min_rpm || "30" : ""
                            })} />}{<div className={"min-w-0"}>{<div className={"flex flex-wrap items-center gap-2"}>{<div className={"text-[12px] font-medium text-[var(--ink)]"}>{"全局请求 RPM"}</div>}{<ConsoleBadge tone={"ok"}>{"实时指标"}</ConsoleBadge>}</div>}{<div className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"最近 60 秒账号池请求数"}</div>}</div>}{<div className={"grid grid-cols-[76px_80px] items-center justify-end gap-2"}>{<ConsoleSelect aria-label={"RPM 比较方式"} disabled={!k} value={e.rpm_operator} onChange={z => o({
                                    ...e,
                                    rpm_operator: z.target.value
                                })} className={"disabled:opacity-40"}>{<option value={"lt"}>{"小于"}</option>}{<option value={"gt"}>{"大于"}</option>}</ConsoleSelect>}{<ConsoleInput aria-label={"RPM 阈值"} type={"number"} min={0} step={1} disabled={!k} value={e.min_rpm} onChange={z => o({
                                    ...e,
                                    min_rpm: z.target.value
                                })} className={"w-20 text-right disabled:opacity-40"} />}</div>}</div>}{<div className={"grid grid-cols-[auto_minmax(0,1fr)_168px] items-center gap-3 py-3"}>{<ConsoleToggle aria-label={"启用全局请求并发条件"} className={"min-h-11 min-w-11 justify-center"} checked={D} onChange={z => o({
                                ...e,
                                request_concurrency: z.target.checked ? e.request_concurrency || "20" : ""
                            })} />}{<div className={"min-w-0"}>{<div className={"flex flex-wrap items-center gap-2"}>{<div className={"text-[12px] font-medium text-[var(--ink)]"}>{"全局请求并发"}</div>}{<ConsoleBadge tone={"ok"}>{"实时指标"}</ConsoleBadge>}</div>}{<div className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"账号池当前处理中的请求数"}</div>}</div>}{<div className={"grid grid-cols-[76px_80px] items-center justify-end gap-2"}>{<ConsoleSelect aria-label={"全局请求并发比较方式"} disabled={!D} value={e.request_concurrency_operator} onChange={z => o({
                                    ...e,
                                    request_concurrency_operator: z.target.value
                                })} className={"disabled:opacity-40"}>{<option value={"lt"}>{"小于"}</option>}{<option value={"gt"}>{"大于"}</option>}</ConsoleSelect>}{<ConsoleInput aria-label={"全局请求并发阈值"} type={"number"} min={0} step={1} disabled={!D} value={e.request_concurrency} onChange={z => o({
                                    ...e,
                                    request_concurrency: z.target.value
                                })} className={"w-20 text-right disabled:opacity-40"} />}</div>}</div>}</div>}{O > 1 && <div className={"flex flex-wrap items-center justify-between gap-2"}>{<span className={"text-[11px] text-[var(--ink-2)]"}>{"多个条件的关系"}</span>}{<SegmentedControl value={e.condition_mode} onChange={z => o({
                            ...e,
                            condition_mode: z
                        })} options={[{
                            value: "all",
                            label: "全部满足"
                        }, {
                            value: "any",
                            label: "任一满足"
                        }]} className={"[&>button]:min-h-10"} />}</div>}{<div className={`border-l-2 px-3 py-2 text-[11px] ${O>0?"border-[var(--ok)] bg-[var(--ok-weak)] text-[var(--ink-2)]":"border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)]"}`}>{<span className={"mr-2 font-mono text-[9px] uppercase tracking-wider opacity-70"}>{"触发判断"}</span>}{O > 0 ? M : "至少启用一个触发条件"}</div>}</div>}</OnboardingSection>}{<OnboardingSection number={"02 · Action"} title={"执行动作"} caption={"满足条件后的领取方式"}>{<div className={"grid gap-4 sm:grid-cols-2"}>{<FieldLabel label={"每次上号数量"} hint={"待上号队列不足该数量时不触发"}>{<div className={"flex items-center gap-2"}>{<ConsoleInput aria-label={"每次上号数量"} type={"number"} min={1} max={500} step={1} value={e.batch_size} onChange={z => o({
                                ...e,
                                batch_size: z.target.value
                            })} className={"min-w-0 flex-1 text-right"} />}{<span className={"shrink-0 text-[11px] text-[var(--ink-3)]"}>{"个账号"}</span>}</div>}</FieldLabel>}{<FieldLabel label={"代理方式"}>{<SegmentedControl value={e.proxy_mode} onChange={z => o({
                            ...e,
                            proxy_mode: z,
                            manual_proxy_id: ""
                        })} className={"w-full [&>button]:min-h-10 [&>button]:flex-1"} options={[{
                            value: "direct",
                            label: "直连"
                        }, {
                            value: "auto",
                            label: "自动选择"
                        }, {
                            value: "manual",
                            label: "指定代理"
                        }]} />}</FieldLabel>}{e.proxy_mode === "manual" && <FieldLabel label={"指定代理"}>{<ConsoleSelect aria-label={"指定代理"} value={e.manual_proxy_id} onChange={z => o({
                            ...e,
                            manual_proxy_id: z.target.value
                        })}>{<option value={""}>{"未选择"}</option>}{i.map(z => <option value={z.id} key={z.id}>{z.name}{" · "}{z.display_url}{" · "}{iS(z)}</option>)}</ConsoleSelect>}</FieldLabel>}{e.proxy_mode === "auto" && <FieldLabel label={"代理可用性"}>{<div className={"flex min-h-[30px] items-center"}>{<ConsoleToggle label={"上号前自动测试代理，绑定可用代理"} checked={e.test_proxies_before_run} onChange={z => o({
                                ...e,
                                test_proxies_before_run: z.target.checked
                            })} />}</div>}</FieldLabel>}{<FieldLabel label={"伪装模板"}>{<ConsoleSelect aria-label={"伪装模板"} value={e.cc_template_id} onChange={z => o({
                            ...e,
                            cc_template_id: z.target.value
                        })}>{<option value={""}>{"使用默认模板"}</option>}{r.map(z => <option value={z.id} key={z.id}>{gy(z)}</option>)}</ConsoleSelect>}</FieldLabel>}</div>}</OnboardingSection>}{<OnboardingSection number={"03 · Account"} title={"上号后的账号配置"} caption={"仅写入新账号，不参与触发判断"}>{<div ref={b} className={"scroll-mt-4"}>{<button type={"button"} aria-expanded={x} onClick={() => g(z => !z)} className={"group grid min-h-11 w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"}>{<span className={"grid size-7 place-items-center text-[var(--ink-3)]"}>{<Components.m6 size={15} />}</span>}{<span className={"min-w-0"}>{<span className={"flex flex-wrap items-center gap-2"}>{<span className={"text-[12px] font-medium text-[var(--ink)]"}>{"账号池与请求参数"}</span>}{<ConsoleBadge tone={"mute"}>{"不参与触发"}</ConsoleBadge>}</span>}{<span className={"mt-1 block truncate font-mono text-[10px] text-[var(--ink-3)]"}>{A}</span>}</span>}{<span className={"flex items-center gap-1 font-mono text-[10px] text-[var(--ink-3)] group-hover:text-[var(--ink)]"}>{x ? "收起设置" : "展开设置"}{x ? <Components.sS size={16} /> : <Components.i_ size={16} />}</span>}</button>}{x && <div className={"space-y-5 border-x border-b border-[var(--rule)] px-3 py-4"}>{<div>{<h4 className={"text-[12px] font-medium text-[var(--ink)]"}>{"账号池参数"}</h4>}{<p className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"分组、权重、限流与并发"}</p>}</div>}{<OnboardingGroups groups={s} selected={e.group_ids} onToggle={d} />}{<OnboardingPolicy policy={e.account_policy} onChange={u} />}{<div className={"border-t border-[var(--rule)] pt-4"}>{<button type={"button"} aria-expanded={B} onClick={() => _(z => !z)} className={"group flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"}>{<span>{<span className={"block text-[12px] font-medium text-[var(--ink)]"}>{"请求兼容参数"}</span>}{<span className={"mt-0.5 block text-[10px] text-[var(--ink-3)]"}>{"身份、提示词、工具与请求重写"}</span>}</span>}{<span className={"flex items-center gap-1 font-mono text-[10px] text-[var(--ink-3)] group-hover:text-[var(--ink)]"}>{B ? "收起设置" : "展开设置"}{B ? <Components.sS size={16} /> : <Components.i_ size={16} />}</span>}</button>}{B && <div className={"mt-4"}>{<Components.Pf authKind={"oauth"} value={e.account_options} onChange={z => o({
                                    ...e,
                                    account_options: z
                                })} />}</div>}</div>}</div>}</div>}</OnboardingSection>}{e.id && <div className={"flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4"}>{<div>{<div className={"text-[11px] font-medium text-[var(--ink)]"}>{"删除自动上号规则"}</div>}{<div className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"不会删除已导入账号或队列记录"}</div>}</div>}{<ConsoleButton size={"sm"} variant={"danger"} disabled={m} onClick={() => void h()}>{<Components.pd size={13} />}{"删除规则"}</ConsoleButton>}</div>}</div>
}

function OnboardingQueueConfig({
    value: e,
    templates: t,
    groups: r,
    proxies: s,
    onChange: i,
    onPolicyChange: a,
    onGroupToggle: o
}: OnboardingQueueConfigProps) {
    const [u, d] = p.useState<OnboardingProxyPreview | null>(null), [h, m] = p.useState(!1), [x, g] = p.useState(""), [B, _] = p.useState<string | null>(null), b = Vk({
        resumeLatest: !1,
        onFinished: S => {
            k(), _(Jk(S))
        }
    }), y = b.active || b.starting, j = p.useMemo(() => {
        var E, M;
        return ((u == null ? void 0 : u.candidates) ?? []).find(A => A.id === e.assigned_proxy_id) ?? ((M = (E = u == null ? void 0 : u.assignments) == null ? void 0 : E[0]) == null ? void 0 : M.proxy) ?? null
    }, [u, e.assigned_proxy_id]), k = p.useCallback(async () => {
        var S, E;
        m(!0), _(null);
        try {
            const M = await oauthAccountsResources.createImportBySessionKeyProxyPreview({
                    session_key_count: 1
                });
            d(M);
            const A = e.assigned_proxy_id ? M.candidates.find(z => z.id === e.assigned_proxy_id) : (E = (S = M.assignments) == null ? void 0 : S[0]) == null ? void 0 : E.proxy;
            A && A.id !== e.assigned_proxy_id && i({
                ...e,
                assigned_proxy_id: A.id
            }), (M.proxy_pool_size ?? 0) === 0 && _("没有可用自动代理")
        } catch (M) {
            d(null), _(M instanceof Error ? M.message : "生成预绑定失败")
        } finally {
            m(!1)
        }
    }, [i, e]);
    p.useEffect(() => {
        e.proxy_mode === "auto" && (u || h || k())
    }, [u, h, k, e.proxy_mode]);
    const D = (S: boolean) => {
            const E = vte((u == null ? void 0 : u.candidates) ?? [], x, e.assigned_proxy_id, S);
            if (!E) {
                _(x.trim() ? "没有匹配的可用代理" : "没有可用代理");
                return
            }
            i({
                ...e,
                assigned_proxy_id: E.id
            }), _("")
        },
        O = async () => {
            _(null);
            try {
                await b.start({
                    scope: "active"
                })
            } catch (S) {
                _(S instanceof Error ? S.message : "测试全部 IP 失败")
            }
        }, N = async () => {
            try {
                await b.stop()
            } catch (S) {
                _(S instanceof Error ? S.message : "停止测试失败")
            }
        };
    return <div className={"flex min-w-0 flex-col gap-4"}>{<div className={"grid grid-cols-1 md:grid-cols-3 gap-3"}>{<FieldLabel label={"代理"}>{<ConsoleSelect value={e.proxy_mode} onChange={S => i({
                        ...e,
                        proxy_mode: S.target.value,
                        manual_proxy_id: null,
                        assigned_proxy_id: null
                    })}>{<option value={"direct"}>{"不选择"}</option>}{<option value={"manual"}>{"手动"}</option>}{<option value={"auto"}>{"自动"}</option>}</ConsoleSelect>}</FieldLabel>}{e.proxy_mode === "manual" && <FieldLabel label={"手动代理"}>{<ConsoleSelect value={e.manual_proxy_id ?? ""} onChange={S => i({
                        ...e,
                        manual_proxy_id: S.target.value || null,
                        assigned_proxy_id: null
                    })}>{<option value={""}>{"未选择"}</option>}{s.map(S => <option value={S.id} key={S.id}>{S.name}{" · "}{S.display_url}{" · "}{iS(S)}</option>)}</ConsoleSelect>}</FieldLabel>}{e.proxy_mode === "auto" && <FieldLabel label={"代理可用性"}>{<ConsoleCheckbox label={"上号前自动测试代理，绑定可用代理"} checked={e.test_proxies_before_run} onChange={S => i({
                        ...e,
                        test_proxies_before_run: S.target.checked
                    })} />}</FieldLabel>}{<FieldLabel label={"伪装模板"}>{<ConsoleSelect value={e.cc_template_id ?? ""} onChange={S => i({
                        ...e,
                        cc_template_id: S.target.value || null
                    })}>{<option value={""}>{"默认模板"}</option>}{t.map(S => <option value={S.id} key={S.id}>{gy(S)}</option>)}</ConsoleSelect>}</FieldLabel>}</div>}{e.proxy_mode === "auto" && <div className={"border border-[var(--rule)] rounded p-3 flex flex-col gap-3"}>{<div className={"flex flex-wrap items-center justify-between gap-2"}>{<div className={"font-mono text-[11px] uppercase tracking-wider text-[var(--ink-3)]"}>{"预绑定代理"}</div>}{<div className={"flex flex-wrap gap-2"}>{<ConsoleButton size={"sm"} variant={"default"} onClick={() => void k()} disabled={h || y}>{h ? "生成中" : "重新生成"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => void O()} disabled={h || y}>{y ? "测试中" : "测试全部 IP"}</ConsoleButton>}</div>}</div>}{b.run && b.active && <Components.Yk compact={!0} run={b.run} stopping={b.stopping} onStop={() => {
                    N()
                }} />}{B && <div className={"text-[11px] text-[var(--ink-2)] font-mono"}>{B}</div>}{<ConsoleInput value={x} onChange={S => g(S.target.value)} placeholder={"搜索 IP / 名称 / 已绑定账号"} />}{<div className={"border border-[var(--rule)] rounded overflow-hidden"}>{j ? <div className={"p-3 flex flex-col gap-2 text-[12px]"}>{<div className={"flex flex-wrap items-start justify-between gap-2"}>{<div className={"min-w-0"}>{<div className={"font-mono text-[var(--ink)] break-all"}>{j.display_url}</div>}{<div className={"text-[var(--ink-3)]"}>{"已绑定 "}{iS(j)}{j.last_health_latency_ms === null ? "" : ` · ${j.last_health_latency_ms}ms`}</div>}</div>}{<div className={"flex gap-1"}>{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => D(!1)}>{"重试最少绑定"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => D(!0)}>{"换一个"}</ConsoleButton>}</div>}</div>}{j.bound_accounts!.length > 0 && <div className={"text-[11px] text-[var(--ink-3)] break-all"}>{j.bound_accounts!.slice(0, 5).map(S => `${S.name}(${S.status})`).join(" / ")}{j.bound_accounts!.length > 5 ? ` / +${j.bound_accounts!.length-5}` : ""}</div>}</div> : <div className={"px-3 py-4 text-[12px] text-[var(--ink-3)]"}>{h ? "加载中..." : "暂无可用预绑定代理"}</div>}</div>}</div>}{<OnboardingGroups groups={r} selected={e.group_ids} onToggle={o} />}{<OnboardingPolicy policy={e.account_policy} onChange={a} />}{<Components.Pf authKind={"oauth"} value={e.account_options} onChange={S => i({
                ...e,
                account_options: S
            })} />}</div>
}

function OnboardingSection({
    number: e,
    title: t,
    caption: r,
    children: s
}: OnboardingSectionProps) {
    return <section className={"border-t border-[var(--rule)] pt-4"}>{<div className={"grid gap-4 md:grid-cols-[150px_minmax(0,1fr)]"}>{<div>{<div className={"font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{e}</div>}{<h3 className={"mt-1 text-[13px] font-medium text-[var(--ink)]"}>{t}</h3>}{<p className={"mt-1 text-[10px] leading-4 text-[var(--ink-3)]"}>{r}</p>}</div>}{<div className={"min-w-0"}>{s}</div>}</div>}</section>
}

function OnboardingGroups({
    groups: e,
    selected: t,
    onToggle: r
}: OnboardingGroupsProps) {
    return e.length === 0 ? null : <FieldLabel label={"分组"}>{<div className={"flex flex-wrap gap-2"}>{e.map(s => <ConsoleCheckbox label={s.name} checked={t.includes(s.id)} onChange={i => r(s.id, i.target.checked)} key={s.id} />)}</div>}</FieldLabel>
}

function OnboardingPolicy({
    policy: e,
    onChange: t
}: OnboardingPolicyProps) {
    return <div className={"grid grid-cols-2 md:grid-cols-4 gap-3"}>{<FieldLabel label={"类型"}>{<ConsoleInput aria-label={"账号类型"} value={String(e.account_type ?? "max")} onChange={r => t("account_type", r.target.value)} />}</FieldLabel>}{[
            ["weight", "权重"],
            ["max_rpm", "单账号 RPM 上限"],
            ["max_tpm", "TPM"],
            ["max_concurrent", "并发"],
            ["max_sessions", "会话"],
            ["session_ttl_seconds", "会话 TTL"],
            ["cooldown_seconds", "冷却"],
            ["max_retries", "重试"]
        ].map(([r, s]) => <FieldLabel label={s} key={r}>{<ConsoleInput aria-label={s} type={"number"} min={0} value={xte(e, r!, Number(eN[r!] ?? 0))} onChange={i => t(r!, Math.max(0, Number(i.target.value) || 0))} />}</FieldLabel>)}</div>
}

function OnboardingHint({
    hint: e,
    rows: t,
    className: r = ""
}: OnboardingHintProps) {
    const s = p.useRef<HTMLButtonElement | null>(null),
        i = p.useRef<HTMLDivElement | null>(null),
        a = p.useId(),
        [o, u] = p.useState(!1),
        [d, h] = p.useState(!1),
        [m, x] = p.useState({
            left: au,
            top: au,
            width: NT,
            above: !1
        }),
        g = o || d,
        B = p.useCallback(() => {
            var O;
            const _ = s.current;
            if (!_) return;
            const b = _.getBoundingClientRect(),
                y = Math.min(NT, Math.max(0, window.innerWidth - au * 2)),
                j = ((O = i.current) == null ? void 0 : O.offsetHeight) ?? 240,
                k = Math.min(Math.max(au, b.left), Math.max(au, window.innerWidth - y - au)),
                D = window.innerHeight - b.bottom < j + Hv + au && b.top > j + Hv + au;
            x({
                left: k,
                top: D ? b.top - Hv : b.bottom + Hv,
                width: y,
                above: D
            })
        }, []);
    return p.useLayoutEffect(() => {
        if (g) return B(), window.addEventListener("resize", B), window.addEventListener("scroll", B, !0), () => {
            window.removeEventListener("resize", B), window.removeEventListener("scroll", B, !0)
        }
    }, [B, g]), <Fragment>{<button ref={s} type={"button"} aria-describedby={g ? a : void 0} aria-label={`查看 ${e} 详情`} onMouseEnter={() => u(!0)} onMouseLeave={() => u(!1)} onFocus={() => h(!0)} onBlur={() => h(!1)} className={`inline-flex max-w-full cursor-help items-center gap-1 border-b border-dotted border-[var(--ink-3)] text-left font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:ring-2 focus-visible:ring-[var(--ink)]/30 ${r}`}>{<span className={"truncate"}>{e}</span>}{<Components.ete size={11} className={"shrink-0 text-[var(--ink-3)]"} />}</button>}{g && uy.createPortal(<div ref={i} id={a} role={"tooltip"} style={{
                left: m.left,
                top: m.top,
                width: m.width,
                transform: m.above ? "translateY(-100%)" : void 0
            }} className={"pointer-events-none fixed z-[100] overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-pop)]"}>{<div className={"border-b border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-2"}>{<div className={"text-[10px] text-[var(--ink-3)]"}>{"Session Key 详情"}</div>}{<div className={"mt-1 break-all font-mono text-[12px] text-[var(--ink)]"}>{e}</div>}</div>}{<dl className={"grid grid-cols-[76px_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-3 py-2.5 text-[10px]"}>{t.map(_ => <div className={"contents"} key={_.label}>{<dt className={"text-[var(--ink-3)]"}>{_.label}</dt>}{<dd className={`min-w-0 break-words font-mono ${_.tone==="error"?"text-[var(--err)]":_.tone==="success"?"text-[var(--ok)]":"text-[var(--ink-2)]"}`}>{_.value ?? "-"}</dd>}</div>)}</dl>}</div>, document.body)}</Fragment>
}

function OnboardingStatistic({
    label: e,
    value: t,
    tone: r
}: OnboardingStatisticProps) {
    const s = r === "err" ? "text-[var(--err)]" : r === "warn" ? "text-[var(--warn)]" : r === "ok" ? "text-[var(--ok)]" : "text-[var(--ink)]";
    return <div className={"min-w-0 px-4 py-3 first:pl-0"}>{<div className={"text-[10px] font-mono uppercase tracking-wider text-[var(--ink-3)]"}>{e}</div>}{<div className={`mt-1 font-mono text-[22px] leading-none ${s}`}>{t.toLocaleString()}</div>}</div>
}

function OnboardingAction({
    label: e,
    children: t,
    onClick: r,
    disabled: s,
    danger: i = !1
}: OnboardingActionProps) {
    return <Components.Ck content={e}>{<button type={"button"} aria-label={e} disabled={s} onClick={r} className={`grid size-8 shrink-0 place-items-center rounded-[4px] border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${i?"border-transparent text-[var(--err)] hover:border-[var(--err)] hover:bg-[var(--err-weak)]":"border-transparent text-[var(--ink-2)] hover:border-[var(--rule)] hover:bg-[var(--rule-2)] hover:text-[var(--ink)]"}`}>{t}</button>}</Components.Ck>
}

function OnboardingBindingLogs({
    items: e,
    loading: t
}: OnboardingBindingLogsProps) {
    return <div className={"space-y-2"}>{<div>{<h3 className={"text-[12px] font-medium text-[var(--ink)]"}>{"预绑定日志"}</h3>}{<p className={"mt-0.5 text-[10px] text-[var(--ink-3)]"}>{"代理测试、绑定结果和失败原因"}</p>}</div>}{<div className={"hidden overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] md:block"}>{<table className={"w-full table-fixed text-[12px]"}>{<thead className={"bg-[var(--mute-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]"}>{<tr>{<th className={"w-[14%] px-3 py-2 text-left"}>{"时间"}</th>}{<th className={"w-[18%] px-3 py-2 text-left"}>{"Session Key"}</th>}{<th className={"w-[18%] px-3 py-2 text-left"}>{"规则"}</th>}{<th className={"w-[11%] px-3 py-2 text-left"}>{"结果"}</th>}{<th className={"w-[16%] px-3 py-2 text-left"}>{"绑定 IP"}</th>}{<th className={"px-3 py-2 text-left"}>{"日志"}</th>}</tr>}</thead>}{<tbody>{t ? <tr>{<td colSpan={6} className={"h-32 text-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"mx-auto animate-spin"} />}</td>}</tr> : e.length === 0 ? <tr>{<td colSpan={6} className={"h-32 text-center text-[12px] text-[var(--ink-3)]"}>{"暂无预绑定日志"}</td>}</tr> : e.map(r => <tr className={"border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60"} key={r.id}>{<td className={"px-3 py-3 font-mono text-[10px] text-[var(--ink-3)]"}>{Ml(r.created_at)}</td>}{<td className={"px-3 py-3"}>{<OnboardingHint hint={r.session_key_hint} rows={LT(r)} />}</td>}{<td className={"truncate px-3 py-3 text-[11px]"} title={r.task_name ?? ""}>{r.task_name ?? "未关联规则"}</td>}{<td className={"px-3 py-3"}>{<ConsoleBadge tone={r.outcome === "failed" ? "err" : r.outcome === "success" ? "ok" : "mute"}>{aS(r)}</ConsoleBadge>}</td>}{<td className={"truncate px-3 py-3 font-mono text-[11px]"} title={r.proxy_display ?? ""}>{r.proxy_display ?? "-"}</td>}{<td className={`truncate px-3 py-3 text-[11px] ${r.outcome==="failed"?"text-[var(--err)]":"text-[var(--ink-2)]"}`} title={r.message ?? ""}>{r.message ?? "-"}</td>}</tr>)}</tbody>}</table>}</div>}{<div className={"space-y-2 md:hidden"}>{t ? <div className={"grid h-28 place-items-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"animate-spin"} />}</div> : e.length === 0 ? <div className={"grid h-28 place-items-center border-y border-[var(--rule)] text-[12px] text-[var(--ink-3)]"}>{"暂无预绑定日志"}</div> : e.map(r => <article className={"rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] p-3"} key={r.id}>{<div className={"flex min-w-0 items-start justify-between gap-2"}>{<div className={"min-w-0"}>{<OnboardingHint hint={r.session_key_hint} rows={LT(r)} />}{<div className={"mt-1 truncate font-mono text-[10px] text-[var(--ink-3)]"}>{r.proxy_display ?? "-"}{" · "}{Ml(r.created_at)}</div>}</div>}{<ConsoleBadge tone={r.outcome === "failed" ? "err" : r.outcome === "success" ? "ok" : "mute"}>{aS(r)}</ConsoleBadge>}</div>}{r.message && <p className={`mt-2 text-[11px] ${r.outcome==="failed"?"text-[var(--err)]":"text-[var(--ink-2)]"}`}>{r.message}</p>}</article>)}</div>}</div>
}
return {_te: OnboardingTaskEditor, Bte: OnboardingQueueConfig, z0: OnboardingSection, p6: OnboardingGroups, x6: OnboardingPolicy, l_: OnboardingHint, Ql: OnboardingStatistic, Vo: OnboardingAction, jte: OnboardingBindingLogs};
}
