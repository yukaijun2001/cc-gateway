import * as p from 'react';
import { Fragment } from 'react';
import {LoadError, SkeletonRegion, SkeletonTableRows, SkeletonText} from '../../components/skeleton.tsx';
import {useNavigate as ai,useSearchParams as Ud} from 'react-router-dom';
import {useAuth as Or,requestText as c4} from '../../store/preserved-console.ts';
import {isVendorAdministrator as Eu,isVendorAgent} from '../../permissions/console-access.ts';
import {ConsoleButton,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleSelect,ConsoleBadge,ConsoleInput,ConsoleToolbar,FieldLabel} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {vendorsResources,policyTemplatesResources,disguiseTemplatesResources,outboundProxiesResources} from '../../api/extended-resources.ts';
import {groupResources} from '../../api/resources.ts';
import type {GroupRecord} from '../../api/groups.ts';
import type {VendorRecord,VendorList,VendorCreationCounts,VendorPolicyManage,VendorProxy,VendorToast,VendorTemplate,VendorPageDependencies} from './vendor-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createVendorsPage(dependencies:VendorPageDependencies){
const {Components,Nk,qw,gbe,v4,Yo,hbe,Op,fbe,mbe,OI,yK,wK,Ek,gf,sj,vbe,ij,BV,ox,kk,mK,bK,jK,vA,_4,my,vendorOwnershipLine,Gw,xbe,BB,DI}=dependencies;
function VendorsPage() {
    const [loaded, setLoaded] = p.useState(false);
    const e = ai(),
        [t, r] = Ud(),
        s = p.useMemo(() => Nk(t.toString()), [t]),
        i = Or(ce => ce.user),
        a = Eu(i),
        ag = isVendorAgent(i),
        vendorPlatform = a || ag,
        [o, u] = p.useState("standard"),
        [d, h] = p.useState(""),
        [assignAgentId, setAssignAgentId] = p.useState(""),
        [applyToMembers, setApplyToMembers] = p.useState(!1),
        [assignOpen, setAssignOpen] = p.useState(!1),
        [ownerFilter, setOwnerFilter] = p.useState(""),
        [m, x] = p.useState<VendorRecord[]>([]),
        [g, B] = p.useState<VendorCreationCounts|null>(null),
        [_, b] = p.useState<{owner_unknown:number;parent_unknown:number}|undefined>(),
        [y, j] = p.useState<string|null>(null),
        [k, D] = p.useState(!0),
        [O, N] = p.useState(!1),
        [S, E] = p.useState(""),
        [M, A] = p.useState(""),
        [z, G] = p.useState(""),
        [R, K] = p.useState(""),
        [P, I] = p.useState(!1),
        [$, Y] = p.useState<VendorToast|null>(null),
        [V, W] = p.useState<string|null>(null),
        [X, L] = p.useState<VendorRecord|null>(null),
        [H, re] = p.useState(s.selected),
        [ue, ye] = p.useState(s.page),
        [Me, Re] = p.useState(s.pageSize),
        [We, _e] = p.useState(!1),
        [Te, De] = p.useState(qw),
        [Z, le] = p.useState("day"),
        [Ue, Ze] = p.useState(qw),
        [$e, Qe] = p.useState(qw),
        [Ct, ve] = p.useState("0"),
        [dt, Ut] = p.useState("24"),
        [ct, mt] = p.useState(!1),
        [q, pe] = p.useState(""),
        [ke, wt] = p.useState(""),
        [kt, it] = p.useState(""),
        [Cn, xt] = p.useState("active"),
        [Hr, ht] = p.useState(!1),
        [zt, Wt] = p.useState("inherit"),
        [Ne, rt] = p.useState(!1),
        [jt, Yt] = p.useState<VendorPolicyManage|null>(null),
        [Bt, at] = p.useState<VendorTemplate[]>([]),
        [Yr, Tt] = p.useState<VendorTemplate[]>([]),
        [mr, Nt] = p.useState<GroupRecord[]>([]),
        [Xn, Fr] = p.useState<string[]>([]),
        [on, br] = p.useState<string[]>([]),
        [cr, gr] = p.useState<string[]>([]),
        [Zt, En] = p.useState<VendorRecord|null>(null),
        [Ar, vr] = p.useState<string[]>([]),
        [kr, mn] = p.useState<VendorProxy[]>([]),
        [Xt, Cr] = p.useState(0),
        [Qt, se] = p.useState(1),
        [st, yt] = p.useState(""),
        [pr, os] = p.useState(""),
        [Tr, Qn] = p.useState(!1),
        [Ur, zr] = p.useState(""),
        [Jt, er] = p.useState(!1),
        [Rt, pn] = p.useState(!0),
        [Be, pt] = p.useState(""),
        [Et, gt] = p.useState(s.q),
        [ne, je] = p.useState(s.role),
        [Je, tr] = p.useState(gbe),
        [sr, xr] = p.useState(!1),
        lr = p.useRef(0),
        Zn = p.useRef(0),
        Ps = p.useCallback(async (ce = !1, Ot = !1) => {
            const Ft = ++Zn.current;
            if (ce || D(!0), E(""), A(""), G(""), K(""), !ce) try {
                const Ht = await vendorsResources.list<VendorList>();
                if (Ft !== Zn.current) return;
                setLoaded(true); B(Ht.creation_summary ?? null), b(Ht.creation_history_unknown), Yt(Ht.account_policy_manage ?? null), x(In => {
                    const ya = new Map(In.map(Rs => [Rs.id, Rs]));
                    return (Ht.items ?? []).map(Rs => {
                        var jn, fi;
                        return {
                            ...Rs,
                            usage: (jn = ya.get(Rs.id)) == null ? void 0 : jn.usage,
                            model_usage: (fi = ya.get(Rs.id)) == null ? void 0 : fi.model_usage
                        }
                    })
                })
            } catch (Ht) {
                Ft === Zn.current && A(Yo(Ht, "供应商加载失败"));
                return
            } finally {
                Ft === Zn.current && D(!1)
            }
            try {
                N(!0);
                const Ht = await vendorsResources.listIncludeUsageTrueValue(Ot?"&model_refresh=1":"");
                if (Ft !== Zn.current) return;
                x(Ht.items ?? []), B(Ht.creation_summary ?? null), b(Ht.creation_history_unknown), Yt(Ht.account_policy_manage ?? null), j(Ht.model_usage_generated_at ?? null), Ot && K("已获取可用统计，数据时间见下方。")
            } catch (Ht) {
                if (Ft !== Zn.current) return;
                Ot ? G(Yo(Ht, "用量获取失败，请稍后手动重试")) : E(Yo(Ht, "用量获取失败，请稍后手动重试"))
            } finally {
                Ft === Zn.current && N(!1)
            }
        }, []),
        di = p.useCallback(async () => {
            if (vendorPlatform) {
                pn(!1);
                return
            }
            pn(!0), pt("");
            try {
                const [ce, Ot, Ft] = await Promise.all([policyTemplatesResources.list(), disguiseTemplatesResources.list(), groupResources.list()]);
                at(ce.items ?? []), Tt(Ot.items ?? []), Nt(Ft.items ?? [])
            } catch (ce) {
                const Ot = Yo(ce, "策略模板、CC 伪装模板或分组加载失败");
                pt(Ot), Y({
                    message: Ot,
                    tone: "err"
                })
            } finally {
                pn(!1)
            }
        }, [vendorPlatform]);
    p.useLayoutEffect(() => { x([]); B(null); j(null); setLoaded(false); }, [i?.id]);
    p.useEffect(() => {
        Ps(), di()
    }, [Ps, di, i?.id]), p.useEffect(() => {
        typeof window > "u" || window.localStorage.setItem(v4, JSON.stringify({
            version: 2,
            columns: Je
        }))
    }, [Je]);
    useConsoleHydration(['/admin/vendors?include_usage=true'], ([value]) => {
        const result = value as VendorList; x(result.items ?? []); B(result.creation_summary ?? null); b(result.creation_history_unknown); Yt(result.account_policy_manage ?? null); j(result.model_usage_generated_at ?? null); setLoaded(true); D(false); N(false);
    });
    useConsoleRefresh(() => Ps(true));
    const wn = p.useCallback(() => {
        P || (W(null), L(null), pe(""), wt(""), it(""), xt("active"), ht(!1), Wt("inherit"), rt(!1), Fr([]), br([]), gr([]))
    }, [P]);

    function Zr() {
        u("standard"), h(""), setAssignAgentId(""), setApplyToMembers(!1), L(null), pe(""), wt(""), it(""), xt("active"), ht(!1), Fr([]), br(Yr.filter(ce => ce.is_default).map(ce => ce.id)), gr([]), W("create")
    }

    function Pr(ce:VendorRecord) {
        u(ce.vendor_role ?? "standard"), h(ce.parent_vendor_id ?? ""), setAssignAgentId(ce.agent_id ?? ""), setApplyToMembers(!1), L(ce), wt(ce.email ?? ""), xt(ce.status), ht(ce.can_view_pool_accounts === !0), Wt(hbe(ce.account_policy_access)), rt(ce.account_policy_delegate === !0), Fr(Array.isArray(ce.policy_template_ids) ? [...ce.policy_template_ids] : []), br(Array.isArray(ce.cc_template_ids) ? [...ce.cc_template_ids] : []), gr(Array.isArray(ce.group_ids) ? [...ce.group_ids] : []), W("edit")
    }

    function Nr(ce:VendorRecord) {
        L(ce), it(""), W("password")
    }
    const xn = p.useCallback(async (ce:number, Ot:string) => {
        const Ft = ++lr.current;
        Qn(!0), zr("");
        try {
            const Ht = new URLSearchParams({
                page: String(ce),
                limit: String(Op),
                available_for_vendor_assignment: "true"
            });
            Ot.trim() && Ht.set("q", Ot.trim());
            const In = await outboundProxiesResources.listValue<{proxies?:VendorProxy[];total?:number}>(Ht.toString());
            if (Ft !== lr.current) return;
            mn(In.proxies ?? []), Cr(In.total ?? 0)
        } catch (Ht) {
            if (Ft !== lr.current) return;
            zr(Yo(Ht, "代理列表加载失败"))
        } finally {
            Ft === lr.current && Qn(!1)
        }
    }, []);

    function Ms(ce:VendorRecord) {
        En(ce), er(!1), vr(Array.isArray(ce.proxy_ids) ? [...ce.proxy_ids] : []), yt(""), os(""), se(1), xn(1, "")
    }

    function ps() {
        P || (lr.current += 1, En(null), vr([]), mn([]), Cr(0), zr(""))
    }

    function Si(ce:p.FormEvent) {
        ce.preventDefault();
        const Ot = pr.trim();
        yt(Ot), se(1), xn(1, Ot)
    }

    function Zi(ce:number) {
        ce < 1 || ce > Math.max(1, Math.ceil(Xt / Op)) || (se(ce), xn(ce, st))
    }

    function xs(ce:boolean) {
        const Ot = kr.map(Ft => Ft.id);
        vr(Ft => fbe(Ft, Ot, ce))
    }
    async function Ls() {
        var ce;
        if (Zt) {
            if (Tr || Ur) {
                Y({
                    message: "请先等待代理列表加载成功",
                    tone: "err"
                });
                return
            }
            I(!0);
            try {
                const Ot = await vendorsResources.updateById(Zt.id, {
                        proxy_ids: Ar,
                        proxy_assign_once: Jt
                    });
                Y({
                    message: `已向 ${Zt.username} 分配 ${((ce=Ot.proxy_ids)==null?void 0:ce.length)??0} 个代理`,
                    tone: "ok"
                }), En(null), vr([]), await Ps()
            } catch (Ot) {
                Y({
                    message: Yo(Ot, "代理分配保存失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    async function _a(ce:p.FormEvent) {
        if (ce.preventDefault(), !!V) {
            if ((V === "create" || V === "edit") && (Rt || Be.length > 0)) {
                Y({
                    message: "请先等待授权选项加载成功",
                    tone: "err"
                });
                return
            }
            I(!0);
            try {
                V === "create" ? (await vendorsResources.create({
                        username: q.trim(),
                        email: ke.trim(),
                        password: kt,
                        ...vendorPlatform ? ag ? {
                            vendor_role: o === "admin" ? "admin" : "standard"
                        } : {} : {
                            vendor_role: o,
                            parent_vendor_id: o === "standard" && d || null,
                            ...o !== "agent" && (o === "admin" || !d) ? {
                                agent_id: assignAgentId || null
                            } : {},
                            policy_template_ids: Xn,
                            cc_template_ids: on,
                            group_ids: cr,
                            can_view_pool_accounts: Hr
                        },
                        ...OI({
                            actor: ag ? "agent" : a ? "vendor_admin" : "admin",
                            choice: zt,
                            delegate: Ne,
                            vendorRole: o,
                            manage: jt
                        })
                    }), Y({
                    message: vendorPlatform ? `${ag ? "下属供应商" : "子账号"}已创建，已复制当前可用的资源授权` : "供应商已创建；可在列表中点击“分配代理”授权",
                    tone: "ok"
                })) : V === "edit" && X ? (await vendorsResources.updateById(X.id, {
                        email: ke.trim(),
                        status: Cn,
                        ...vendorPlatform ? ag ? {
                            vendor_role: o === "admin" ? "admin" : "standard"
                        } : {} : {
                            vendor_role: o,
                            parent_vendor_id: o === "standard" && d || null,
                            ...o !== "agent" && (o === "admin" || !d) ? {
                                agent_id: assignAgentId || null
                            } : {},
                            policy_template_ids: Xn,
                            cc_template_ids: on,
                            group_ids: cr,
                            can_view_pool_accounts: Hr
                        },
                        ...!vendorPlatform && (X == null ? void 0 : X.vendor_role) === "agent" && applyToMembers && Cn !== X!.status ? {
                            apply_status_to_members: !0
                        } : {},
                        ...OI({
                            actor: ag ? "agent" : a ? "vendor_admin" : "admin",
                            choice: zt,
                            delegate: Ne,
                            vendorRole: o,
                            manage: jt
                        })
                    }), Y({
                    message: "供应商信息已保存",
                    tone: "ok"
                })) : V === "password" && X && (await vendorsResources.createByIdPassword(X.id, {
                        password: kt
                    }), Y({
                    message: "登录密码已重置",
                    tone: "ok"
                })), W(null), L(null), it(""), Fr([]), gr([]), await Ps()
            } catch (Ot) {
                Y({
                    message: Yo(Ot, "操作失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    async function assignSelectedToAgent() {
        if (H.length === 0) return;
        I(!0);
        try {
            const ce = await vendorsResources.createAgentAssignment({
                    vendor_ids: H,
                    agent_id: assignAgentId || null
                });
            Y({
                message: `已调整 ${ce.changed} 个供应商的归属，${ce.children_followed} 个子供应商随上级一起调整`,
                tone: "ok"
            }), setAssignOpen(!1), await Ps()
        } catch (ce) {
            Y({
                message: Yo(ce, "调整归属失败"),
                tone: "err"
            })
        } finally {
            I(!1)
        }
    }
    async function ea(ce:VendorRecord) {
        const descendants = ce.vendor_role === "agent"
            ? "\n下级账号将不再归属于该总代理，现存的供应商管理员与其子账号关系保留；后续由超管重新分配。"
            : ce.vendor_role === "admin" ? "\n下级供应商将变为未归属，后续由超管重新分配。" : "";
        if (window.confirm(`确认删除供应商“${ce.username}”？

该供应商名下的账号与代理将收归平台，不会被删除。${descendants}`)) {
            I(!0);
            try {
                await vendorsResources.removeById(ce.id), Y({
                    message: "供应商已删除，名下资源已收归平台",
                    tone: "ok"
                }), await Ps()
            } catch (Ft) {
                Y({
                    message: Yo(Ft, "删除失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    const ki = V === "create" ? ag ? "新建下属供应商" : a ? "新建子账号" : "新建供应商" : V === "edit" ? `编辑 ${(X==null?void 0:X.username)??""}` : `重置 ${(X==null?void 0:X.username)??""} 的密码`,
        gs = kr.map(ce => ce.id),
        ta = mbe(Ar, gs),
        Vs = p.useMemo(() => yK(m, Et, ne).filter(ce => !ownerFilter || (ownerFilter === "none" ? !ce.agent_id && ce.vendor_role !== "agent" : ce.agent_id === ownerFilter || ce.id === ownerFilter)), [m, Et, ne, ownerFilter]),
        Gt = p.useMemo(() => wK(Vs, ue, Me), [Vs, ue, Me]),
        Dn = p.useMemo(() => Ek({
            q: Et,
            role: ne,
            page: Gt.page,
            pageSize: Gt.pageSize,
            selected: H
        }), [Et, ne, Gt.page, Gt.pageSize, H]),
        Ni = gf.filter(ce => !sj.includes(ce));
    const ownerAgentLabel = p.useMemo(() => {
        if (ag) return i && i.username ? i.username : "不归属总代理";
        if (o === "standard" && d) {
            const ce = m.find(Ot => Ot.id === d);
            return ce && ce.agent_name ? ce.agent_name : "不归属总代理";
        }
        const ce = m.find(Ot => Ot.id === assignAgentId);
        return ce ? ce.username : "不归属总代理";
    }, [ag, i, o, d, assignAgentId, m]);
    p.useEffect(() => {
        const ce = Dn.startsWith("?") ? Dn.slice(1) : Dn;
        t.toString() !== ce && r(ce, {
            replace: !0
        })
    }, [Dn, t, r]), p.useEffect(() => {
        Gt.page !== ue && ye(Gt.page)
    }, [ue, Gt.page]);
    async function hi(ce:string) {
        if (H.length === 0) {
            Y({
                message: "请先勾选要导出的供应商",
                tone: "err"
            });
            return
        }
        mt(!0);
        try {
            const Ot = await c4("/admin/vendors/export", {
                method: "POST",
                body: JSON.stringify({
                    kind: ce,
                    vendor_ids: H,
                    ...Z === "all" ? {
                        range: "all"
                    } : Z === "custom" ? {
                        from: Ue,
                        to: $e
                    } : {
                        date: Te,
                        start_hour: Number(Ct),
                        end_hour: Number(dt)
                    }
                })
            });
            vbe(`vendor-${ce}-${Z==="all"?"all":Z==="custom"?`${Ue}-${$e}`:Te}.csv`, Ot), Y({
                message: ce === "details" ? "时间段明细已导出" : "供应商额度已导出",
                tone: "ok"
            }), _e(!1)
        } catch (Ot) {
            Y({
                message: Yo(Ot, "导出失败"),
                tone: "err"
            })
        } finally {
            mt(!1)
        }
    }

    function Mi(ce:string, Ot:boolean) {
        sj.includes(ce) || tr(Ft => ij(Ot ? [...Ft, ce] : Ft.filter(Ht => Ht !== ce)))
    }

    function ar(ce:string) {
        return Je.includes(ce)
    }
    return <div className={"mx-auto w-full min-w-0 max-w-[1200px] space-y-6"} aria-busy={k || O}>{O && <div className={"sticky top-0 z-40 -mx-4 mb-1 h-0.5 overflow-hidden bg-[var(--rule)] sm:-mx-6"}>{<div className={"h-full w-full origin-left animate-pulse bg-[var(--accent)]"} />}</div>}{<header className={"flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{ag ? "下属供应商管理" : a ? "子账号管理" : "供应商管理"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--mute)]"}>{ag ? "管理归属你的供应商管理员、独立供应商及其子供应商；身份、上级和归属由平台管理员调整，下方统计只汇总下属" : a ? "管理直属普通供应商；下方统计仅汇总子账号，含自身的总用量请查看用量统计" : "管理供应商身份、上下级关系、归属总代理及资源授权"}{" · "}{k && !loaded ? <SkeletonText width="8em" /> : M && m.length === 0 ? "数量未加载" : Et.trim() || ne !== "all" ? `筛选 ${Vs.length} / 全部 ${m.length}` : `共 ${m.length} 个`}{O ? " · 金额加载中" : ""}</p>}</div>}{<div className={"flex flex-wrap gap-2"}>{<ConsoleButton disabled={k || O} onClick={() => void Ps()}>{"刷新列表"}</ConsoleButton>}{<ConsoleButton variant={"default"} disabled={H.length === 0} onClick={() => _e(!0)}>{"批量导出"}{H.length ? ` · ${H.length}` : ""}</ConsoleButton>}{!vendorPlatform && <ConsoleButton variant={"default"} disabled={H.length === 0} onClick={() => {
                        setAssignAgentId(""), setAssignOpen(!0)
                    }}>{"更改归属"}{H.length ? ` · ${H.length}` : ""}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={Zr}>{ag ? "新建下属供应商" : a ? "新建子账号" : "新建供应商"}</ConsoleButton>}</div>}</header>}{<div className={"border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-2 rounded-2xl shadow-[var(--shadow-xs)]"}>{<p className={"text-[13px]"}>{"累计创建包含已归档账号，按首次创建时的供应商和母账号归属统计；转移或删除子账号不改变历史数量。"}</p>}{vendorPlatform && <Fragment>{<p className={"text-[13px] text-[var(--mute)]"}>{"我的累计创建"}</p>}{k && !loaded && !g ? <SkeletonRegion label="加载累计创建"><SkeletonText width="14em" /></SkeletonRegion> : <Components.ck counts={g} />}</Fragment>}{_ && (_.owner_unknown > 0 || _.parent_unknown > 0) && <p className={"text-[13px] text-[var(--warn)]"}>{"全站历史归属未知 "}{_.owner_unknown.toLocaleString()}{" 个 · 母账号归属待核实 "}{_.parent_unknown.toLocaleString()}{" 个。未核实的归属不计入对应统计。"}</p>}</div>}{M && <LoadError message={M} onRetry={() => void Ps()} retrying={k} compact />}{S && <div role={"alert"} className={"flex items-center gap-3 text-xs text-[var(--err)]"}>{<span>{S}{"；已保留供应商列表和上次成功的统计，未获取的金额显示为 —。"}</span>}{<ConsoleButton size={"sm"} disabled={k || O} onClick={() => void Ps(!0)}>{"重试用量统计"}</ConsoleButton>}</div>}{<Components.dx usage={y ? BV(m.map(ce => ce.model_usage)) : null} generatedAt={y} loading={k || O} error={z} message={R} scopeLabel={"全部已加载供应商（不随分页或搜索变化）"} onRefresh={() => void Ps(!0, !0)} />}{<ConsoleToolbar>{<FieldLabel label={"搜索"}>{<ConsoleInput aria-label={"搜索供应商"} value={Et} onChange={ce => {
                        gt(ce.target.value), ye(1)
                    }} placeholder={"用户名 / 邮箱 / 身份 / 上级…"} />}</FieldLabel>}{!vendorPlatform && <FieldLabel label={"身份"}>{<ConsoleSelect aria-label={"筛选供应商身份"} value={ne} onChange={ce => {
                        je(ce.target.value), ye(1)
                    }}>{<option value={"all"}>{"全部"}</option>}{<option value={"agent"}>{"总代理"}</option>}{<option value={"admin"}>{"供应商管理员"}</option>}{<option value={"standard"}>{"普通供应商"}</option>}</ConsoleSelect>}</FieldLabel>}{!vendorPlatform && <FieldLabel label={"归属"}>{<ConsoleSelect aria-label={"筛选归属总代理"} value={ownerFilter} onChange={ce => {
                        setOwnerFilter(ce.target.value), ye(1)
                    }}>{<option value={""}>{"全部归属"}</option>}{<option value={"none"}>{"未归属总代理"}</option>}{m.filter(ce => ce.vendor_role === "agent").map(ce => <option value={ce.id} key={ce.id}>{ce.username}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"每页"}>{<ConsoleSelect aria-label={"每页条数"} value={String(Me)} onChange={ce => {
                        Re(Number(ce.target.value) || ox), ye(1)
                    }}>{kk.map(ce => <option value={ce} key={ce}>{ce}</option>)}</ConsoleSelect>}</FieldLabel>}{<div className={"ml-auto flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{k && !loaded ? <SkeletonText width="5em" /> : M && m.length === 0 ? "—" : Et.trim() || ne !== "all" ? `${Vs.length} / ${m.length}` : `${m.length} 条`}</span>}{<div className={"relative"}>{<ConsoleButton variant={"default"} size={"sm"} onClick={() => xr(ce => !ce)}>{"列"}</ConsoleButton>}{sr && <div className={"absolute right-0 top-[calc(100%+4px)] z-30 w-[220px] border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] rounded p-2"}>{<div className={"text-[12px] text-[var(--ink-3)] px-1 pb-1"}>{"显示列"}</div>}{<div className={"grid grid-cols-1 gap-1"}>{Ni.map(ce => <ConsoleCheckbox label={mK[ce]} checked={Je.includes(ce)} onChange={Ot => Mi(ce, Ot.target.checked)} key={ce} />)}</div>}</div>}</div>}</div>}</ConsoleToolbar>}{<div className={"w-full min-w-0 overflow-x-auto overscroll-x-contain rounded border border-[var(--rule)] bg-[var(--surface)]"}>{<table className={"w-full whitespace-nowrap border-collapse text-[13px]"} style={{
                    minWidth: bK(Je.length)
                }}>{<thead>{<tr className={"border-b border-[var(--rule)] text-left text-[12px] text-[var(--ink-3)]"}>{<th className={"px-3 py-2"}>{<ConsoleCheckbox aria-label={"全选当前页"} checked={Gt.items.length > 0 && Gt.items.every(ce => H.includes(ce.id))} onChange={ce => {
                                    const Ot = Gt.items.map(Ft => Ft.id);
                                    re(Ft => ce.target.checked ? [...new Set([...Ft, ...Ot])] : Ft.filter(Ht => !Ot.includes(Ht)))
                                }} />}</th>}{ar("username") && <th className={"px-3 py-2"}>{"用户名"}</th>}{ar("role") && <th className={"px-3 py-2"}>{"身份 / 上级"}</th>}{ar("email") && <th className={"px-3 py-2"}>{"邮箱"}</th>}{ar("status") && <th className={"px-3 py-2"}>{"状态"}</th>}{ar("account_count") && <th className={"px-3 py-2 text-right"}>{"名下账号数"}</th>}{ar("creation_counts") && <th className={"px-3 py-2 text-left"}>{"累计创建（含归档）"}</th>}{ar("proxy_count") && <th className={"px-3 py-2 text-right"}>{"名下代理数"}</th>}{ar("today_cost") && <th className={"px-3 py-2 text-right"}>{"今日消耗"}</th>}{ar("cost_7d") && <th className={"px-3 py-2 text-right"}>{"7d 消耗"}</th>}{ar("cost_30d") && <th className={"px-3 py-2 text-right"}>{"30d 消耗"}</th>}{ar("opus_usage") && <th className={"px-3 py-2"}>{"Opus 已用额度"}</th>}{ar("fable_usage") && <th className={"px-3 py-2"}>{"Fable 已用额度"}</th>}{ar("created_at") && <th className={"px-3 py-2"}>{"创建时间"}</th>}{ar("action") && <th className={"px-3 py-2 text-right"}>{"操作"}</th>}</tr>}</thead>}{<tbody>{Gt.items.map(ce => {
                        var Ot, Ft, Ht;
                        return <tr className={"border-b border-[var(--rule)] last:border-b-0"} key={ce.id}>{<td className={"px-3 py-3"}>{<ConsoleCheckbox aria-label={`选择 ${ce.username}`} checked={H.includes(ce.id)} onChange={() => re(In => jK(In, ce.id))} />}</td>}{ar("username") && <td className={"px-3 py-3 font-medium text-[var(--ink)]"}>{<button type={"button"} className={"hover:underline"} onClick={() => e(vA(ce.id, Dn))}>{ce.username}</button>}</td>}{ar("role") && <td className={"px-3 py-3"}>{my(ce.vendor_role)}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{ce.parent_vendor_name ? `上级：${ce.parent_vendor_name}` : "无上级"}</div>}{(!vendorPlatform || ce.vendor_role === "agent") && <div className={"text-[12.5px] text-[var(--ink-3)]"}>{vendorOwnershipLine(ce)}</div>}</td>}{ar("email") && <td className={"px-3 py-3 text-[var(--ink-2)]"}>{ce.email || "—"}</td>}{ar("status") && <td className={"px-3 py-3"}>{<ConsoleBadge tone={ce.status === "active" ? "ok" : "warn"}>{ce.status === "active" ? "正常" : "已停用"}</ConsoleBadge>}</td>}{ar("account_count") && <td className={"px-3 py-3 text-right tabular-nums"}>{ce.account_count}</td>}{ar("creation_counts") && <td className={"px-3 py-3"}>{<Components.ck counts={ce.creation_counts} />}</td>}{ar("proxy_count") && <td className={"px-3 py-3 text-right tabular-nums"}>{ce.proxy_count}</td>}{ar("today_cost") && <td className={"px-3 py-3 text-right tabular-nums"}>{Gw((Ot = ce.usage) == null ? void 0 : Ot.today_cost)}</td>}{ar("cost_7d") && <td className={"px-3 py-3 text-right tabular-nums"}>{Gw((Ft = ce.usage) == null ? void 0 : Ft.cost_7d)}</td>}{ar("cost_30d") && <td className={"px-3 py-3 text-right tabular-nums"}>{Gw((Ht = ce.usage) == null ? void 0 : Ht.cost_30d)}</td>}{ar("opus_usage") && <td className={"px-3 py-3"}>{<Components._f usage={ce.model_usage} model={"opus"} generatedAt={y} />}</td>}{ar("fable_usage") && <td className={"px-3 py-3"}>{<Components._f usage={ce.model_usage} model={"fable"} generatedAt={y} />}</td>}{ar("created_at") && <td className={"px-3 py-3 text-[var(--ink-3)]"}>{xbe(ce.created_at)}</td>}{ar("action") && <td className={"px-3 py-3"}>{<div className={"flex justify-end gap-1"}>{<ConsoleButton size={"sm"} variant={"ghost"} disabled={P} onClick={() => e(vA(ce.id, Dn))}>{"详情"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={P} onClick={() => e(_4(ce.id, Dn))}>{"查看用量"}</ConsoleButton>}{!vendorPlatform && <ConsoleButton size={"sm"} variant={"ghost"} disabled={P} onClick={() => Ms(ce)}>{"分配代理"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={P} onClick={() => Pr(ce)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={P} onClick={() => Nr(ce)}>{"重置密码"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} disabled={P} onClick={() => void ea(ce)}>{"删除"}</ConsoleButton>}</div>}</td>}</tr>
                    })}{loaded && !M && m.length === 0 && <tr>{<td colSpan={Je.length + 1} className={"px-3 py-10 text-center text-[var(--ink-3)]"}>{"还没有供应商。新建后即可为其分配账号与代理。"}</td>}</tr>}{!k && m.length > 0 && Vs.length === 0 && <tr>{<td colSpan={Je.length + 1} className={"px-3 py-10 text-center text-[var(--ink-3)]"}>{"没有匹配的供应商"}</td>}</tr>}{k && !loaded && <SkeletonTableRows columns={Je.length + 1} rows={6} />}</tbody>}</table>}</div>}{<div className={"flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--ink-3)]"}>{<span>{"第 "}{Gt.page}{" / "}{Gt.totalPages}{" 页 · "}{Gt.total}{" 条"}</span>}{<div className={"flex gap-2"}>{<ConsoleButton size={"sm"} variant={"ghost"} disabled={Gt.page <= 1} onClick={() => ye(Gt.page - 1)}>{"上一页"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={Gt.page >= Gt.totalPages} onClick={() => ye(Gt.page + 1)}>{"下一页"}</ConsoleButton>}</div>}</div>}{<ConsoleModal open={We} title={"批量导出"} onClose={() => {
                ct || _e(!1)
            }} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={ct} onClick={() => _e(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"default"} disabled={ct} onClick={() => void hi("summary")}>{"导出供应商额度"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={ct} onClick={() => void hi("details")}>{"导出时间段明细"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4"}>{<p className={"text-[13px] text-[var(--ink-3)]"}>{"已选 "}{H.length}{" 个供应商，可导出全部历史或自定义日期范围。"}</p>}{<FieldLabel label={"导出范围"}>{<ConsoleSelect value={Z} onChange={ce => le(ce.target.value)}>{<option value={"day"}>{"单日／小时"}</option>}{<option value={"custom"}>{"自定义日期"}</option>}{<option value={"all"}>{"全部历史"}</option>}</ConsoleSelect>}</FieldLabel>}{Z === "custom" && <div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"开始日期"}>{<ConsoleInput type={"date"} value={Ue} onChange={ce => Ze(ce.target.value)} />}</FieldLabel>}{<FieldLabel label={"结束日期"}>{<ConsoleInput type={"date"} value={$e} onChange={ce => Qe(ce.target.value)} />}</FieldLabel>}</div>}{Z === "day" && <Fragment>{<FieldLabel label={"导出日期"}>{<ConsoleInput type={"date"} value={Te} onChange={ce => De(ce.target.value)} />}</FieldLabel>}{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"开始小时"}>{<ConsoleInput type={"number"} min={0} max={23} value={Ct} onChange={ce => ve(ce.target.value)} />}</FieldLabel>}{<FieldLabel label={"结束小时"}>{<ConsoleInput type={"number"} min={1} max={24} value={dt} onChange={ce => Ut(ce.target.value)} />}</FieldLabel>}</div>}</Fragment>}</div>}</ConsoleModal>}{<ConsoleModal open={assignOpen} title={"更改归属总代理"} onClose={() => {
                P || setAssignOpen(!1)
            }} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={P} onClick={() => setAssignOpen(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={P} onClick={() => void assignSelectedToAgent()}>{P ? "保存中…" : "确认调整"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4"}>{<p className={"text-[14px] text-[var(--ink-2)]"}>{"已选 "}{H.length}{" 个供应商。供应商管理员的子供应商会一起调整；子供应商和总代理不能单独调整归属，选中它们时整批不会保存。"}</p>}{<FieldLabel label={"归属总代理"}>{<ConsoleSelect value={assignAgentId} onChange={ce => setAssignAgentId(ce.target.value)}>{<option value={""}>{"移出总代理（不归属）"}</option>}{m.filter(ce => ce.vendor_role === "agent" && ce.status === "active").map(ce => <option value={ce.id} key={ce.id}>{ce.username}</option>)}</ConsoleSelect>}</FieldLabel>}</div>}</ConsoleModal>}{<ConsoleModal open={V !== null} title={ki} onClose={wn} size={V === "create" || V === "edit" ? "lg" : "md"} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={P} onClick={wn}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} type={"submit"} form={"vendor-form"} disabled={P || (V === "create" || V === "edit") && (Rt || Be.length > 0)}>{P ? "保存中…" : V === "password" ? "重置密码" : "保存"}</ConsoleButton>}</Fragment>}>{<form id={"vendor-form"} className={"space-y-4"} onSubmit={ce => void _a(ce)}>{V === "create" && <Fragment>{<FieldLabel label={"用户名"}>{<ConsoleInput required={!0} autoFocus={!0} value={q} onChange={ce => pe(ce.target.value)} placeholder={"vendor-name"} />}</FieldLabel>}{<FieldLabel label={"邮箱"}>{<ConsoleInput required={!0} type={"email"} value={ke} onChange={ce => wt(ce.target.value)} placeholder={"vendor@example.com"} />}</FieldLabel>}{<FieldLabel label={"初始密码"} hint={"至少 8 个字符"}>{<ConsoleInput required={!0} type={"password"} minLength={8} value={kt} onChange={ce => it(ce.target.value)} autoComplete={"new-password"} />}</FieldLabel>}</Fragment>}{V === "edit" && <Fragment>{<FieldLabel label={"用户名"} hint={"供应商用户名创建后不可修改"}>{<ConsoleInput value={(X == null ? void 0 : X.username) ?? ""} disabled={!0} />}</FieldLabel>}{<FieldLabel label={"邮箱"}>{<ConsoleInput required={!0} autoFocus={!0} type={"email"} value={ke} onChange={ce => wt(ce.target.value)} />}</FieldLabel>}{<FieldLabel label={"状态"}>{<ConsoleSelect value={Cn} onChange={ce => xt(ce.target.value)}>{<option value={"active"}>{"正常"}</option>}{<option value={"suspended"}>{"停用"}</option>}</ConsoleSelect>}</FieldLabel>}{!vendorPlatform && (X == null ? void 0 : X.vendor_role) === "agent" && Cn !== X!.status && <FieldLabel label={"名下供应商"} hint={`名下共 ${X!.agent_member_count ?? 0} 个供应商（含子供应商）。不勾选时只${Cn === "suspended" ? "停用" : "启用"}总代理自己，名下供应商照常工作。`}>{<ConsoleCheckbox label={`同时${Cn === "suspended" ? "停用" : "启用"}名下全部供应商`} checked={applyToMembers} onChange={ce => setApplyToMembers(ce.target.checked)} />}</FieldLabel>}</Fragment>}{a && V === "create" && <p className={"text-[13px] text-[var(--ink-3)]"}>{"子账号身份为普通供应商。创建时复制你当前可用的分组、策略模板、CC 模板及代理授权；后续授权由平台管理员调整。子账号只能查看和管理自己上的号，不能创建下级。"}</p>}{ag && V === "create" && <Fragment>{<FieldLabel label={"供应商身份"} hint={"新建的供应商自动归属你。供应商管理员可以再建自己的子供应商。"}>{<ConsoleSelect value={o === "admin" ? "admin" : "standard"} onChange={ce => u(ce.target.value)}>{<option value={"standard"}>{"普通供应商"}</option>}{<option value={"admin"}>{"供应商管理员"}</option>}</ConsoleSelect>}</FieldLabel>}{<p className={"text-[13px] text-[var(--ink-3)]"}>{"创建时复制你当前可用的分组、策略模板、CC 模板及代理授权；后续授权、身份和归属由平台管理员调整。"}</p>}</Fragment>}{!a && !ag && (V === "create" || V === "edit") && <Fragment>{<FieldLabel label={"供应商身份"}>{<ConsoleSelect value={o} onChange={ce => {
                                u(ce.target.value), h(""), ce.target.value === "agent" && setAssignAgentId("")
                            }}>{<option value={"standard"}>{"普通供应商"}</option>}{<option value={"admin"}>{"供应商管理员"}</option>}{<option value={"agent"}>{"总代理"}</option>}</ConsoleSelect>}</FieldLabel>}{o !== "agent" && (o === "standard" && d ? <FieldLabel label={"归属总代理"} hint={"子供应商跟随上级的归属；要调整请修改它的供应商管理员。"}>{<ConsoleInput value={ownerAgentLabel} disabled={!0} />}</FieldLabel> : <FieldLabel label={"归属总代理"} hint={o === "admin" ? "可选；改归属时他的子供应商会一起过去。总代理可以管理名下全部供应商，但不能查看他们的账号数据。" : "可选；总代理可以管理名下全部供应商，但不能查看他们的账号数据。"}>{<ConsoleSelect value={assignAgentId} onChange={ce => setAssignAgentId(ce.target.value)}>{<option value={""}>{"不归属总代理"}</option>}{m.filter(ce => ce.vendor_role === "agent" && (ce.status === "active" || ce.id === assignAgentId)).map(ce => <option value={ce.id} key={ce.id}>{ce.username}{ce.status !== "active" ? "（已停用）" : ""}</option>)}</ConsoleSelect>}</FieldLabel>)}{o === "standard" && <FieldLabel label={"上级供应商"} hint={"可选；上级可以管理其登录信息和状态，但不能查看该供应商的账号与用量。"}>{<ConsoleSelect value={d} onChange={ce => h(ce.target.value)}>{<option value={""}>{"无上级（独立供应商）"}</option>}{m.filter(ce => ce.vendor_role === "admin" && ce.id !== (X == null ? void 0 : X.id)).map(ce => <option value={ce.id} key={ce.id}>{ce.username}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"账号池可见范围"} hint={"勾选后可查看全平台无归属的可用账号、总池 RPM 和总池并发；不勾选时只看自己名下的账号，看不到下级或其他供应商的账号。"}>{<ConsoleCheckbox label={"查看总可用账号"} checked={Hr} onChange={ce => ht(ce.target.checked)} />}</FieldLabel>}{<FieldLabel label={"账号策略权限"} hint={`看不到 / 只能查看 / 可查看和调整 RPM、TPM、并发与会话上限。${o==="standard"&&d?"子供应商永远不超过上级。":""}${V==="edit"&&(X!=null&&X.effective_account_policy_access)?`当前实际：${BB(X.effective_account_policy_access)}`:""}`}>{<ConsoleSelect value={zt} onChange={ce => Wt(ce.target.value)}>{DI({
                                actor: "admin",
                                hasParent: o === "standard" && !!d
                            }).map(ce => <option value={ce.value} key={ce.value}>{ce.label}</option>)}</ConsoleSelect>}</FieldLabel>}{(o === "admin" || o === "agent") && <FieldLabel label={o === "agent" ? "下属权限" : "子供应商权限"} hint={o === "agent" ? "勾选后，他可以给名下供应商设置账号策略权限（不能超过他自己的档位），并能把这项授权下放给名下的供应商管理员。" : "勾选后，他可以给自己的子供应商单独设置账号策略权限（不能超过他自己的档位）；不勾选时子供应商跟随他或由平台管理员设置。"}>{<ConsoleCheckbox label={o === "agent" ? "允许他给名下供应商配置账号策略权限" : "允许他给子供应商配置账号策略权限"} checked={Ne} onChange={ce => rt(ce.target.checked)} />}</FieldLabel>}</Fragment>}{vendorPlatform && (V === "create" || V === "edit") && (jt != null && jt.can_delegate ? <FieldLabel label={"账号策略权限"} hint={`不能超过你自己的权限（${BB(jt.ceiling)}）。${V==="edit"&&(X!=null&&X.effective_account_policy_access)?`当前实际：${BB(X.effective_account_policy_access)}`:""}`}>{<ConsoleSelect value={zt} onChange={ce => Wt(ce.target.value)}>{DI({
                            actor: ag ? "agent" : "vendor_admin",
                            hasParent: ag ? !!(X && X.parent_vendor_id) : !0,
                            ceiling: jt.ceiling,
                            current: V === "edit" ? zt : void 0
                        }).map(ce => <option value={ce.value} key={ce.value}>{ce.label}</option>)}</ConsoleSelect>}{ag && o === "admin" && <ConsoleCheckbox label={"允许他给子供应商配置账号策略权限"} checked={Ne} onChange={ce => rt(ce.target.checked)} />}</FieldLabel> : V === "edit" && (X != null && X.effective_account_policy_access) ? <p className={"text-[13px] text-[var(--ink-3)]"}>{"账号策略权限："}{BB(X.effective_account_policy_access)}{"（由平台管理员配置）"}</p> : null)}{!a && !ag && (V === "create" || V === "edit") && <div className={"grid gap-4 border-t border-[var(--rule)] pt-4 sm:grid-cols-2"}>{Be && <div className={"flex items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12.5px] text-[var(--err)] sm:col-span-2"}>{<span>{"授权选项加载失败："}{Be}</span>}{<ConsoleButton type={"button"} size={"sm"} variant={"ghost"} onClick={() => void di()}>{"重试"}</ConsoleButton>}</div>}{<FieldLabel label={`策略模板 · 已选 ${Xn.length}`} hint={"选中后供应商即可见并可使用；创建、编辑时均可调整，支持多选"}>{Rt ? <Components.yB /> : Bt.length === 0 ? <Components.bB>{"暂无可选策略模板"}</Components.bB> : <Components._B>{Bt.map(ce => <ConsoleCheckbox label={ce.name} checked={Xn.includes(ce.id)} onChange={Ot => Fr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id))} title={ce.description ?? void 0} key={ce.id} />)}</Components._B>}</FieldLabel>}{<FieldLabel label={`CC 伪装模板 · 已选 ${on.length}`} hint={"供应商上号时只能从已授权模板中选择；新建供应商默认勾选系统默认模板，支持多选"}>{Rt ? <Components.yB /> : Yr.length === 0 ? <Components.bB>{"暂无可选 CC 伪装模板"}</Components.bB> : <Components._B>{Yr.map(ce => <ConsoleCheckbox label={`${ce.name}${ce.is_default?" · 默认":""}`} checked={on.includes(ce.id)} onChange={Ot => br(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id))} title={ce.description ?? void 0} key={ce.id} />)}</Components._B>}</FieldLabel>}{<FieldLabel label={`账号分组 · 已选 ${cr.length}`} hint={"新增授权会自动开放；已授权但全局暂停的分组需在分组管理中恢复，支持多选"}>{Rt ? <Components.yB /> : mr.length === 0 ? <Components.bB>{"暂无可选账号分组"}</Components.bB> : <Components._B>{mr.map(ce => <ConsoleCheckbox label={`${ce.name}${ce.vendor_assignable?"":" · 全局暂停"}`} className={ce.vendor_assignable ? "" : "text-[var(--warn)]"} checked={cr.includes(ce.id)} onChange={Ot => gr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id))} key={ce.id} />)}</Components._B>}</FieldLabel>}</div>}{V === "password" && <FieldLabel label={"新密码"} hint={"至少 8 个字符；保存后旧密码立即失效"}>{<ConsoleInput required={!0} autoFocus={!0} type={"password"} minLength={8} value={kt} onChange={ce => it(ce.target.value)} autoComplete={"new-password"} />}</FieldLabel>}</form>}</ConsoleModal>}{<ConsoleModal open={Zt !== null} title={`分配代理 · ${(Zt==null?void 0:Zt.username)??""}`} onClose={ps} size={"lg"} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={P} onClick={ps}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={P || Tr || Ur.length > 0} onClick={() => void Ls()}>{P ? "保存中…" : "保存代理分配"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4"}>{<p className={"text-[13px] text-[var(--ink-3)]"}>{"按名称、IP 或端口检索代理；每页只加载 "}{Op}{" 条。同一代理 IP 可分配给多个供应商，供应商自行导入的代理不在此处显示。"}</p>}{<form className={"flex gap-2"} onSubmit={Si}>{<ConsoleInput aria-label={"搜索可分配代理"} value={pr} onChange={ce => os(ce.target.value)} placeholder={"名称、IP 或端口"} />}{<ConsoleButton type={"submit"} variant={"ghost"} disabled={Tr}>{"搜索"}</ConsoleButton>}</form>}{Ur && <div className={"flex items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12.5px] text-[var(--err)]"}>{<span>{"代理列表加载失败："}{Ur}</span>}{<ConsoleButton type={"button"} size={"sm"} variant={"ghost"} disabled={Tr} onClick={() => void xn(Qt, st)}>{"重试"}</ConsoleButton>}</div>}{<div className={"flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[var(--ink-3)]"}>{<span>{"匹配 "}{Xt}{" 个代理 · 第 "}{Qt}{" / "}{Math.max(1, Math.ceil(Xt / Op))}{" 页"}</span>}{<div className={"flex items-center gap-3"}>{<ConsoleCheckbox label={`全选当页（${gs.length}）`} aria-label={"全选当页 IP"} checked={ta} disabled={P || Tr || gs.length === 0} onChange={ce => xs(ce.target.checked)} />}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={P || Ar.length === 0} onClick={() => vr([])}>{"清空已选"}</ConsoleButton>}</div>}</div>}{<ConsoleCheckbox label={"本次新增代理分配后，不再出现在管理员可分配列表"} checked={Jt} disabled={P} onChange={ce => er(ce.target.checked)} />}{<p className={"text-xs text-muted-foreground"}>{"已做一次性分配的代理不会再次出现；撤销授权后也不重新开放分配。现有授权保持不变。"}</p>}{<FieldLabel label={`共享代理 · 已选 ${Ar.length}`}>{Tr ? <Components.yB /> : kr.length === 0 ? <Components.bB>{"没有匹配的出站代理"}</Components.bB> : <Components._B>{kr.map(ce => <ConsoleCheckbox label={ce.name} checked={Ar.includes(ce.id)} onChange={Ot => vr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id))} title={ce.display_url} key={ce.id} />)}</Components._B>}</FieldLabel>}{<div className={"flex justify-end gap-2"}>{<ConsoleButton size={"sm"} variant={"ghost"} disabled={Tr || Qt <= 1} onClick={() => Zi(Qt - 1)}>{"上一页"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} disabled={Tr || Qt >= Math.max(1, Math.ceil(Xt / Op))} onClick={() => Zi(Qt + 1)}>{"下一页"}</ConsoleButton>}</div>}</div>}</ConsoleModal>}{<Components.pbe toast={$} onClose={() => Y(null)} />}</div>
}
return VendorsPage;
}
