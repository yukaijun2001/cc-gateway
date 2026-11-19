import * as p from 'react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleSelect, ConsoleBadge, SegmentedControl } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { onboardingResources,disguiseTemplatesResources,outboundProxiesResources } from '../../api/extended-resources.ts';
import { groupResources } from '../../api/resources.ts';
import type { OnboardingQueueItem, OnboardingQueueEvent, OnboardingRun } from '../../api/onboarding.ts';
import type { GroupRecord } from '../../api/groups.ts';
import type { CreateDisguiseTemplate, ImportProxy } from '../accounts/create-account-types.ts';
import type { OnboardingRule } from './onboarding-types.ts';
import type { OnboardingPageDependencies } from './page-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createOnboardingPage(dependencies: OnboardingPageDependencies) {
const {Components,OT,mT,pT,s6,XZ,yte,np,G0,At,Up,eee,wte,DT,ET,MT,K0,PT,df,Zj,sp,ip,ap,Uv,Ml,AT,TT,QZ,ZZ,Cte}=dependencies;
function OnboardingPage() {
    const [loaded, setLoaded] = p.useState(false);
    const [referenceError, setReferenceError] = p.useState<string | null>(null);
    const [e, t] = p.useState("queue"), [r, s] = p.useState("all"), [i, a] = p.useState("all"), [o, u] = p.useState(""), [d, h] = p.useState(""), [m, x] = p.useState<OnboardingQueueItem[]>([]), [g, B] = p.useState(1), [_, b] = p.useState(0), [y, j] = p.useState(0), [k, D] = p.useState(OT), [O, N] = p.useState<OnboardingRule[]>([]), [S, E] = p.useState<OnboardingRun[]>([]), [M, A] = p.useState<OnboardingQueueEvent[]>([]), [z, G] = p.useState<GroupRecord[]>([]), [R, K] = p.useState<CreateDisguiseTemplate[]>([]), [P, I] = p.useState<ImportProxy[]>([]), [$, Y] = p.useState(!1), [V, W] = p.useState(!0), [X, L] = p.useState(!1), [H, re] = p.useState<string|null>(null), [ue, ye] = p.useState<string|null>(null), [Me, Re] = p.useState(!1), [We, _e] = p.useState(""), [Te, De] = p.useState(""), [Z, le] = p.useState<OnboardingQueueItem|null>(null), [Ue, Ze] = p.useState(() => mT(null)), [$e, Qe] = p.useState(!1), [Ct, ve] = p.useState(() => pT()), [dt, Ut] = p.useState(""), [ct, mt] = p.useState<Set<string>>(new Set), [q, pe] = p.useState<string[]|null>(null), [ke, wt] = p.useState(!1), kt = p.useMemo(() => s6(We), [We]), it = p.useMemo(() => XZ(We), [We]), Cn = kt.length - it.length, xt = p.useMemo(() => O.find(se => se.id === Te) ?? null, [Te, O]), Hr = p.useMemo(() => yte(r, i), [i, r]), ht = p.useCallback(async (se = !1) => {
        se || W(!0), re(null);
        try {
            const referenceFailures: string[] = [];
            const st = d ? `&q=${encodeURIComponent(d)}` : "",
                [yt, pr, os, Tr, Qn, Ur, zr] = await Promise.all([onboardingResources.listQueueStatusValuePageValuePageSize100Value(Hr.join(","), g, st), onboardingResources.listTasks(), onboardingResources.listRunsLimit200(), onboardingResources.listQueueEventsLimit200(), groupResources.list(), disguiseTemplatesResources.list().catch(cause => { referenceFailures.push(cause instanceof Error ? cause.message : "伪装模板加载失败"); return null; }), outboundProxiesResources.listLimit1000AvailableForBinding1().catch(cause => { referenceFailures.push(cause instanceof Error ? cause.message : "代理配置加载失败"); return null; })]);
            x(yt.items ?? []), b(yt.total ?? 0), j(yt.total_pages ?? 0), D({
                ...OT,
                ...yt.status_counts ?? {}
            }), yt.total_pages > 0 && yt.page > yt.total_pages && B(yt.total_pages), N(pr.items ?? []), E(os.items ?? []), A(Tr.items ?? []), Y(pr.automatic_worker_enabled === !0), G(Qn.items ?? []), Ur && K(Ur.items ?? []), zr && I(zr.proxies ?? []); setReferenceError(referenceFailures.length ? referenceFailures.join("；") : null); setLoaded(true)
        } catch (st) {
            re(st instanceof Error ? st.message : "自动上号数据加载失败")
        } finally {
            se || W(!1)
        }
    }, [g, d, Hr]);
    useConsoleHydration([`/admin/sk-onboarding/queue?status=${Hr.join(',')}&page=${g}&page_size=100${d?`&q=${encodeURIComponent(d)}`:''}`, '/admin/sk-onboarding/tasks', '/admin/sk-onboarding/runs?limit=200', '/admin/sk-onboarding/queue-events?limit=200'], ([queue, tasks, runs, events]) => {
        const result = queue as {items?:OnboardingQueueItem[];total?:number;total_pages?:number;status_counts?:Partial<typeof OT>};
        x(result.items ?? []); b(result.total ?? 0); j(result.total_pages ?? 0); D({...OT,...result.status_counts} as typeof OT); N((tasks as {items?:OnboardingRule[]}).items ?? []); E((runs as {items?:OnboardingRun[]}).items ?? []); A((events as {items?:OnboardingQueueEvent[]}).items ?? []); setLoaded(true); W(false);
    });
    useConsoleRefresh(() => ht(true));
    p.useEffect(() => {
        const se = window.setTimeout(() => {
            h(o.trim()), B(1), mt(new Set)
        }, 300);
        return () => window.clearTimeout(se)
    }, [o]), p.useEffect(() => {
        ht();
        const se = window.setInterval(() => void ht(!0), 15e3);
        return () => window.clearInterval(se)
    }, [ht]), p.useEffect(() => {
        Ze(mT(Z))
    }, [Z]), p.useEffect(() => {
        Te && !O.some(se => se.id === Te) && De("")
    }, [Te, O]), p.useEffect(() => {
        const se = new Set(m.filter(st => st.status !== "running").map(st => st.id));
        mt(st => new Set([...st].filter(yt => se.has(yt))))
    }, [m]);
    const zt = m,
        Wt = p.useMemo(() => zt.filter(se => np.has(se.status)), [zt]),
        Ne = p.useMemo(() => zt.filter(se => se.status !== "running"), [zt]),
        rt = p.useMemo(() => m.filter(se => ct.has(se.id) && np.has(se.status)).map(se => se.id), [m, ct]),
        jt = p.useMemo(() => Ne.filter(se => ct.has(se.id)).length, [ct, Ne]),
        Yt = Ne.length > 0 && jt === Ne.length,
        Bt = p.useMemo(() => ({
            all: G0(k, "all"),
            pending: k.pending,
            running: k.running,
            failed: G0(k, "failed"),
            invalid: k.sk_invalid,
            duplicate: k.duplicate,
            imported: k.imported
        }), [k]),
        at = () => {
            re(null), ye(null)
        },
        Yr = () => {
            if (at(), !Te) {
                const se = O.filter(st => st.enabled);
                se.length === 1 && De(se[0]!.id)
            }
            Re(!0)
        },
        Tt = async () => {
            if (it.length !== 0) {
                L(!0), at();
                try {
                    const se = await onboardingResources.createQueue({
                                session_keys: it,
                                task_id: Te || null
                            }),
                        st = xt ? `，关联规则「${xt.name}」` : "，未关联规则";
                    ye(`已入队 ${se.inserted} 个，重复 ${se.duplicate} 个，无效 ${se.invalid} 个${st}`), _e(""), Re(!1), t("queue"), s("pending"), a("all"), B(1), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "Session Key 入队失败")
                } finally {
                    L(!1)
                }
            }
        }, mr = async (se: OnboardingQueueItem) => {
            L(!0), at();
            try {
                const st = await onboardingResources.createQueueByIdPrebind(se.id);
                st.item.status === "proxy_failed" ? re(st.item.last_error ?? `${se.session_key_hint} 预绑定失败`) : ye(`${se.session_key_hint} 已完成预绑定：${Up(st.item)}`), await ht(!0)
            } catch (st) {
                re(st instanceof Error ? st.message : "预绑定失败")
            } finally {
                L(!1)
            }
        }, Nt = (se: string[]) => {
            const st = Array.from(new Set(se)).filter(yt => m.some(pr => pr.id === yt && np.has(pr.status)));
            st.length !== 0 && (at(), wt(!1), pe(st))
        }, Xn = async () => {
            if (!(!q || q.length === 0)) {
                L(!0), at();
                try {
                    const se = await onboardingResources.createQueueRetry({
                            ids: q,
                            rebind_proxy: ke
                        });
                    pe(null), mt(new Set), se.proxy_failed > 0 ? re(`已提交 ${se.retried} 条，其中 ${se.proxy_failed} 条未找到新的可用代理`) : ye(`已提交 ${se.queued} 条重试${ke?"，并换绑新的代理 IP":""}`), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "重试失败")
                } finally {
                    L(!1)
                }
            }
        }, Fr = (se: string, st: boolean) => {
            mt(yt => {
                const pr = new Set(yt);
                return st ? pr.add(se) : pr.delete(se), pr
            })
        }, on = (se: boolean) => {
            mt(st => {
                const yt = new Set(st);
                for (const pr of Ne) se ? yt.add(pr.id) : yt.delete(pr.id);
                return yt
            })
        }, br = async () => {
            const se = [...ct];
            if (!(se.length === 0 || !await At.confirm(`批量删除队列项？本次将删除 ${se.length} 条非运行记录，删除后无法恢复。`, {
                    danger: !0
                }))) {
                L(!0), at();
                try {
                    const yt = await onboardingResources.createQueueDelete({
                            ids: se
                        });
                    mt(new Set), ye(`已删除 ${yt.deleted} 条${yt.not_deleted>0?`，${yt.not_deleted} 条正在运行或不存在`:""}`), await ht(!0)
                } catch (yt) {
                    re(yt instanceof Error ? yt.message : "批量删除失败")
                } finally {
                    L(!1)
                }
            }
        }, cr = async (se: OnboardingQueueItem) => {
            if (await At.confirm(`删除队列项「${se.session_key_hint}」？`, {
                    danger: !0
                })) {
                L(!0), at();
                try {
                    await onboardingResources.removeQueueById(se.id), (Z == null ? void 0 : Z.id) === se.id && le(null), ye("队列项已删除"), await ht(!0)
                } catch (yt) {
                    re(yt instanceof Error ? yt.message : "删除失败")
                } finally {
                    L(!1)
                }
            }
        }, gr = async () => {
            if (Z) {
                L(!0), at();
                try {
                    await onboardingResources.updateQueueByIdConfig(Z.id, Ue), le(null), ye("队列配置已保存"), await ht(!0)
                } catch (se) {
                    re(se instanceof Error ? se.message : "保存配置失败")
                } finally {
                    L(!1)
                }
            }
        }, Zt = () => {
            at();
            const se = pT();
            ve(se), Ut(JSON.stringify(se)), Qe(!0)
        }, En = (se: OnboardingRule) => {
            at();
            const st = eee(se);
            ve(st), Ut(JSON.stringify(st)), Qe(!0)
        }, Ar = async () => {
            JSON.stringify(Ct) !== dt && !await At.confirm("放弃未保存的规则修改？") || Qe(!1)
        }, vr = async () => {
            L(!0), at();
            try {
                const se = Ct.id ? `${Ct.id}` : null;
                await onboardingResources.saveTask(se, Ct.id ? "PATCH" : "POST", wte(Ct)), Qe(!1), ye("自动上号规则已保存"), await ht(!0)
            } catch (se) {
                re(se instanceof Error ? se.message : "保存规则失败")
            } finally {
                L(!1)
            }
        }, kr = async (se: string|null) => {
            if (!se) return;
            const st = O.find(pr => pr.id === se);
            if (await At.confirm(`删除规则「${(st==null?void 0:st.name)??Ct.name}」？`, {
                    danger: !0
                })) {
                L(!0), at();
                try {
                    await onboardingResources.removeTasksById(se), Qe(!1), ye("自动上号规则已删除"), await ht(!0)
                } catch (pr) {
                    re(pr instanceof Error ? pr.message : "删除规则失败")
                } finally {
                    L(!1)
                }
            }
        }, mn = (se: string, st: string|number) => {
            Ze(yt => ({
                ...yt,
                account_policy: {
                    ...yt.account_policy,
                    [se]: st
                }
            }))
        }, Xt = (se: string, st: string|number) => {
            ve(yt => ({
                ...yt,
                account_policy: {
                    ...yt.account_policy,
                    [se]: st
                }
            }))
        }, Cr = (se: string, st: boolean) => {
            Ze(yt => ({
                ...yt,
                group_ids: st ? Array.from(new Set([...yt.group_ids, se])) : yt.group_ids.filter(pr => pr !== se)
            }))
        }, Qt = (se: string, st: boolean) => {
            ve(yt => ({
                ...yt,
                group_ids: st ? Array.from(new Set([...yt.group_ids, se])) : yt.group_ids.filter(pr => pr !== se)
            }))
        };
    if (!loaded) return <div className="mx-auto max-w-[1440px] space-y-5"><header><h1 className="font-semibold tracking-tight text-[26px] text-[var(--ink)]">自动上号</h1><p className="mt-1 text-[14px] text-[var(--ink-3)]">Claude Session Key 队列与自动上号规则</p></header>{H ? <LoadError message={H} onRetry={() => void ht()} retrying={V} /> : <DataPanelSkeleton label="正在加载自动上号数据" cards={7} columns={8} rows={6} />}</div>;
    return <div className={"mx-auto max-w-[1440px] space-y-5"}>{<header className={"flex flex-wrap items-end justify-between gap-4"}>{<div className={"min-w-0"}>{<Link to={"/admin/accounts"} className={"mb-2 inline-flex items-center gap-1 text-[12.5px] text-[var(--ink-3)] hover:text-[var(--ink)]"}>{<Components.Xee size={13} />}{"账号池"}</Link>}{<h1 className={"font-semibold tracking-tight text-[26px] leading-tight text-[var(--ink)]"}>{"自动上号"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"Claude Session Key 队列与自动上号规则"}</p>}</div>}{<div className={"flex items-center gap-2"}>{<Components.Ck content={"刷新"}>{<ConsoleButton variant={"default"} onClick={() => void ht()} disabled={V} aria-label={"刷新"} className={"size-8 justify-center px-0"}>{<Components.f6 size={14} className={V && !loaded ? "animate-spin" : ""} />}</ConsoleButton>}</Components.Ck>}{<ConsoleButton variant={"primary"} onClick={Yr}>{kt.length > 0 ? <Components.tte size={14} /> : <Components.a_ size={14} />}{kt.length > 0 ? `继续编辑 SK · ${kt.length}` : "导入 SK"}</ConsoleButton>}</div>}</header>}{<div className={`flex flex-wrap items-center gap-3 border-y px-1 py-3 ${$?"border-[var(--ok)]/40":"border-[var(--warn)]/40"}`}>{<div className={`grid size-8 place-items-center rounded-full ${$?"bg-[var(--ok-weak)] text-[var(--ok)]":"bg-[var(--warn-weak)] text-[var(--warn)]"}`}>{$ ? <Components.wT size={17} /> : <Components.kT size={17} />}</div>}{<div className={"min-w-[220px] flex-1"}>{<div className={"text-[14px] font-medium text-[var(--ink)]"}>{$ ? "自动执行中" : "当前为配置模式"}</div>}{<div className={"mt-0.5 text-[12.5px] text-[var(--ink-3)]"}>{$ ? "队列会按已启用规则自动处理" : "执行器尚未启用；规则和 SK 关联可以保存，但不会自动消费待处理队列"}</div>}</div>}{<ConsoleBadge tone={$ ? "ok" : "warn"}>{$ ? "worker on" : "worker off"}</ConsoleBadge>}</div>}{<div className={"grid grid-cols-2 divide-x divide-y border-b border-[var(--rule)] sm:grid-cols-4 xl:grid-cols-7 xl:divide-y-0"}>{<Components.Ql label={"总数"} value={Bt.all} />}{<Components.Ql label={"待处理"} value={Bt.pending} tone={Bt.pending > 0 ? "warn" : void 0} />}{<Components.Ql label={"处理中"} value={Bt.running} />}{<Components.Ql label={"失败总计"} value={Bt.failed} tone={Bt.failed > 0 ? "err" : void 0} />}{<Components.Ql label={"SK 无效"} value={Bt.invalid} tone={Bt.invalid > 0 ? "err" : void 0} />}{<Components.Ql label={"重复"} value={Bt.duplicate} tone={Bt.duplicate > 0 ? "warn" : void 0} />}{<Components.Ql label={"已导入"} value={Bt.imported} tone={"ok"} />}</div>}{referenceError && <LoadError compact title="部分配置加载失败" message={referenceError} onRetry={() => void ht()} retrying={V} />}{H && <LoadError compact message={H} onRetry={() => void ht()} retrying={V} />}{ue && <div className={`flex items-start gap-2 rounded-[8px] border px-3 py-2 text-[13px] ${H?"border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)]":"border-[var(--ok)] bg-[var(--ok-weak)] text-[var(--ok)]"}`}>{H ? <Components.ate size={15} className={"mt-px shrink-0"} /> : <Components.wT size={15} className={"mt-px shrink-0"} />}{<span>{H ?? ue}</span>}</div>}{<div className={"flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3"}>{<SegmentedControl<string> value={e} onChange={t} options={[{
                    value: "queue",
                    label: "上号队列"
                }, {
                    value: "rules",
                    label: "自动上号规则"
                }, {
                    value: "logs",
                    label: "上号日志"
                }]} />}{<span className={"text-[12px] text-[var(--ink-3)]"}>{"每 15 秒刷新"}</span>}</div>}{e === "queue" ? <section className={"space-y-3"}>{<div className={"flex flex-wrap items-center gap-2"}>{<div className={"flex flex-wrap items-center gap-1"}>{Object.keys(DT).map(se => {
                        const st = G0(k, se);
                        return <button type={"button"} onClick={() => {
                                s(se), a("all"), B(1), mt(new Set)
                            }} className={`h-8 rounded-[8px] border px-2.5 text-[12.5px] transition-colors ${r===se?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)]"}`} key={se}>{DT[se]}{" "}{<span className={"opacity-70"}>{st}</span>}</button>
                    })}</div>}{<div className={"relative ml-auto w-full sm:w-[260px]"}>{<Components.ite size={14} className={"pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]"} />}{<input value={o} onChange={se => u(se.target.value)} placeholder={"搜索 SK、IP 或错误"} className={"h-8 w-full rounded-[8px] border border-[var(--rule)] bg-[var(--surface)] pl-8 pr-3 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"} />}</div>}</div>}{<div className={"flex flex-wrap items-center gap-2 border-y border-[var(--rule)] py-2"}>{r === "failed" && <ConsoleSelect aria-label={"失败状态"} value={i} onChange={se => {
                        a(se.target.value), B(1), mt(new Set)
                    }} className={"w-full sm:w-[180px]"}>{Object.keys(ET).map(se => <option value={se} key={se}>{ET[se]}{" · "}{se === "all" ? Bt.failed : k[se]}</option>)}</ConsoleSelect>}{<span className={"mr-auto text-[12px] text-[var(--ink-3)]"}>{"当前可选 "}{Ne.length}{" 条 · 已选 "}{ct.size}{" 条 · 可重试 "}{rt.length}{" 条"}</span>}{<ConsoleButton variant={"default"} onClick={() => Nt(rt)} disabled={X || rt.length === 0}>{<Components.tp size={14} />}{"重试所选 · "}{rt.length}</ConsoleButton>}{<ConsoleButton variant={"danger"} onClick={() => void br()} disabled={X || ct.size === 0}>{<Components.pd size={14} />}{"删除所选 · "}{ct.size}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={() => Nt(Wt.map(se => se.id))} disabled={X || Wt.length === 0}>{<Components.tp size={14} />}{"本页一键重试 · "}{Wt.length}</ConsoleButton>}</div>}{<div className={"hidden overflow-hidden rounded-[10px] border border-[var(--rule)] bg-[var(--surface)] md:block"}>{<table className={"w-full table-fixed text-[13px]"}>{<thead className={"bg-[var(--mute-bg)] text-[12px] text-[var(--ink-3)]"}>{<tr>{<th className={"w-10 px-3 py-2 text-left"}>{<ConsoleCheckbox aria-label={"选择当前筛选中的全部非运行项"} checked={Yt} onChange={se => on(se.target.checked)} />}</th>}{<th className={"w-[15%] px-3 py-2 text-left"}>{"Session Key"}</th>}{<th className={"w-[10%] px-3 py-2 text-left"}>{"状态"}</th>}{<th className={"w-[14%] px-3 py-2 text-left"}>{"已绑定 IP"}</th>}{<th className={"w-[16%] px-3 py-2 text-left"}>{"规则 / 策略"}</th>}{<th className={"w-[6%] px-3 py-2 text-right"}>{"尝试"}</th>}{<th className={"w-[12%] px-3 py-2 text-left"}>{"更新时间"}</th>}{<th className={"px-3 py-2 text-left"}>{"最近失败原因"}</th>}{<th className={"w-[144px] px-3 py-2 text-right"}>{"操作"}</th>}</tr>}</thead>}{<tbody>{V && !loaded ? <tr>{<td colSpan={9} className={"h-40 text-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"mx-auto animate-spin"} />}</td>}</tr> : zt.length === 0 ? <tr>{<td colSpan={9} className={"h-40 text-center text-[13px] text-[var(--ink-3)]"}>{"暂无匹配记录"}</td>}</tr> : zt.map(se => <tr className={"border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60"} key={se.id}>{<td className={"px-3 py-3"}>{se.status !== "running" && <ConsoleCheckbox aria-label={`选择 ${se.session_key_hint}`} checked={ct.has(se.id)} onChange={st => Fr(se.id, st.target.checked)} />}</td>}{<td className={"px-3 py-3"}>{<Components.l_ hint={se.session_key_hint} rows={MT(se)} />}</td>}{<td className={"px-3 py-3"}>{<ConsoleBadge tone={Zj(se.status)}>{df(se.status)}</ConsoleBadge>}</td>}{<td className={"truncate px-3 py-3 text-[12.5px] text-[var(--ink-2)]"} title={Up(se)}>{Up(se)}</td>}{<td className={"truncate px-3 py-3 text-[12.5px] text-[var(--ink-2)]"} title={K0(se)}>{K0(se)}</td>}{<td className={"px-3 py-3 text-right text-[12.5px]"}>{se.attempt_count}</td>}{<td className={"px-3 py-3 text-[12px] text-[var(--ink-3)]"}>{Ml(se.updated_at)}</td>}{<td className={"truncate px-3 py-3 text-[12.5px] text-[var(--err)]"} title={se.last_error ?? ""}>{se.last_error ?? "-"}</td>}{<td className={"px-3 py-2"}>{<div className={"flex justify-end gap-0.5"}>{PT(se) && <Components.Vo label={"预绑定 IP"} onClick={() => void mr(se)} disabled={X}>{<Components.jT size={14} />}</Components.Vo>}{<Components.Vo label={"配置"} onClick={() => le(se)} disabled={X || se.status === "running"}>{<Components.ST size={14} />}</Components.Vo>}{np.has(se.status) && <Components.Vo label={"立即重试"} onClick={() => Nt([se.id])} disabled={X}>{<Components.tp size={14} />}</Components.Vo>}{<Components.Vo label={"删除"} onClick={() => void cr(se)} disabled={X || se.status === "running"} danger={!0}>{<Components.pd size={14} />}</Components.Vo>}</div>}</td>}</tr>)}</tbody>}</table>}</div>}{<div className={"space-y-2 md:hidden"}>{V && !loaded ? <div className={"grid h-32 place-items-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"animate-spin"} />}</div> : zt.length === 0 ? <div className={"grid h-32 place-items-center border-y border-[var(--rule)] text-[13px] text-[var(--ink-3)]"}>{"暂无匹配记录"}</div> : zt.map(se => <article className={"border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"} key={se.id}>{<div className={"flex min-w-0 items-start gap-2"}>{se.status !== "running" && <ConsoleCheckbox aria-label={`选择 ${se.session_key_hint}`} checked={ct.has(se.id)} onChange={st => Fr(se.id, st.target.checked)} />}{<div className={"min-w-0 flex-1"}>{<Components.l_ hint={se.session_key_hint} rows={MT(se)} />}{<div className={"mt-1 text-[12px] text-[var(--ink-2)]"}>{"已绑定 IP · "}{Up(se)}</div>}{<div className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{K0(se)}{" · "}{Ml(se.updated_at)}</div>}</div>}{<ConsoleBadge tone={Zj(se.status)}>{df(se.status)}</ConsoleBadge>}</div>}{se.last_error && <p className={"mt-2 line-clamp-2 text-[12.5px] text-[var(--err)]"}>{se.last_error}</p>}{<div className={"mt-2 flex items-center justify-between border-t border-[var(--rule)] pt-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"尝试 "}{se.attempt_count}</span>}{<div className={"flex gap-0.5"}>{PT(se) && <Components.Vo label={"预绑定 IP"} onClick={() => void mr(se)} disabled={X}>{<Components.jT size={14} />}</Components.Vo>}{<Components.Vo label={"配置"} onClick={() => le(se)} disabled={X || se.status === "running"}>{<Components.ST size={14} />}</Components.Vo>}{np.has(se.status) && <Components.Vo label={"立即重试"} onClick={() => Nt([se.id])} disabled={X}>{<Components.tp size={14} />}</Components.Vo>}{<Components.Vo label={"删除"} onClick={() => void cr(se)} disabled={X || se.status === "running"} danger={!0}>{<Components.pd size={14} />}</Components.Vo>}</div>}</div>}</article>)}</div>}{<div className={"flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3 text-[12px] text-[var(--ink-3)]"}>{<span>{"第 "}{g}{" / "}{Math.max(y, 1)}{" 页 · 本筛选共 "}{_}{" 条 · 本页 "}{zt.length}{" 条"}</span>}{<div className={"flex gap-2"}>{<ConsoleButton size={"sm"} variant={"default"} disabled={V || g <= 1} onClick={() => {
                            mt(new Set), B(se => Math.max(1, se - 1))
                        }}>{"上一页"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} disabled={V || y === 0 || g >= y} onClick={() => {
                            mt(new Set), B(se => se + 1)
                        }}>{"下一页"}</ConsoleButton>}</div>}</div>}</section> : e === "rules" ? <section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{"自动上号规则"}</h2>}{<p className={"mt-0.5 text-[12.5px] text-[var(--ink-3)]"}>{O.length}{" 条 · 触发条件、执行动作和上号后账号配置分开管理"}</p>}</div>}{<ConsoleButton variant={"default"} onClick={Zt}>{<Components.a_ size={14} />}{"新建自动上号规则"}</ConsoleButton>}</div>}{<div className={"overflow-hidden rounded-[10px] border border-[var(--rule)] bg-[var(--surface)]"}>{V && !loaded ? <div className={"grid h-40 place-items-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"animate-spin"} />}</div> : O.length === 0 ? <div className={"grid h-40 place-items-center text-[13px] text-[var(--ink-3)]"}>{"暂无自动上号规则"}</div> : <Fragment>{<div className={"hidden grid-cols-[minmax(150px,0.9fr)_minmax(180px,1.2fr)_minmax(150px,0.9fr)_minmax(170px,1fr)_90px_24px] gap-3 bg-[var(--mute-bg)] px-3 py-2 text-[12px] text-[var(--ink-3)] xl:grid"}>{<span>{"规则"}</span>}{<span>{"触发条件"}</span>}{<span>{"执行动作"}</span>}{<span>{"上号后账号配置"}</span>}{<span>{"状态"}</span>}{<span />}</div>}{O.map(se => <button type={"button"} onClick={() => En(se)} className={"grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-[var(--rule)] px-3 py-3 text-left hover:bg-[var(--mute-bg)] xl:grid-cols-[minmax(150px,0.9fr)_minmax(180px,1.2fr)_minmax(150px,0.9fr)_minmax(170px,1fr)_90px_24px]"} key={se.id}>{<div className={"min-w-0"}>{<div className={"flex items-center gap-2"}>{<Components.lte size={14} className={"shrink-0 text-[var(--ink-3)]"} />}{<span className={"truncate text-[13px] font-medium text-[var(--ink)]"}>{se.name}</span>}</div>}{<div className={"mt-1 flex min-w-0 items-center gap-2 xl:hidden"}>{<ConsoleBadge tone={se.enabled && !$ ? "warn" : se.enabled ? "ok" : "mute"}>{Uv(se, $)}</ConsoleBadge>}{<span className={"truncate text-[12px] text-[var(--ink-3)]"}>{sp(se)}{" · "}{ip(se)}{" · "}{ap(se)}</span>}</div>}</div>}{<div className={"hidden truncate text-[12.5px] text-[var(--ink-2)] xl:block"} title={sp(se)}>{sp(se)}</div>}{<div className={"hidden truncate text-[12px] text-[var(--ink-3)] xl:block"} title={ip(se)}>{ip(se)}</div>}{<div className={"hidden truncate text-[12px] text-[var(--ink-3)] xl:block"} title={ap(se)}>{ap(se)}</div>}{<div className={"hidden xl:block"}>{<ConsoleBadge tone={se.enabled && !$ ? "warn" : se.enabled ? "ok" : "mute"}>{Uv(se, $)}</ConsoleBadge>}</div>}{<Components.i_ size={15} className={"text-[var(--ink-3)]"} />}</button>)}</Fragment>}</div>}</section> : <section className={"space-y-3"}>{<div className={"flex items-center justify-between gap-3"}>{<div>{<h2 className={"flex items-center gap-2 text-[14px] font-medium text-[var(--ink)]"}>{<Components.ste size={15} className={"text-[var(--ink-3)]"} />}{"上号日志"}</h2>}{<p className={"mt-0.5 text-[12.5px] text-[var(--ink-3)]"}>{M.length + S.length}{" 条 · 记录预绑定与规则执行结果"}</p>}</div>}</div>}{<Components.jte items={M} loading={V && !loaded} />}{<div className={"border-t border-[var(--rule)] pt-3"}>{<h3 className={"text-[13px] font-medium text-[var(--ink)]"}>{"执行日志"}</h3>}{<p className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{"规则执行进度、成功失败数量和最终原因"}</p>}</div>}{<div className={"hidden overflow-hidden rounded-[10px] border border-[var(--rule)] bg-[var(--surface)] md:block"}>{<table className={"w-full table-fixed text-[13px]"}>{<thead className={"bg-[var(--mute-bg)] text-[12px] text-[var(--ink-3)]"}>{<tr>{<th className={"w-[14%] px-3 py-2 text-left"}>{"开始时间"}</th>}{<th className={"w-[18%] px-3 py-2 text-left"}>{"规则"}</th>}{<th className={"w-[11%] px-3 py-2 text-left"}>{"状态"}</th>}{<th className={"w-[12%] px-3 py-2 text-right"}>{"进度"}</th>}{<th className={"w-[14%] px-3 py-2 text-right"}>{"成功 / 失败"}</th>}{<th className={"w-[14%] px-3 py-2 text-left"}>{"结束时间"}</th>}{<th className={"px-3 py-2 text-left"}>{"失败原因"}</th>}</tr>}</thead>}{<tbody>{V && !loaded ? <tr>{<td colSpan={7} className={"h-40 text-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"mx-auto animate-spin"} />}</td>}</tr> : S.length === 0 ? <tr>{<td colSpan={7} className={"h-40 text-center text-[13px] text-[var(--ink-3)]"}>{"暂无上号执行日志"}</td>}</tr> : S.map(se => <tr className={"border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60"} key={se.id}>{<td className={"px-3 py-3 text-[12px] text-[var(--ink-3)]"}>{Ml(se.started_at)}</td>}{<td className={"truncate px-3 py-3 text-[12.5px] text-[var(--ink)]"} title={se.task_name ?? ""}>{se.task_name ?? "已删除规则"}</td>}{<td className={"px-3 py-3"}>{<ConsoleBadge tone={TT(se.status)}>{AT(se.status)}</ConsoleBadge>}</td>}{<td className={"px-3 py-3 text-right text-[12.5px]"}>{se.progress_done}{" / "}{se.progress_total || se.requested_count}</td>}{<td className={"px-3 py-3 text-right text-[12.5px]"}>{<span className={"text-[var(--ok)]"}>{se.succeeded_count}</span>}{" / "}{<span className={"text-[var(--err)]"}>{se.failed_count}</span>}</td>}{<td className={"px-3 py-3 text-[12px] text-[var(--ink-3)]"}>{Ml(se.finished_at)}</td>}{<td className={"truncate px-3 py-3 text-[12.5px] text-[var(--err)]"} title={se.last_error ?? ""}>{se.last_error ?? "-"}</td>}</tr>)}</tbody>}</table>}</div>}{<div className={"space-y-2 md:hidden"}>{V && !loaded ? <div className={"grid h-32 place-items-center text-[var(--ink-3)]"}>{<Components.Pl size={18} className={"animate-spin"} />}</div> : S.length === 0 ? <div className={"grid h-32 place-items-center border-y border-[var(--rule)] text-[13px] text-[var(--ink-3)]"}>{"暂无上号执行日志"}</div> : S.map(se => <article className={"border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"} key={se.id}>{<div className={"flex min-w-0 items-start justify-between gap-2"}>{<div className={"min-w-0"}>{<div className={"truncate text-[13px] font-medium text-[var(--ink)]"}>{se.task_name ?? "已删除规则"}</div>}{<div className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{Ml(se.started_at)}{" · "}{se.progress_done}{"/"}{se.progress_total || se.requested_count}</div>}</div>}{<ConsoleBadge tone={TT(se.status)}>{AT(se.status)}</ConsoleBadge>}</div>}{<div className={"mt-2 flex items-center justify-between border-t border-[var(--rule)] pt-2 text-[12px] text-[var(--ink-3)]"}>{<span>{"成功 "}{<b className={"text-[var(--ok)]"}>{se.succeeded_count}</b>}</span>}{<span>{"失败 "}{<b className={"text-[var(--err)]"}>{se.failed_count}</b>}</span>}{<span>{"结束 "}{Ml(se.finished_at)}</span>}</div>}{se.last_error && <p className={"mt-2 line-clamp-3 text-[12.5px] text-[var(--err)]"}>{se.last_error}</p>}</article>)}</div>}</section>}{<Components.bd open={Me} title={kt.length > 0 ? "编辑 Session Key 列表" : "导入 Session Key"} width={680} onClose={() => Re(!1)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => Re(!1)}>{"稍后继续"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={() => void Tt()} disabled={X || it.length === 0}>{X ? <Components.Pl size={14} className={"animate-spin"} /> : <Components.Zee size={14} />}{"加入队列 · "}{it.length}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4"}>{<div>{<label htmlFor={"onboarding-import-task"} className={"mb-1.5 block text-[12.5px] font-medium text-[var(--ink-2)]"}>{"关联自动上号规则"}</label>}{<ConsoleSelect id={"onboarding-import-task"} value={Te} onChange={se => De(se.target.value)}>{<option value={""}>{"不关联规则（手动配置队列项）"}</option>}{O.map(se => <option value={se.id} key={se.id}>{se.name}{" · "}{Uv(se, $)}</option>)}</ConsoleSelect>}{xt ? <div className={"mt-2 rounded-[8px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 shadow-[var(--shadow-elev)]"}>{<div className={"flex flex-wrap items-center justify-between gap-2"}>{<span className={"text-[13px] font-medium text-[var(--ink)]"}>{xt.name}</span>}{<ConsoleBadge tone={xt.enabled && !$ ? "warn" : xt.enabled ? "ok" : "mute"}>{Uv(xt, $)}</ConsoleBadge>}</div>}{<div className={"mt-2 grid gap-1 text-[12px] text-[var(--ink-3)] sm:grid-cols-3"}>{<span className={"truncate"} title={sp(xt)}>{sp(xt)}</span>}{<span className={"truncate"} title={ip(xt)}>{ip(xt)}</span>}{<span className={"truncate"} title={ap(xt)}>{ap(xt)}</span>}</div>}{<p className={"mt-2 border-t border-[var(--rule)] pt-2 text-[12px] text-[var(--ink-3)]"}>{"入队时复制该规则的执行和账号配置；后续修改规则不会覆盖已入队 SK。"}</p>}</div> : <p className={"mt-1.5 text-[12px] text-[var(--ink-3)]"}>{"未关联时，SK 仅进入待处理队列，可再逐条配置。"}</p>}</div>}{<div className={"grid grid-cols-3 divide-x border-y border-[var(--rule)]"}>{<Components.Ql label={"换行条目"} value={kt.length} />}{<Components.Ql label={"有效唯一"} value={it.length} tone={"ok"} />}{<Components.Ql label={"重复忽略"} value={Cn} tone={Cn > 0 ? "warn" : void 0} />}</div>}{<div>{<div className={"mb-1.5 flex items-center justify-between gap-3"}>{<label htmlFor={"session-key-batch"} className={"text-[12.5px] font-medium text-[var(--ink-2)]"}>{"批量粘贴"}</label>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{"严格按换行拆分 · 每行一个 SK"}</span>}</div>}{<textarea id={"session-key-batch"} value={We} onChange={se => _e(se.target.value)} aria-label={"Claude Session Key"} placeholder={`sk-ant-...
sk-ant-...`} spellCheck={!1} className={"min-h-[140px] w-full resize-y border border-[var(--rule)] bg-[var(--surface)] p-3 font-mono text-[12.5px] leading-6 text-[var(--ink)] outline-none focus rounded-2xl shadow-[var(--shadow-xs)]:border-[var(--ink)]"} />}</div>}{<div className={"border-t border-[var(--rule)] pt-3"}>{<div className={"mb-2 flex items-center justify-between gap-3"}>{<div>{<h3 className={"text-[13px] font-medium text-[var(--ink)]"}>{"待入队列表"}</h3>}{<p className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{"可逐条修改或删除，修改会同步回上方文本。"}</p>}</div>}{kt.length > 0 && <ConsoleButton variant={"ghost"} onClick={() => _e("")} disabled={X}>{"清空"}</ConsoleButton>}</div>}{kt.length === 0 ? <div className={"grid min-h-24 place-items-center border-y border-[var(--rule)] text-[12.5px] text-[var(--ink-3)]"}>{"粘贴后将按换行生成可编辑列表"}</div> : <div className={"max-h-[320px] overflow-y-auto rounded-[8px] border border-[var(--rule)] bg-[var(--surface)]"}>{kt.map(se => <div className={`grid grid-cols-[36px_minmax(0,1fr)_auto_auto] items-center gap-2 border-t px-2 py-2 first:border-t-0 ${se.duplicate?"border-[var(--warn)]/30 bg-[var(--warn-weak)]":"border-[var(--rule)]"}`} key={se.sourceIndex}>{<span className={"text-right text-[12px] text-[var(--ink-3)]"}>{se.lineNumber}</span>}{<input value={se.value} onChange={st => _e(yt => QZ(yt, se.sourceIndex, st.target.value))} aria-label={`第 ${se.lineNumber} 行 Session Key`} spellCheck={!1} className={"h-8 min-w-0 rounded-[8px] border border-[var(--rule)] bg-[var(--bg)] px-2.5 text-[12.5px] text-[var(--ink)] outline-none focus:border-[var(--ink)]"} />}{<div className={"min-w-[42px]"}>{se.duplicate && <ConsoleBadge tone={"warn"}>{"重复"}</ConsoleBadge>}</div>}{<div>{<Components.Vo label={`删除第 ${se.lineNumber} 行`} onClick={() => _e(st => ZZ(st, se.sourceIndex))} disabled={X} danger={!0}>{<Components.pd size={14} />}</Components.Vo>}</div>}</div>)}</div>}</div>}</div>}</Components.bd>}{<Components.bd open={!!Z} title={Z ? `配置 ${Z.session_key_hint}` : "队列配置"} width={760} onClose={() => le(null)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => le(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={() => void gr()} disabled={X}>{X && <Components.Pl size={14} className={"animate-spin"} />}{"保存配置"}</ConsoleButton>}</Fragment>}>{Z && <Components.Bte value={Ue} templates={R} groups={z} proxies={P} onChange={Ze} onPolicyChange={mn} onGroupToggle={Cr} key={Z.id} />}</Components.bd>}{<Components.bd open={$e} title={Ct.id ? "编辑自动上号规则" : "新建自动上号规则"} width={860} onClose={() => void Ar()} footer={<Fragment>{<ConsoleButton variant={"ghost"} className={"min-h-11 sm:min-h-0"} onClick={() => void Ar()}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} className={"min-h-11 sm:min-h-0"} onClick={() => void vr()} disabled={X || !Cte(Ct)}>{X && <Components.Pl size={14} className={"animate-spin"} />}{Ct.id ? "保存更改" : Ct.enabled ? "创建启用配置" : "创建停用规则"}</ConsoleButton>}</Fragment>}>{!$ && <div className={"mb-4 flex items-start gap-2 border-y border-[var(--warn)]/40 py-2 text-[12.5px] text-[var(--warn)]"}>{<Components.kT size={14} className={"mt-px shrink-0"} />}{<span>{"执行器关闭；规则只会保存配置，不会自动触发。"}</span>}</div>}{<Components._te draft={Ct} tasks={[]} templates={R} groups={z} proxies={P} workerEnabled={$} onChange={ve} onPolicyChange={Xt} onGroupToggle={Qt} onDeleteTask={() => void kr(Ct.id)} busy={X} key={Ct.id ?? "new"} />}</Components.bd>}{<ConsoleModal open={!!q} title={(q == null ? void 0 : q.length) === 1 ? "立即重试" : `批量重试 · ${(q==null?void 0:q.length)??0}`} onClose={() => !X && pe(null)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => pe(null)} disabled={X}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={() => void Xn()} disabled={X}>{X ? <Components.Pl size={14} className={"animate-spin"} /> : <Components.tp size={14} />}{"确认重试"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4"}>{<p className={"text-[13px] leading-5 text-[var(--ink-2)]"}>{"将 "}{(q == null ? void 0 : q.length) ?? 0}{" 条失败记录重新放回待处理队列。"}</p>}{<div className={"border border-[var(--rule)] bg-[var(--mute-bg)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleCheckbox label={"是否换绑代理 IP"} checked={ke} onChange={se => wt(se.target.checked)} />}{<p className={"mt-2 text-[12px] leading-4 text-[var(--ink-3)]"}>{"勾选后会排除该条原绑定 IP，并从健康代理池重新选择；直连或指定代理也会切换为自动代理。"}</p>}</div>}</div>}</ConsoleModal>}</div>
}
return OnboardingPage;
}
