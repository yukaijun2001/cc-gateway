import type {AccountMutationPayload} from './account-mutation-types.ts';
import * as p from 'react';
import { Fragment } from 'react';
import { ApiError as Ia } from '../../api/client.ts';
import { oauthAccountsResources, disguiseTemplatesResources, policyTemplatesResources, outboundProxiesResources } from '../../api/extended-resources.ts';
import { hideAccountPolicy as yd } from '../../store/preserved-console.ts';
import { isAccountPolicyHidden as jk, isAccountPolicyHiddenError as UB } from '../../permissions/console-access.ts';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge, SegmentedControl } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import type { JsonObject } from '../../api/resource-transport.ts';
import type { CreateAccountProps, CreateAccountDependencies, ImportProxy, ProxyPreview, ProxyAssignment, CreatePolicyTemplate, CreateDisguiseTemplate, AccountCreationSuccess, ImportResult, ImportResultItem, OverwriteDetail } from './create-account-types.ts';
export function createCreateAccountDialog(dependencies: CreateAccountDependencies) {
const {Components,Vk,Jk,s_,La,Qr,wV,Bk,H0,tee,fj,VB,Qp,e6,QF,ZF,L0,LZ,Iv,gT,At,yV,ree,gx,Fv,$0,Yh,Zm,TZ,MZ,F0,oT,Ed,Tf,xT,fx,uee,nee,c3,iee,oee,lee,dee,t6,cee,hee,CV,see,gy,aee,df,Zj}=dependencies;
function CreateAccountDialog({
    open: e,
    onClose: t,
    onSuccess: r,
    groups: s,
    canSwitchBackend: i,
    groupSelectionRequired: a,
    vendorLimitedPolicy: o,
    accountPolicyVisible: u,
    accountPolicyEditable: d = u
}: CreateAccountProps) {
    const [disguiseLoaded, setDisguiseLoaded] = p.useState(false);
    const [policyLoaded, setPolicyLoaded] = p.useState(false);
    const [disguiseError, setDisguiseError] = p.useState<string | null>(null);
    const [policyError, setPolicyError] = p.useState<string | null>(null);
    const [referencesRevision, setReferencesRevision] = p.useState(0);
    const [proxyError, setProxyError] = p.useState<string | null>(null);
    const [proxyRevision, setProxyRevision] = p.useState(0);
    const [proxyBackend, setProxyBackend] = p.useState<string | null>(null);
    const [previewError, setPreviewError] = p.useState<string | null>(null);
    const [h, m] = p.useState(1), [x, g] = p.useState("oauth_native"), [B, _] = p.useState("anthropic"), [b, y] = p.useState("direct"), [j, k] = p.useState(""), [D, O] = p.useState<ImportProxy[]>([]), [N, S] = p.useState(""), [E, M] = p.useState(!1), [A, z] = p.useState(() => new Set<string>), [G, R] = p.useState<ProxyPreview|null>(null), [K, P] = p.useState<ProxyAssignment[]>([]), [I, $] = p.useState(!1), [Y, V] = p.useState(""), [W, X] = p.useState(""), L = Vk({
        resumeLatest: !1,
        onFinished: ee => {
            jl(), X(Jk(ee))
        }
    }), H = L.active || L.starting, [re, ue] = p.useState("new"), [ye, Me] = p.useState(""), [Re, We] = p.useState(""), [_e, Te] = p.useState(""), [De, Z] = p.useState(!1), [le, Ue] = p.useState(""), [Ze, $e] = p.useState(""), [Qe, Ct] = p.useState(""), [ve, dt] = p.useState(""), [Ut, ct] = p.useState(""), [mt, q] = p.useState(() => s_()), [pe, ke] = p.useState(""), [wt, kt] = p.useState(""), [it, Cn] = p.useState(""), [xt, Hr] = p.useState(""), [ht, zt] = p.useState(!1), [Wt, Ne] = p.useState(!1), [rt, jt] = p.useState(!1), [Yt, Bt] = p.useState(La), [at, Yr] = p.useState(Qr), [Tt, mr] = p.useState<CreatePolicyTemplate[]>([]), [Nt, Xn] = p.useState(""), Fr = p.useRef(!1), [on, br] = p.useState<CreateDisguiseTemplate[]>([]), [cr, gr] = p.useState(""), [Zt, En] = p.useState<string[]>([]), [Ar, vr] = p.useState(!1), [kr, mn] = p.useState<AccountCreationSuccess|null>(null), [Xt, Cr] = p.useState<ImportResult|null>(null), [Qt, se] = p.useState<ImportResult|null>(null), [st, yt] = p.useState(!1), [pr, os] = p.useState<string[]>([]), [Tr, Qn] = p.useState("all"), [Ur, zr] = p.useState(new Set<number>), [Jt, er] = p.useState<number[]|null>(null), [Rt, pn] = p.useState(!1), [Be, pt] = p.useState(!1), [Et, gt] = p.useState(""), {
        authKind: ne,
        inferenceBackend: je
    } = wV(x), Je = je === "docker", tr = Bk(), sr = re === "si_token", xr = re === "access_token" || sr, lr = sr ? "SI" : "OAT", Zn = ne === "oauth" && (re === "new" || re === "setup_token"), Ps = H0({
        authKind: ne,
        provider: B,
        oauthMode: re
    });
    p.useEffect(() => {
        !i && x === "oauth_docker" && (xs(), g("oauth_native"), k(""))
    }, [x, i]);
    const di = b === "manual" ? N : "";
    p.useEffect(() => {
        if (!e) { setDisguiseLoaded(false); setDisguiseError(null); return; }
        let ee = !1; setDisguiseError(null);
        return disguiseTemplatesResources.list().then(Ae => {
            if (ee) return;
            const Xe = Ae.items ?? [];
            br(Xe); setDisguiseLoaded(true)
        }).catch(cause => {
            if (!ee) setDisguiseError(cause instanceof Error ? cause.message : "CC 伪装模板加载失败")
        }), () => {
            ee = !0
        }
    }, [e, referencesRevision]), p.useEffect(() => {
        if (!e) {
            setPolicyLoaded(false); setPolicyError(null);
            Fr.current = !1;
            return
        }
        let ee = !1; setPolicyError(null);
        return policyTemplatesResources.list().then(Ae => {
            if (ee) return;
            jk(Ae) && yd();
            const Xe = Ae.items ?? [];
            mr(Xe); setPolicyLoaded(true);
            const Ve = tee(Xe);
            Ve && !Fr.current && (Fr.current = !0, Dn(Ve))
        }).catch(cause => {
            if (!ee) setPolicyError(cause instanceof Error ? cause.message : "策略模板加载失败")
        }), () => {
            ee = !0
        }
    }, [e, referencesRevision]), p.useEffect(() => {
        if (!e) return;
        let ee = !1; setProxyError(null); M(true);
        const Ae = window.setTimeout(() => {
            const Xe = di.trim(),
                Ve = new URLSearchParams({
                    limit: "1000",
                    available_for_binding: "1",
                    inference_backend: je
                });
            Xe && Ve.set("q", Xe);
            const nn = Ve.toString();
            M(!0), outboundProxiesResources.listValue(nn).then(en => {
                if (!ee) { O(fj(en.proxies ?? [], je)); setProxyBackend(je); }
            }).catch(cause => {
                if (!ee) setProxyError(cause instanceof Error ? cause.message : "代理列表加载失败")
            }).finally(() => {
                ee || M(!1)
            })
        }, di.trim() ? 250 : 0);
        return () => {
            ee = !0, window.clearTimeout(Ae)
        }
    }, [e, di, je, proxyRevision]), p.useEffect(() => {
        !tr && B === "openai" && _("anthropic"), ne === "oauth" && B === "openai" && re !== "new" && ue("new")
    }, [ne, tr, B, re]), p.useEffect(() => {
        (re === "setup_token" || re === "access_token" || re === "si_token" || re === "session_key_si") && (B !== "anthropic" || Je) && (xs(), ue("new"))
    }, [Je, re, B]), p.useEffect(() => {
        Bt(ne === "api_key" ? VB : La)
    }, [x, ne]), p.useEffect(() => {
        Je && (_("anthropic"), Yr(ee => ({
            ...ee,
            max_sessions: Qp(ee.max_sessions)
        })))
    }, [Je]);
    const wn = p.useMemo(() => !!(b !== "direct" || j || le || Ze || Qe || ve || pe || wt || _e || ye || it || xt || Wt || rt), [b, j, le, Ze, Qe, ve, pe, wt, _e, ye, it, xt, Wt, rt]),
        Zr = p.useMemo(() => e6(it), [it]),
        Pr = p.useMemo(() => sr ? QF(Ut) : ZF(ve), [sr, Ut, ve]),
        Nr = p.useMemo(() => Xt ? L0(Xt) : null, [Xt]),
        xn = p.useMemo(() => ((Xt == null ? void 0 : Xt.results) ?? []).map(ee => ({
            ...ee,
            status: LZ(ee)
        })), [Xt]),
        Ms = p.useMemo(() => Tr === "all" ? xn : xn.filter(ee => ee.status === Tr), [xn, Tr]),
        ps = p.useMemo(() => Ms.filter(ee => Iv(ee.status)), [Ms]),
        Si = ps.length > 0 && ps.every(ee => Ur.has(ee.index)),
        Zi = !!kr || ((Xt == null ? void 0 : Xt.ok) ?? 0) > 0 || ((Qt == null ? void 0 : Qt.ok) ?? 0) > 0;
    p.useEffect(() => {
        const ee = new Set(xn.filter(Ae => Iv(Ae.status)).map(Ae => Ae.index));
        zr(Ae => new Set([...Ae].filter(Xe => ee.has(Xe))))
    }, [xn]), p.useEffect(() => {
        if (!(e && ne === "oauth" && (re === "session_key" || re === "session_key_si") && b === "auto" && Zr.length > 0)) {
            R(null), P([]), X(""); setPreviewError(null); $(!1);
            return
        }
        let Ae = !1; $(!0); setPreviewError(null);
        const Xe = window.setTimeout(() => {
            setPreviewError(null); $(!0), X(""), oauthAccountsResources.createImportBySessionKeyProxyPreview({
                    session_key_count: Zr.length,
                    inference_backend: je
                }).then(Ve => {
                if (Ae) return;
                const nn = gT(Ve, je);
                R(nn), P(nn.assignments), nn.proxy_pool_size === 0 && X("没有可用自动代理")
            }).catch(Ve => {
                if (!Ae) setPreviewError(Ve instanceof Error ? Ve.message : "生成预绑定失败")
            }).finally(() => {
                Ae || $(!1)
            })
        }, 250);
        return () => {
            Ae = !0, window.clearTimeout(Xe)
        }
    }, [e, ne, re, b, Zr.length, je]);

    function xs() {
        Me(""), We(""), Te(""), Z(!1)
    }

    function Ls() {
        if (!Zn) return;
        const ee = !!(ye || Re || _e);
        xs(), ee && gt("授权设置已变化，请重新生成授权链接")
    }

    function _a() {
        m(1), g("oauth_native"), _("anthropic"), y("direct"), k(""), S(""), z(new Set), R(null), P([]), $(!1), L.dismiss(), V(""), X(""), ue("new"), Me(""), We(""), Te(""), Z(!1), Ue(""), $e(""), Ct(""), dt(""), ct(""), q(s_()), ke(""), kt(""), Cn(""), Hr(""), zt(!1), Ne(!1), jt(!1), Bt(La), Yr(Qr), mr([]), Xn(""), gr(""), En([]), vr(!1), mn(null), Cr(null), se(null), os([]), gt(""), Qn("all"), zr(new Set), er(null), pn(!1), pt(!1)
    }

    function ea() {
        wn && !Zi && !window.confirm("表单尚未保存，确认关闭？") || (_a(), Zi ? r() : t())
    }

    function ki(ee = Wt, Ae = rt) {
        return ee ? {
            overwrite_existing: !0,
            ...Ae ? {
                replace_outbound_proxy: !0
            } : {}
        } : {
            overwrite_existing: !1
        }
    }
    async function gs(ee = Wt, Ae = rt) {
        if (!ee) return !0;
        const Xe = H0({
            authKind: ne,
            provider: B,
            oauthMode: re
        });
        return At.confirm(<div className={"flex flex-col gap-2 text-left"}>{<p>{"检测规则："}{Xe.identity}{"。"}</p>}{<p>{"命中后将"}{Xe.action}{"。"}</p>}{<p>{"覆盖自己的号会保留账号 ID、归属和 7d / 30d 用量。其他供应商已归档的号将强制替换为新建账号，不继承对方用量。"}</p>}{<p>{Ae ? "会将出口代理改为当前所选 IP（选择“直连”则清除代理）。" : "将保留原账号的出口代理 IP。"}</p>}</div>, {
            title: re === "session_key" || re === "session_key_si" ? "确认批量覆盖登录" : "确认覆盖已有账号登录",
            okLabel: "确认并继续",
            danger: !0
        })
    }
    async function ta(ee: unknown) {
        if (!(ee instanceof Ia) || ee.status !== 409 || ee.code !== "account_already_exists") return null;
        const Ae: OverwriteDetail = ee.detail && typeof ee.detail == "object" ? ee.detail as OverwriteDetail : {};
        if (Ae.overwrite_allowed !== !0) return null;
        const Xe = Ae.existing && typeof Ae.existing == "object" ? Ae.existing : null,
            Ve = typeof(Xe == null ? void 0 : Xe.name) == "string" ? `「${Xe!.name}」` : "该账号",
            nn = H0({
                authKind: ne,
                provider: B,
                oauthMode: re
            });
        let en = rt;
        const qt = Ae.replace_mode === "new_account" ? "new_account" : "restore";
        return await At.confirm(<div className={"flex flex-col gap-2 text-left"}>{<p>{"检测到重复账号 "}{Ve}{"，匹配规则："}{nn.identity}{"。"}</p>}{qt === "new_account" ? <p>{"该号已被其他供应商归档。确认强制替换将新建你名下的账号，不会继承对方 7d / 30d 用量。"}</p> : <p>{"确认后将直接"}{nn.action}{"，无需进入原账号详情页。"}</p>}{<label className={"flex items-start gap-2 rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-2 text-[12.5px] leading-4 text-[var(--ink-2)]"}>{<input type={"checkbox"} defaultChecked={en} onChange={mi => {
                        en = mi.currentTarget.checked
                    }} />}{<span>{"同时替换为当前所选出口代理 IP（选择“直连”会清除旧代理）；不勾选则保留旧代理。"}</span>}</label>}</div>, {
            title: "检测到重复账号，是否直接替换登录",
            okLabel: "确认替换",
            danger: !0
        }) ? (Ne(!0), jt(en), {
            replaceProxy: en
        }) : null
    }
    async function Vs() {
        if (!(Wt && !await gs())) {
            vr(!0), gt("");
            try {
                const ee = await oauthAccountsResources.authorize({
                        ...Ni(),
                        provider: B,
                        oauth_flow: re === "setup_token" ? "setup_token" : "login",
                        name: le || null,
                        ...i ? {
                            inference_backend: je
                        } : {},
                        ...o ? {} : {
                            options: Yt
                        },
                        ...ki()
                    });
                Me(ee.url), We(ee.state), Te("")
            } catch (ee) {
                gt(ee instanceof Error ? ee.message : "生成授权链接失败")
            } finally {
                vr(!1)
            }
        }
    }

    function Gt(): AccountMutationPayload {
        const ee = Je ? Qp(at.max_sessions) : at.max_sessions;
        return o ? yV({
            policy: at,
            maxSessions: ee,
            groupIds: Zt,
            policyTemplateId: Nt,
            policyVisible: d
        }) : {
            account_type: at.account_type,
            max_rpm: at.max_rpm,
            max_tpm: at.max_tpm,
            max_concurrent: at.max_concurrent,
            max_sessions: ee,
            session_ttl_seconds: at.session_ttl_seconds,
            request_timeout_seconds: at.request_timeout_seconds,
            cooldown_seconds: at.cooldown_seconds,
            max_retries: at.max_retries,
            max_daily_req: at.max_daily_req,
            max_daily_tok: at.max_daily_tok,
            max_daily_cost: at.max_daily_cost,
            weight: at.weight,
            group_ids: Zt,
            options: Yt
        }
    }

    function Dn(ee: CreatePolicyTemplate) {
        const Ae = ree({
            policy: at
        }, ee, s.map(Xe => Xe.id));
        Xn(ee.id), Yr(Je ? {
            ...Ae.policy,
            max_sessions: Qp(Ae.policy.max_sessions)
        } : Ae.policy), En(Ae.groupIds), Bt(Ae.options), gt(Ae.droppedGroupIds.length > 0 ? `模板「${ee.name}」引用了 ${Ae.droppedGroupIds.length} 个已删除的分组,已自动忽略。建议重新保存该模板。` : "")
    }

    function Ni(): JsonObject {
        return b === "auto" ? {
            outbound_proxy_mode: "auto",
            outbound_proxy_id: null
        } : b === "manual" ? {
            outbound_proxy_mode: "manual",
            outbound_proxy_id: j || null
        } : {
            outbound_proxy_mode: "direct",
            outbound_proxy_id: null
        }
    }

    function hi(ee: unknown) {
        return UB(ee as {code?: unknown} | null | undefined) ? (yd(), gt(`${ee instanceof Error?ee.message:"管理员已关闭供应商查看和修改账号策略"}，请重新提交`), m(4), !0) : !1
    }
    async function Mi() {
        if (!_e.trim() || !Re) return;
        const ee = gx(_e);
        if (!Fv(ee, Re)) {
            Te(""), gt($0), m(2);
            return
        }
        vr(!0), gt("");
        try {
            const Ae = await oauthAccountsResources.exchange({
                    code: ee,
                    pending_state: Re,
                    name: le || void 0,
                    inference_backend: je,
                    cc_template_id: B === "anthropic" ? Yh(cr) : void 0,
                    ...Ni(),
                    ...Gt()
                });
            mn({
                account_id: Ae.id,
                name: Ae.name ?? Ae.email ?? void 0,
                email: Ae.email ?? void 0,
                account_uuid: Ae.account_uuid ?? void 0,
                overwritten: Ae.overwritten,
                restored_from_archive: Ae.restored_from_archive
            }), m(5)
        } catch (Ae) {
            if (hi(Ae)) return;
            if (Zm(Ae), !Wt && await ta(Ae)) {
                xs(), gt("已允许替换登录。OAuth 授权码只能使用一次，请重新生成授权链接并完成授权。"), m(2);
                return
            }
            gt(Ae instanceof Error ? Ae.message : "换取令牌失败"), m(5)
        } finally {
            vr(!1)
        }
    }
    async function ar(ee = Wt, Ae = !1, Xe = rt): Promise<void> {
        if (!(!le.trim() || !Ze.trim() && !Qe.trim()) && !(!Ae && !await gs(ee, Xe))) {
            vr(!0), gt("");
            try {
                const Ve = await oauthAccountsResources.importRefreshToken({
                        name: le.trim(),
                        refresh_token: Ze.trim(),
                        access_token: Qe.trim() || void 0,
                        inference_backend: je,
                        ...Ni(),
                        cc_template_id: Yh(cr),
                        ...ki(ee, Xe),
                        ...Gt()
                    });
                mn({
                    account_id: Ve.id,
                    name: le,
                    email: Ve.email ?? void 0,
                    account_uuid: Ve.account_uuid ?? void 0,
                    overwritten: Ve.overwritten,
                    restored_from_archive: Ve.restored_from_archive
                }), m(5)
            } catch (Ve) {
                if (hi(Ve)) return;
                if (Zm(Ve), !ee) {
                    const nn = await ta(Ve);
                    if (nn) {
                        await ar(!0, !0, nn.replaceProxy);
                        return
                    }
                }
                gt(Ve instanceof Error ? Ve.message : "导入失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function ce() {
        var Ae;
        const ee = new Date(mt).getTime();
        if (!(Pr.entries.length === 0 || Pr.invalidLines.length > 0 || !sr && !Number.isFinite(ee)) && !(sr && Wt && !await gs())) {
            vr(!0), gt(""), se(null);
            try {
                const Xe = await oauthAccountsResources.importTokens(sr ? "si" : "access", (sr ? TZ : MZ)({
                        entries: Pr.entries,
                        expiresAt: ee,
                        outboundProxyMode: b,
                        outboundProxyId: j,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        ...sr ? {
                            overwriteExisting: Wt,
                            replaceOutboundProxy: Wt && rt
                        } : {}
                    }));
                F0(Xe.results), se(Xe), mn(Xe.ok > 0 ? {
                    account_id: `${Xe.ok}/${Xe.total}`,
                    name: `${lr} 批量导入`
                } : null), Xe.ok === 0 && gt(((Ae = Xe.results.find(Ve => !Ve.ok)) == null ? void 0 : Ae.error) ?? `没有成功导入的 ${lr}`), m(5)
            } catch (Xe) {
                if (hi(Xe)) return;
                Zm(Xe), gt(Xe instanceof Error ? Xe.message : `${lr} 导入失败`), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function Ot(ee = Wt, Ae = !1, Xe = rt): Promise<void> {
        if (!(!le.trim() || !pe.trim() || !wt.trim()) && !(!Ae && !await gs(ee, Xe))) {
            vr(!0), gt("");
            try {
                const Ve = await oauthAccountsResources.importApiKey({
                        name: le.trim(),
                        provider: B,
                        api_base_url: pe.trim(),
                        api_key: wt.trim(),
                        simulate_fingerprint: ht,
                        inference_backend: je,
                        ...ki(ee, Xe),
                        ...Ni(),
                        ...Gt()
                    });
                mn({
                    account_id: Ve.id,
                    name: Ve.name,
                    overwritten: Ve.overwritten,
                    restored_from_archive: Ve.restored_from_archive
                }), m(5)
            } catch (Ve) {
                if (hi(Ve)) return;
                if (!ee) {
                    const nn = await ta(Ve);
                    if (nn) {
                        await Ot(!0, !0, nn.replaceProxy);
                        return
                    }
                }
                gt(Ve instanceof Error ? Ve.message : "保存失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function Ft() {
        const ee = Zr;
        if (ee.length !== 0 && await gs()) {
            vr(!0), gt("");
            try {
                const Ae = await oauthAccountsResources.importSessionKeys(oT({
                        sessionKeys: ee,
                        convertToSi: re === "session_key_si",
                        outboundProxyMode: b,
                        outboundProxyId: j,
                        assignedProxyIds: b === "auto" ? K.map(Xe => Xe.proxy.id) : void 0,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        namePrefix: xt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        inferenceBackend: je,
                        overwriteExisting: Wt,
                        replaceOutboundProxy: Wt && rt
                    }));
                os(ee), yt(re === "session_key_si"), F0(Ae.results), Cr(Ae), mn(Ae.ok > 0 ? {
                    account_id: `${Ae.ok}/${Ae.total}`,
                    name: "SK 批量导入"
                } : null), Ae.ok === 0 && gt(L0(Ae).firstError ?? "没有成功导入的 SK"), m(5)
            } catch (Ae) {
                if (hi(Ae)) return;
                Zm(Ae), Cr(null), gt(Ae instanceof Error ? Ae.message : "SK 导入失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }

    function Ht(ee: number[], Ae = !1, Xe = !1) {
        const Ve = new Set(xn.filter(en => Iv(en.status) || Xe && en.status === "duplicate").map(en => en.index)),
            nn = Array.from(new Set(ee)).filter(en => Ve.has(en));
        nn.length !== 0 && (gt(""), pn(Ae), pt(Xe), er(nn))
    }

    function In(ee: number, Ae: boolean) {
        zr(Xe => {
            const Ve = new Set(Xe);
            return Ae ? Ve.add(ee) : Ve.delete(ee), Ve
        })
    }

    function ya(ee: boolean) {
        zr(Ae => {
            const Xe = new Set(Ae);
            for (const Ve of ps) ee ? Xe.add(Ve.index) : Xe.delete(Ve.index);
            return Xe
        })
    }
    async function Rs() {
        if (!(Xt != null && Xt.results) || !(Jt != null && Jt.length)) return;
        const ee = new Map(Xt.results.map(Ve => [Ve.index, Ve])),
            Ae = Jt.map(Ve => ee.get(Ve)) .filter((Ve): Ve is ImportResultItem => !!Ve),
            Xe = Ae.map(Ve => pr[Ve.index] ?? "");
        if (Xe.some(Ve => !Ve)) {
            gt("重试所需的原始 Session Key 已丢失，请返回上一步重新提交");
            return
        }
        vr(!0), gt("");
        try {
            const Ve = !Rt && Ae.every(tn => !!tn.proxy_id) ? Ae.map(tn => tn.proxy_id) : void 0,
                nn = !Rt && !Ve && b === "auto" ? Ae.map(tn => tn.proxy_id ?? null) : void 0,
                en = Rt || Ve ? "auto" : b,
                qt = await oauthAccountsResources.importSessionKeys(oT({
                        sessionKeys: Xe,
                        convertToSi: st,
                        outboundProxyMode: en,
                        outboundProxyId: en === "manual" ? j : "",
                        assignedProxyIds: Ve,
                        preferredProxyIds: nn,
                        excludeProxyIds: Rt ? Ae.map(tn => tn.proxy_id ?? null) : void 0,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        namePrefix: xt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        inferenceBackend: je,
                        overwriteExisting: Be || Wt,
                        replaceOutboundProxy: Be ? Rt : Wt && rt
                    }));
            F0(qt.results);
            for (const tn of qt.results ?? []) {
                const na = Ae[tn.index];
                na && ee.set(na.index, {
                    ...tn,
                    index: na.index
                })
            }
            const $n = [...ee.values()].sort((tn, na) => tn.index - na.index),
                mi = {
                    ...Xt,
                    total: $n.length,
                    ok: $n.filter(tn => tn.ok).length,
                    duplicate: $n.filter(tn => tn.duplicate).length,
                    failed: $n.filter(tn => !tn.ok && !tn.duplicate).length,
                    results: $n
                };
            Cr(mi), mn(mi.ok > 0 ? {
                account_id: `${mi.ok}/${mi.total}`,
                name: "SK 批量导入"
            } : null), zr(new Set), er(null), pt(!1);
            const qa = L0(mi).firstError;
            gt(mi.ok === 0 && qa ? qa : "")
        } catch (Ve) {
            UB(Ve as {code?: unknown} | null | undefined) && yd(), Zm(Ve), gt(Ve instanceof Error ? Ve.message : "SK 重试失败")
        } finally {
            vr(!1)
        }
    }

    function jn() {
        const ee = !o && Ed(Yt.clean.systemRewriteRules);
        if (ee) {
            gt(ee);
            return
        }
        if (a && Zt.length === 0) {
            gt("账号至少需要绑定一个分组");
            return
        }
        if (ne === "oauth" && (re === "new" || re === "setup_token")) return Mi();
        if (ne === "oauth" && xr) return ce();
        if (ne === "oauth" && re === "import") return ar();
        if (ne === "oauth" && (re === "session_key" || re === "session_key_si")) return Ft();
        if (ne === "api_key") return Ot()
    }
    async function fi() {
        try {
            await Tf(ye), Z(!0), setTimeout(() => Z(!1), 1500)
        } catch {}
    }
    async function Li(ee: ImportProxy) {
        z(Ae => new Set(Ae).add(ee.id));
        try {
            const Ae = await outboundProxiesResources.createByIdTest(ee.id, {});
            O(Xe => Xe.map(Ve => Ve.id === ee.id ? {
                ...Ve,
                health_status: Ae.health_status,
                last_health_latency_ms: Ae.latency_ms,
                last_health_error: Ae.error,
                selectable: Ae.ok && Ve.status === "active" && !Ve.at_bound_account_limit && !xT(Ve)
            } : Ve))
        } catch (Ae) {
            gt(Ae instanceof Error ? Ae.message : "代理测试失败")
        } finally {
            z(Ae => {
                const Xe = new Set(Ae);
                return Xe.delete(ee.id), Xe
            })
        }
    }
    async function jl() {
        if (Zr.length !== 0) {
            setPreviewError(null); $(!0), X("");
            try {
                const ee = await oauthAccountsResources.createImportBySessionKeyProxyPreview({
                            session_key_count: Zr.length,
                            inference_backend: je
                        }),
                    Ae = gT(ee, je);
                R(Ae), P(Ae.assignments), Ae.proxy_pool_size === 0 && X("没有可用自动代理")
            } catch (ee) {
                setPreviewError(ee instanceof Error ? ee.message : "生成预绑定失败")
            } finally {
                $(!1)
            }
        }
    }
    async function Fn() {
        X("");
        try {
            await L.start({
                scope: "active"
            })
        } catch (ee) {
            gt(ee instanceof Error ? ee.message : "测试全部 IP 失败")
        }
    }
    async function Ri() {
        try {
            await L.stop()
        } catch (ee) {
            gt(ee instanceof Error ? ee.message : "停止测试失败")
        }
    }

    function jo(ee: number) {
        if (!G) return;
        const Ae = Y.trim().toLowerCase(),
            Xe = K.find(qt => qt.index === ee),
            Ve = new Map<string, number>;
        for (const qt of K) qt.index !== ee && Ve.set(qt.proxy.id, (Ve.get(qt.proxy.id) ?? 0) + 1);
        const nn = G.candidates.filter(qt => fx(qt, je)).filter(qt => !Ae || uee(qt).includes(Ae)).filter(qt => qt.id !== (Xe == null ? void 0 : Xe.proxy.id)).filter(qt => {
                const $n = qt.bound_account_count + (Ve.get(qt.id) ?? 0);
                return qt.bound_account_limit <= 0 || $n < qt.bound_account_limit
            }),
            [en] = [...nn].sort((qt, $n) => {
                const mi = qt.bound_account_count + (Ve.get(qt.id) ?? 0),
                    qa = $n.bound_account_count + (Ve.get($n.id) ?? 0);
                return mi !== qa ? mi - qa : qt.weight !== $n.weight ? $n.weight - qt.weight : qt.created_at.localeCompare($n.created_at)
            });
        if (!en) {
            X(Ae ? "没有匹配的可用代理" : "没有可替换的可用代理");
            return
        }
        P(qt => qt.map($n => $n.index === ee ? {
            ...$n,
            proxy: en
        } : $n)), X("")
    }

    function cs() {
        _a(), r()
    }
    const hr = B === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1",
        ur = b !== "manual" || !!j,
        ra = D.filter(ee => ee.selectable).length,
        jc = b !== "auto" || K.length === Zr.length,
        vs = p.useMemo(() => {
            if (ne === "oauth" && re === "new") return Fv(_e, Re);
            if (ne === "oauth" && re === "setup_token") return !!le.trim() && Fv(_e, Re);
            if (ne === "oauth" && xr) {
                const ee = new Date(mt).getTime();
                return Pr.entries.length > 0 && Pr.invalidLines.length === 0 && Pr.entries.length <= 500 && (sr || Number.isFinite(ee) && ee > Date.now() + 300 * 1e3)
            }
            return ne === "oauth" && re === "import" ? !!le.trim() && (!!Ze.trim() || !!Qe.trim()) : ne === "oauth" && (re === "session_key" || re === "session_key_si") ? Zr.length > 0 && jc : ne === "api_key" ? !!le.trim() && !!pe.trim() && !!wt.trim() : !1
        }, [ne, re, Re, _e, le, Ze, Qe, pe, wt, Zr, Pr, mt, jc, xr, sr]);
    let Ei = null;
    if (h === 1) Ei = <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={ea}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} size={"sm"} disabled={!ur} onClick={() => m(2)}>{"下一步 →"}</ConsoleButton>}</Fragment>;
    else if (h === 2) Ei = <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => m(1)}>{"← 上一步"}</ConsoleButton>}{<ConsoleButton variant={"primary"} size={"sm"} disabled={!vs} onClick={() => m(3)}>{"下一步 →"}</ConsoleButton>}</Fragment>;
    else if (h === 3) Ei = <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => m(2)}>{"← 上一步"}</ConsoleButton>}{<ConsoleButton variant={"primary"} size={"sm"} onClick={() => m(4)}>{"下一步 →"}</ConsoleButton>}</Fragment>;
    else if (h === 4) {
        const ee = ne === "oauth" && B === "anthropic" && !Je,
            Ae = !Je || Number.isInteger(at.max_sessions) && at.max_sessions >= 1 && at.max_sessions <= 100,
            Xe = !Ar && (o || !Ed(Yt.clean.systemRewriteRules)) && Ae && (!a || Zt.length > 0) && (!ee || nee(cr, on));
        Ei = <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => m(3)}>{"← 上一步"}</ConsoleButton>}{<ConsoleButton variant={"primary"} size={"sm"} disabled={!Xe} onClick={jn}>{Ar ? "提交中…" : Wt ? "覆盖登录 / 新建" : "创建"}</ConsoleButton>}</Fragment>
    } else Ei = <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => m(4)}>{"← 上一步"}</ConsoleButton>}{Zi ? <ConsoleButton variant={"primary"} size={"sm"} onClick={cs}>{"完成"}</ConsoleButton> : <ConsoleButton variant={"primary"} size={"sm"} onClick={() => {
                gt(""), m(4)
            }}>{"重试"}</ConsoleButton>}</Fragment>;
    if (!disguiseLoaded || !policyLoaded) return <ConsoleModal open={e} onClose={ea} title="新建账号">{disguiseError || policyError ? <LoadError title="账号配置加载失败" message={[disguiseError, policyError].filter(Boolean).join("；")} onRetry={() => setReferencesRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在加载账号配置" rows={0} formFields={6} />}</ConsoleModal>;
    return <Fragment>{<ConsoleModal open={e} onClose={() => {
                Jt || ea()
            }} title={"新建账号"} footer={Ei}>{<div className={"flex items-center justify-center gap-2 pb-3 text-[12.5px] flex-wrap"}>{[1, 2, 3, 4, 5].map((ee, Ae) => {
                    const Xe = ee === h,
                        Ve = ee < h;
                    return <span className={"flex items-center gap-2"} key={ee}>{<span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] ${Xe?"bg-[var(--ink)] text-[var(--bg)]":Ve?"text-[var(--ink-2)]":"text-[var(--ink-3)]"}`}>{<span>{ee}</span>}{<span>{ee === 4 ? c3(u).stepLabel : iee[ee]}</span>}</span>}{Ae < 4 && <span className={"text-[var(--rule)]"}>{"——"}</span>}</span>
                })}</div>}{h === 1 && <div className={"border-t border-[var(--rule)] pt-4 flex flex-col gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"基础"}</h2>}{<FieldLabel label={"认证方式"}>{<div>{<SegmentedControl options={[{
                                value: "oauth_native",
                                label: "OAuth"
                            }, ...i ? [{
                                value: "oauth_docker",
                                label: "OAuth (Docker)"
                            }] : [], ...o ? [] : [{
                                value: "api_key",
                                label: "API Key"
                            }]]} value={x} onChange={ee => {
                                ee !== x && (xs(), g(ee), k(""), ee === "oauth_docker" && _("anthropic"))
                            }} />}</div>}</FieldLabel>}{<FieldLabel label={"上游厂商"} hint={Je ? "OAuth (Docker) 固定使用 Anthropic。" : ne === "oauth" && B === "openai" ? "将以 OpenAI Codex OAuth 授权，并转换到 OpenAI Responses 上游。" : void 0}>{<div>{<SegmentedControl options={[{
                                value: "anthropic",
                                label: "Anthropic"
                            }, ...!Je && tr ? [{
                                value: "openai",
                                label: "OpenAI"
                            }] : []]} value={B} onChange={ee => {
                                ee !== B && (xs(), _(ee))
                            }} />}</div>}</FieldLabel>}{<FieldLabel label={"出站代理（可选）"}>{<div className={"flex flex-col gap-2"}>{<SegmentedControl options={[{
                                value: "direct",
                                label: "不使用"
                            }, {
                                value: "manual",
                                label: "手动"
                            }, {
                                value: "auto",
                                label: "自动"
                            }]} value={b} onChange={ee => {
                                ee !== b && xs(), y(ee), ee !== "manual" && k(""), ee !== "auto" && (R(null), P([]), X(""))
                            }} />}{b === "manual" && <div className={"flex flex-col gap-2"}>{<ConsoleInput value={N} onChange={ee => S(ee.target.value)} placeholder={"搜索名称 / host / username"} />}{<div className={"border border-[var(--rule)] rounded bg-[var(--surface)] max-h-56 overflow-auto"}>{proxyError && <LoadError compact message={proxyError} onRetry={() => setProxyRevision(value => value + 1)} retrying={E} />}{proxyBackend !== je && !proxyError ? <DataPanelSkeleton label="正在加载可绑定代理" columns={3} rows={4} /> : proxyBackend !== je ? null : D.length === 0 ? <div className={"px-2.5 py-2 text-[12.5px] text-[var(--ink-3)]"}>{"暂无匹配代理"}</div> : D.map(ee => {
                                    const Ae = j === ee.id,
                                        Xe = A.has(ee.id),
                                        Ve = xT(ee),
                                        nn = ee.display_url || `${ee.scheme}://${ee.host}:${ee.port}`;
                                    return <div role={"button"} tabIndex={0} onClick={() => {
                                            ee.id !== j && xs(), k(ee.id)
                                        }} onKeyDown={en => {
                                            (en.key === "Enter" || en.key === " ") && (ee.id !== j && xs(), k(ee.id))
                                        }} className={`flex items-start justify-between gap-3 px-2.5 py-2 border-b border-[var(--rule)] last:border-b-0 cursor-pointer ${Ae?"bg-[var(--rule-2)]":"hover:bg-[var(--mute-bg)]"}`} key={ee.id}>{<div className={"min-w-0 flex flex-col gap-1"}>{<div className={"flex items-center gap-2 flex-wrap"}>{<span className={"text-[13px] text-[var(--ink)] truncate max-w-[220px]"}>{ee.name}</span>}{<span className={`border px-1.5 py-0.5 rounded-[7px] text-[12px] ${oee(ee.health_status)}`}>{Ve ? "冷却中" : lee(ee.health_status)}</span>}{Ae && <span className={"text-[12px] text-[var(--ok)]"}>{"已选"}</span>}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)] truncate"}>{nn}</div>}{<div className={"flex items-center gap-3 text-[12px] text-[var(--ink-3)]"}>{<span>{"已绑定 "}{dee(ee)}</span>}{<span>{ee.last_health_latency_ms === null ? "延迟 —" : `延迟 ${ee.last_health_latency_ms}ms`}</span>}{ee.last_health_error && <span className={"text-[var(--err)] truncate max-w-[180px]"}>{ee.last_health_error}</span>}</div>}</div>}{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} disabled={Xe} onClick={en => {
                                                en.stopPropagation(), Li(ee)
                                            }}>{Xe ? "测试中" : "测试"}</ConsoleButton>}</div>
                                })}</div>}</div>}{b === "auto" && <div className={"border border-[var(--rule)] rounded px-2.5 py-2 bg-[var(--mute-bg)] text-[12.5px] text-[var(--ink-2)]"}>{"当前可自动选择 "}{ra}{" 个可用代理；批量 SK 会按已绑定账号数最少分散分配。"}</div>}</div>}</FieldLabel>}</div>}{h === 2 && <div className={"border-t border-[var(--rule)] pt-4 flex flex-col gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"凭证"}</h2>}{ne === "oauth" && <Fragment>{<FieldLabel label={"OAuth 方式"}>{<div>{<SegmentedControl options={t6(B, je)} value={re} onChange={ee => {
                                    xs(), ue(ee), gt("")
                                }} />}</div>}</FieldLabel>}{(re === "new" || re === "setup_token") && <Fragment>{<FieldLabel label={re === "setup_token" ? "账号名" : "账号名（可选）"} hint={re === "setup_token" ? "仅推理 Token 无法读取邮箱，因此账号名必填。" : "留空时将自动使用 OAuth 邮箱前缀"}>{<ConsoleInput value={le} onChange={ee => Ue(ee.target.value)} placeholder={re === "setup_token" ? "例如 claude-main" : "留空自动识别"} maxLength={64} />}</FieldLabel>}{re === "setup_token" && <div className={"border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[12.5px] text-[var(--ink-2)]"}>{"自动模式复现 Claude Code setup-token：浏览器授权后由网关用 PKCE 换取仅推理权限、约 1 年有效的 OAT。它没有 RT，到期或撤销后需重新授权。"}</div>}{<FieldLabel label={"授权链接"}>{ye ? <div className={"flex items-start gap-2"}>{<code className={"flex-1 block border border-[var(--rule)] bg-[var(--mute-bg)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded break-all select-all"}>{ye}</code>}{<ConsoleButton variant={"default"} size={"sm"} onClick={fi}>{De ? "已复制" : "复制"}</ConsoleButton>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => window.open(ye, "_blank", "noopener,noreferrer")}>{"打开浏览器"}</ConsoleButton>}</div> : <ConsoleButton variant={"default"} size={"sm"} disabled={Ar} onClick={Vs}>{Ar ? "生成中…" : "生成授权链接"}</ConsoleButton>}</FieldLabel>}{<FieldLabel label={"回调地址或 code#state"} hint={"可直接粘贴浏览器完整回调 URL，系统会自动提取为 code#state"}>{<textarea value={_e} onChange={ee => {
                                    const Ae = gx(ee.target.value);
                                    Te(Ae), Ae && Re && !Fv(Ae, Re) ? gt($0) : Et === $0 && gt("")
                                }} placeholder={"完整回调 URL 或 code#state"} rows={3} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow resize-y"} />}</FieldLabel>}</Fragment>}{xr && <Fragment>{<div className={"border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[12.5px] text-[var(--ink-2)]"}>{sr ? "导入 sk-ant-si 短期会话凭证，到期时间自动读取，无需 RT。启用的账号会在到期前约 5 分钟自动尝试续期，也可在账号详情手动尝试；上游不支持时需导入新凭证。每行填写“账号名 | Token”，只填 Token 时自动编号。保存前会使用所选代理或直连测试一次，失败不创建账号。" : "手动模式直接保存已经生成的 sk-ant-oat01，不经过 PKCE，也不会把它当作 Refresh Token。每行填写“账号名 | Token”；只填 Token 时自动编号。保存前会使用所选代理或直连测试一次，失败不创建账号。"}</div>}{<FieldLabel label={`${lr} Token`} hint={sr ? "支持最多 500 行。请粘贴完整原始凭证；已过期或格式错误的 Token 会被拒绝。" : "支持最多 500 行；例如：account-01 | sk-ant-oat01-…。页面和接口结果只显示掩码。"}>{<textarea value={sr ? Ut : ve} onChange={ee => sr ? ct(ee.target.value) : dt(ee.target.value)} placeholder={sr ? "account-01 | sk-ant-si-…" : `account-01 | sk-ant-oat01-…
account-02 | sk-ant-oat01-…`} rows={8} spellCheck={!1} autoComplete={"off"} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow resize-y"} />}</FieldLabel>}{!sr && <FieldLabel label={"到期时间"} hint={"CLI 不会随 Token 输出到期时间；默认按导入日起 1 年，可按实际生成时间调早。"}>{<ConsoleInput type={"datetime-local"} value={mt} onChange={ee => q(ee.target.value)} />}</FieldLabel>}{<div className={`text-[12.5px] ${Pr.invalidLines.length>0?"text-[var(--err)]":"text-[var(--ink-3)]"}`}>{"已识别 "}{Pr.entries.length}{" 个 "}{lr}{Pr.invalidLines.length > 0 ? `；格式错误行：${Pr.invalidLines.join("、")}` : sr ? "；按账号 UUID 和组织 UUID 判断重复，供应商绑定沿用原有规则。" : "；重复 Token 会由服务端逐条报告，不会重复建号。"}</div>}</Fragment>}{re === "import" && <Fragment>{<FieldLabel label={"账号名"}>{<ConsoleInput value={le} onChange={ee => Ue(ee.target.value)} placeholder={"Main pool / Team A…"} />}</FieldLabel>}{<FieldLabel label={"refresh_token"} hint={"未填写 AT 时兑换并验证 RT；填写 AT 时直接使用 AT，RT 可留空。"}>{<ConsoleInput value={Ze} onChange={ee => $e(ee.target.value)} placeholder={"rt_…"} />}</FieldLabel>}{<FieldLabel label={"access_token（可选）"} hint={"使用 AT 时先通过所选代理或直连发起一次模型测试；失败不创建账号。RT 留空则无法自动续期。"}>{<ConsoleInput value={Qe} onChange={ee => Ct(ee.target.value)} placeholder={"填写 AT 直接导入；留空则使用 RT"} />}</FieldLabel>}</Fragment>}{(re === "session_key" || re === "session_key_si") && <Fragment>{re === "session_key_si" && <p className={"text-[12.5px] text-[var(--ink-2)]"}>{"SK 授权后自动换取 SI，并保存续期授权。账号需具备远控权限；转换失败时不会更新原账号。"}</p>}{<FieldLabel label={"SK / Session Key"} hint={"支持多行、空格或逗号分隔；会自动去重。"}>{<textarea value={it} onChange={ee => Cn(ee.target.value)} placeholder={"sk-ant-sid..."} rows={7} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_rgba(26,26,26,0.06)] transition-shadow resize-y"} />}</FieldLabel>}{<FieldLabel label={"账号名前缀（可选）"}>{<ConsoleInput value={xt} onChange={ee => Hr(ee.target.value)} placeholder={"claude-"} />}</FieldLabel>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"已识别 "}{Zr.length}{" 个 SK；导入会校验授权额度、自动换取 OAuth token，并绑定第 4 步选择的 CC 伪装模板。"}</div>}{b === "auto" && <div className={"border border-[var(--rule)] bg-[var(--surface)] flex flex-col gap-3 p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between gap-3 flex-wrap"}>{<div className={"flex flex-col gap-0.5"}>{<span className={"text-[12.5px] text-[var(--ink-2)]"}>{"预计绑定"}</span>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{I ? "生成中..." : `已匹配 ${K.length}/${Zr.length} 个 SK，可用代理池 ${(G==null?void 0:G.proxy_pool_size)??0} 个`}</span>}</div>}{<div className={"flex items-center gap-2"}>{<ConsoleButton type={"button"} variant={"default"} size={"sm"} disabled={I || Zr.length === 0} onClick={jl}>{"刷新预绑定"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} disabled={H} onClick={Fn}>{H ? "测试中" : "测试全部 IP"}</ConsoleButton>}</div>}</div>}{L.run && L.active && <Components.Yk compact={!0} run={L.run} stopping={L.stopping} onStop={() => {
                                    Ri()
                                }} />}{W && <div className={"text-[12.5px] text-[var(--ink-2)]"}>{W}</div>}{<ConsoleInput value={Y} onChange={ee => V(ee.target.value)} placeholder={"搜索可替换 IP / 名称 / 已绑定账号"} />}{<div className={"max-h-72 overflow-auto border border-[var(--rule)] rounded"}>{previewError && <LoadError compact message={previewError} onRetry={() => void jl()} retrying={I} />}{!G && I ? <DataPanelSkeleton label="正在生成预绑定代理预览" columns={4} rows={4} /> : K.length === 0 ? <div className={"px-2.5 py-3 text-[12.5px] text-[var(--ink-3)]"}>{previewError ? "未能读取预绑定代理" : "暂无可用预绑定代理"}</div> : <table className={"w-full text-left text-[12.5px]"}>{<tbody>{K.map(ee => {
                                            const Ae = K.filter(Ve => Ve.proxy.id === ee.proxy.id).length,
                                                Xe = ee.proxy.bound_accounts ?? [];
                                            return <tr className={"border-b border-[var(--rule)] last:border-b-0 align-top"} key={`${ee.index}-${ee.proxy.id}`}>{<td className={"px-2 py-2 text-[var(--ink-3)] whitespace-nowrap"}>{"#"}{ee.index + 1}</td>}{<td className={"px-2 py-2 min-w-[120px] text-[var(--ink-2)]"}>{cee(Zr[ee.index] ?? "")}</td>}{<td className={"px-2 py-2"}>{<div className={"flex flex-col gap-1"}>{<span className={"text-[var(--ink)] break-all"}>{ee.proxy.display_url}</span>}{<span className={"text-[var(--ink-3)]"}>{hee(ee.proxy, Ae)}{ee.proxy.last_health_latency_ms === null ? "" : `，${ee.proxy.last_health_latency_ms}ms`}</span>}{Xe.length > 0 && <span className={"text-[var(--ink-3)] break-all"}>{Xe.slice(0, 3).map(Ve => `${Ve.name}(${Ve.status})`).join(" / ")}{Xe.length > 3 ? ` / +${Xe.length-3}` : ""}</span>}</div>}</td>}{<td className={"px-2 py-2 text-right whitespace-nowrap"}>{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} onClick={() => jo(ee.index)}>{"换一个"}</ConsoleButton>}</td>}</tr>
                                        })}</tbody>}</table>}</div>}</div>}</Fragment>}</Fragment>}{ne === "api_key" && <Fragment>{<FieldLabel label={"账号名"}>{<ConsoleInput value={le} onChange={ee => Ue(ee.target.value)} placeholder={"account-openai-1"} />}</FieldLabel>}{<FieldLabel label={"API Base URL"}>{<ConsoleInput value={pe} onChange={ee => ke(ee.target.value)} placeholder={hr} />}</FieldLabel>}{<FieldLabel label={"API Key"}>{<ConsoleInput type={"password"} value={wt} onChange={ee => kt(ee.target.value)} placeholder={"sk-…"} />}</FieldLabel>}{<FieldLabel label={""} hint={"仅 OAuth 账号会补发 event_logging / session_init 并走 CC 指纹伪装；API-key 直连账号关闭此项也不影响当前透传路径。"}>{<ConsoleCheckbox label={"模拟客户端指纹"} checked={ht} onChange={ee => zt(ee.target.checked)} />}</FieldLabel>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"校验/清洗/覆盖等高级选项在第 4 步策略页配置(已根据账号类型预填默认值)。"}</div>}</Fragment>}{(!xr || sr) && <div className={`rounded border p-3 ${Wt?"border-[var(--err)] bg-[var(--err-weak)]":"border-[var(--rule)] bg-[var(--mute-bg)]"}`}>{<ConsoleCheckbox label={"若识别到相同账号，覆盖已有账号登录"} checked={Wt} onChange={ee => {
                            Ls(), ee.target.checked || jt(!1), Ne(ee.target.checked)
                        }} />}{<div className={"mt-2 flex flex-col gap-1 text-[12px] leading-4 text-[var(--ink-3)]"}>{<p>{"识别规则："}{Ps.identity}{"。"}</p>}{<p>{"命中自己的号时会"}{Ps.action}{"；命中其他供应商已归档的号时会强制替换为新建账号。"}</p>}{<p className={Wt ? "text-[var(--err)]" : ""}>{"覆盖自己的号会保留账号 ID、归属和 7d / 30d 用量。强制替换他人已归档的号不会继承对方用量。"}{rt ? "出口代理会替换为当前选择。" : "覆盖自己的号时出口代理默认保持不变。"}{"在用的他人账号仍不能覆盖。"}</p>}</div>}</div>}{Wt && (!xr || sr) && <div className={"border border-[var(--rule)] bg-[var(--mute-bg)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleCheckbox label={"覆盖时替换出口代理 IP"} checked={rt} onChange={ee => {
                            Ls(), jt(ee.target.checked)
                        }} />}{<p className={"mt-2 text-[12px] leading-4 text-[var(--ink-3)]"}>{"勾选后使用本次上号所选的代理（选择“直连”会清除旧代理）；不勾选则保留重复账号当前绑定的代理。供应商仅能使用自身或管理员授予的代理。"}</p>}</div>}{Et && <div className={"border border-[var(--err)] text-[var(--err)] px-2 py-1.5 text-[12.5px] rounded"}>{Et}</div>}</div>}{h === 3 && <div className={"border-t border-[var(--rule)] pt-4 flex flex-col gap-4"}>{<div className={"flex items-baseline justify-between gap-3"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"策略模板"}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{o ? "默认模板会自动带入 · 可改选" : "默认模板会自动套用 · 下一步仍可调整"}</span>}</div>}{<button type={"button"} onClick={() => {
                        Xn(""), Yr({
                            ...Qr
                        }), En([]), Bt(ne === "api_key" ? VB : La)
                    }} className={`rounded-[5px] border px-3 py-3 text-left transition-colors ${Nt===""?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)] bg-[var(--surface)] hover:bg-[var(--mute-bg)]"}`}>{<div className={"text-[13px] font-medium text-[var(--ink)]"}>{"不使用模板"}</div>}{<div className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{"使用系统默认策略进入下一步。"}</div>}</button>}{Tt.length === 0 ? <div className={"rounded-[5px] border border-dashed border-[var(--rule)] px-3 py-5 text-center text-[12.5px] text-[var(--ink-3)]"}>{"暂无已保存策略模板；可在“运营 → 策略模板”新增。"}</div> : <div className={"grid gap-2 sm:grid-cols-2"}>{Tt.map(ee => {
                        const Ae = ee.id === Nt,
                            Xe = CV(u, ee);
                        return <button type={"button"} onClick={() => Dn(ee)} className={`rounded-[5px] border px-3 py-3 text-left transition-colors ${Ae?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)] bg-[var(--surface)] hover:bg-[var(--mute-bg)]"}`} key={ee.id}>{<div className={"flex items-center justify-between gap-2"}>{<span className={"flex min-w-0 items-center gap-1.5"}>{<span className={"truncate text-[13px] font-medium text-[var(--ink)]"}>{ee.name}</span>}{ee.is_default && <ConsoleBadge tone={"accent"}>{"默认"}</ConsoleBadge>}</span>}{Xe && <span className={"text-[12px] text-[var(--ink-3)]"}>{Xe.account_type}</span>}</div>}{ee.description && <p className={"mt-1 line-clamp-2 text-[12px] text-[var(--ink-2)]"}>{ee.description}</p>}{Xe && <p className={"mt-2 text-[12px] text-[var(--ink-3)]"}>{"RPM "}{Xe.max_rpm || "不限"}{" · TPM "}{Xe.max_tpm || "不限"}{" · 并发 "}{Xe.max_concurrent || "不限"}</p>}{<p className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{ee.group_ids.length > 0 ? `${ee.group_ids.length} 个分组` : "共享池"}{u && " · 包含请求兼容参数"}</p>}</button>
                    })}</div>}</div>}{h === 4 && <div className={"border-t border-[var(--rule)] pt-4 flex flex-col gap-4"}>{<div className={"flex items-baseline justify-between"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{c3(u).heading}</h2>}{d && <span className={"text-[12.5px] text-[var(--ink-3)]"}>{o ? "仅可调整 RPM、TPM、并发与最大会话" : "默认值已填充，如需调整可直接修改"}</span>}</div>}{d ? <Components.hx value={at} onChange={Yr} compact={!0} backend={je} provider={B} vendorLimited={o} /> : <p className={"text-[13px] text-[var(--ink-3)]"}>{"账号策略按所选模板（或系统默认）自动带入"}{u && "；当前权限只能查看，不能修改限额"}</p>}{!o && <div className={"border-t border-[var(--rule)] pt-4"}>{<div className={"text-[12.5px] text-[var(--ink-2)] pb-3"}>{"账号选项 (校验 / 清洗 / 覆盖 / 事件)"}</div>}{<Components.Pf authKind={ne} provider={B} value={Yt} onChange={Bt} />}</div>}{ne === "oauth" && B === "anthropic" && <FieldLabel label={Je ? "CC 伪装模板" : "CC 伪装模板 *"} hint={on.length === 0 ? "尚无可用模板。请先到「CC 伪装」页面从 HAR 导入一个 CC 2.1.132 模板。" : Je ? "Docker 推理请求现在也经过 CC 伪装重写。未绑定模板时账号可创建，但请求会失败，请尽快补绑。" : "可使用部署默认模板，也可固定选择某个具体模板；创建时会保存解析后的模板。"}>{<ConsoleSelect value={cr} onChange={ee => gr(ee.target.value)}>{<option value={""} disabled={!on.some(ee => ee.is_default)}>{see(on)}</option>}{on.map(ee => <option value={ee.id} key={ee.id}>{gy(ee)}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={a ? "所属分组 *" : "所属分组（可选）"} hint={a ? "供应商账号至少需要绑定一个分组" : "不勾选即进入共享池；可勾选多个以同时归入多组"}>{<div className={"border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]"}>{s.length === 0 ? <div className={"text-[12.5px] text-[var(--ink-3)] px-1 py-1"}>{a ? "暂无可选分组，请联系管理员开放供应商可选分组。" : "暂无可选分组，账号将进入共享池。"}</div> : s.map(ee => <label className={"flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded"} key={ee.id}>{<ConsoleCheckbox checked={Zt.includes(ee.id)} onChange={() => En(Ae => Ae.includes(ee.id) ? Ae.filter(Xe => Xe !== ee.id) : [...Ae, ee.id])} />}{<span className={"text-[13px] text-[var(--ink)]"}>{ee.name}</span>}</label>)}</div>}</FieldLabel>}{Et && <div className={"border border-[var(--err)] text-[var(--err)] px-2 py-1.5 text-[12.5px] rounded"}>{Et}</div>}</div>}{h === 5 && <div className={"border-t border-[var(--rule)] pt-4 flex flex-col gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"结果"}</h2>}{Qt ? <div className={"flex flex-col gap-3"}>{<div className={"flex items-start gap-3"}>{<span aria-hidden={!0} className={"inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0"} style={{
                                background: Qt.ok > 0 ? "var(--ok)" : "var(--err)"
                            }}>{Qt.ok > 0 ? "✓" : "!"}</span>}{<div className={"flex flex-col gap-1"}>{<span className={"font-semibold text-[16px] text-[var(--ink)]"}>{lr}{" 导入结果"}</span>}{<div className={"text-[12.5px] text-[var(--ink-2)] flex flex-wrap gap-x-3 gap-y-1"}>{<span>{"总数："}{Qt.total}</span>}{<span>{"成功："}{Qt.ok}</span>}{<span>{"重复："}{Qt.duplicate}</span>}{<span>{"失败："}{Qt.failed}</span>}{Qt.expires_at && <span>{"到期："}{new Date(Qt.expires_at).toLocaleString()}</span>}</div>}</div>}</div>}{Et && <div className={"rounded border border-[var(--err)] bg-[var(--err-weak)] px-2.5 py-2 font-mono text-[12px] text-[var(--err)] break-all"}>{Et}</div>}{<div className={"max-h-72 overflow-auto border border-[var(--rule)] rounded"}>{<table className={"w-full text-left text-[12.5px]"}>{<thead className={"sticky top-0 bg-[var(--mute-bg)] text-[var(--ink-3)]"}>{<tr>{<th className={"px-2 py-1.5"}>{"Token"}</th>}{<th className={"px-2 py-1.5"}>{"状态"}</th>}{<th className={"px-2 py-1.5"}>{"账号 / 原因"}</th>}</tr>}</thead>}{<tbody>{Qt.results.map(ee => {
                                    var Ae;
                                    return <tr className={"border-b border-[var(--rule)] last:border-b-0 align-top"} key={`${ee.index}-${ee.token_hint}`}>{<td className={"px-2 py-2 text-[var(--ink-2)]"}>{<span className={"mr-1 text-[var(--ink-3)]"}>{"#"}{ee.index + 1}</span>}{ee.token_hint}</td>}{<td className={"px-2 py-2"}>{<ConsoleBadge tone={ee.ok ? "ok" : ee.duplicate ? "warn" : "err"}>{ee.ok ? "已导入" : ee.duplicate ? "重复" : ee.status === "quota_blocked" ? "配额不足" : "失败"}</ConsoleBadge>}</td>}{<td className={`max-w-[300px] break-all px-2 py-2 ${ee.ok?"text-[var(--ink-2)]":"text-[var(--err)]"}`}>{ee.ok ? ((Ae = ee.account) == null ? void 0 : Ae.name) ?? "导入成功" : ee.error ?? "导入失败"}{sr && ee.account && <div className={"text-[var(--ink-3)]"}>{"到期："}{new Date(ee.account.expires_at!).toLocaleString()}</div>}</td>}</tr>
                                })}</tbody>}</table>}</div>}</div> : Xt ? <div className={"flex flex-col gap-3"}>{<div className={"flex items-start gap-3"}>{<span aria-hidden={!0} className={"inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0"} style={{
                                background: Nr != null && Nr.succeeded ? "var(--ok)" : "var(--err)"
                            }}>{Nr != null && Nr.succeeded ? "✓" : "!"}</span>}{<div className={"flex flex-col gap-1"}>{<span className={"font-semibold text-[16px] text-[var(--ink)]"}>{(Nr == null ? void 0 : Nr.title) ?? "SK 导入结果"}</span>}{<div className={"text-[12.5px] text-[var(--ink-2)] flex flex-wrap gap-x-3 gap-y-1"}>{<span>{"总数："}{Xt.total}</span>}{<span>{"成功："}{Xt.ok}</span>}{!!Xt.overwritten && <span>{"覆盖："}{Xt.overwritten}</span>}{<span>{"重复："}{Xt.duplicate}</span>}{<span>{"失败："}{Xt.failed}</span>}</div>}{!(Nr != null && Nr.succeeded) && !Et && <span className={"font-mono text-[12px] text-[var(--err)] break-all"}>{(Nr == null ? void 0 : Nr.firstError) ?? "没有成功导入的 SK"}</span>}</div>}</div>}{Et && <div className={"rounded border border-[var(--err)] bg-[var(--err-weak)] px-2.5 py-2 font-mono text-[12px] text-[var(--err)] break-all"}>{Et}</div>}{xn.length > 0 && <div className={"flex flex-col gap-2"}>{<div className={"flex flex-wrap items-center gap-2 border-y border-[var(--rule)] py-2"}>{<ConsoleSelect aria-label={"结果状态"} value={Tr} onChange={ee => Qn(ee.target.value)} className={"w-full sm:w-[170px]"}>{<option value={"all"}>{"全部结果状态"}</option>}{aee.map(ee => <option value={ee} key={ee}>{df(ee)}</option>)}</ConsoleSelect>}{<span className={"mr-auto text-[12px] text-[var(--ink-3)]"}>{"显示 "}{Ms.length}{" 条 · 已选 "}{Ur.size}{" 条"}</span>}{<ConsoleButton type={"button"} variant={"default"} size={"sm"} disabled={Ar || Ur.size === 0} onClick={() => Ht([...Ur])}>{"重试所选"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"primary"} size={"sm"} disabled={Ar || ps.length === 0} onClick={() => Ht(ps.map(ee => ee.index))}>{"一键重试"}</ConsoleButton>}</div>}{<div className={"max-h-64 overflow-auto border border-[var(--rule)] rounded"}>{<table className={"w-full text-left text-[12.5px]"}>{<thead className={"sticky top-0 bg-[var(--mute-bg)] text-[var(--ink-3)]"}>{<tr>{<th className={"w-9 px-2 py-1.5"}>{<ConsoleCheckbox aria-label={"选择当前结果中的全部可重试项"} checked={Si} onChange={ee => ya(ee.target.checked)} />}</th>}{<th className={"px-2 py-1.5"}>{"Session Key"}</th>}{<th className={"px-2 py-1.5"}>{"状态"}</th>}{<th className={"px-2 py-1.5"}>{"结果 / 原因"}</th>}{<th className={"px-2 py-1.5 text-right"}>{"操作"}</th>}</tr>}</thead>}{<tbody>{Ms.map(ee => {
                                        var Xe;
                                        const Ae = Iv(ee.status);
                                        return <tr className={"border-b border-[var(--rule)] last:border-b-0 align-top"} key={`${ee.index}-${ee.session_key_hint}`}>{<td className={"px-2 py-2"}>{Ae && <ConsoleCheckbox aria-label={`选择 ${ee.session_key_hint}`} checked={Ur.has(ee.index)} onChange={Ve => In(ee.index, Ve.target.checked)} />}</td>}{<td className={"px-2 py-2 text-[var(--ink-2)]"}>{<span className={"mr-1 text-[var(--ink-3)]"}>{"#"}{ee.index + 1}</span>}{ee.session_key_hint}</td>}{<td className={"px-2 py-2"}>{<ConsoleBadge tone={Zj(ee.status)}>{df(ee.status)}</ConsoleBadge>}</td>}{<td className={`max-w-[240px] break-all px-2 py-2 ${Ae?"text-[var(--err)]":"text-[var(--ink-2)]"}`}>{ee.ok ? `${((Xe=ee.account)==null?void 0:Xe.name)||"导入成功"}${ee.overwritten?"（已覆盖登录）":""}` : ee.error || df(ee.status)}</td>}{<td className={"px-2 py-2 text-right whitespace-nowrap"}>{ee.status === "duplicate" && ee.overwrite_allowed !== !1 ? <ConsoleButton type={"button"} variant={"primary"} size={"sm"} onClick={() => Ht([ee.index], !1, !0)}>{"替换登录"}</ConsoleButton> : Ae && <div className={"flex justify-end gap-1"}>{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} onClick={() => Ht([ee.index])}>{"立即重试"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} onClick={() => Ht([ee.index], !0)}>{"换 IP 重试"}</ConsoleButton>}</div>}</td>}</tr>
                                    })}</tbody>}</table>}</div>}</div>}</div> : kr ? <div className={"flex items-start gap-3"}>{<span aria-hidden={!0} className={"inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0"} style={{
                            background: "var(--ok)"
                        }}>{"✓"}</span>}{<div className={"flex flex-col gap-1"}>{<span className={"font-semibold text-[16px] text-[var(--ink)]"}>{kr.overwritten ? "账号登录已覆盖" : "账号创建成功"}</span>}{<div className={"text-[12.5px] text-[var(--ink-2)] flex flex-col gap-0.5"}>{kr.restored_from_archive && <span>{"状态：已从归档恢复"}</span>}{kr.name && <span>{"名称："}{kr.name}</span>}{kr.email && <span>{"邮箱："}{kr.email}</span>}{<span>{"ID："}{kr.account_id}</span>}{kr.account_uuid && <span>{"UUID："}{kr.account_uuid}</span>}</div>}</div>}</div> : <div className={"flex items-start gap-3"}>{<span aria-hidden={!0} className={"inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0"} style={{
                            background: "var(--err)"
                        }}>{"!"}</span>}{<div className={"flex flex-col gap-1"}>{<span className={"font-semibold text-[16px] text-[var(--ink)]"}>{"创建失败"}</span>}{<span className={"text-[12.5px] text-[var(--ink-2)]"}>{Et || "未知错误"}</span>}</div>}</div>}</div>}</ConsoleModal>}{<ConsoleModal open={!!Jt} onClose={() => {
                Ar || (er(null), pt(!1))
            }} title={Be ? (Jt == null ? void 0 : Jt.length) === 1 ? "替换重复账号登录" : `批量替换重复账号登录 · ${(Jt==null?void 0:Jt.length)??0}` : (Jt == null ? void 0 : Jt.length) === 1 ? "重试账号导入" : `批量重试账号导入 · ${(Jt==null?void 0:Jt.length)??0}`} footer={<Fragment>{<ConsoleButton type={"button"} variant={"ghost"} size={"sm"} disabled={Ar} onClick={() => {
                        er(null), pt(!1)
                    }}>{"取消"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"primary"} size={"sm"} disabled={Ar} onClick={() => void Rs()}>{Ar ? "处理中…" : Be ? "确认替换登录" : "确认重试"}</ConsoleButton>}</Fragment>}>{<div className={"flex flex-col gap-4"}>{<p className={"text-[13px] leading-5 text-[var(--ink-2)]"}>{Be ? `将直接替换 ${(Jt==null?void 0:Jt.length)??0} 条重复账号的登录凭据，无需进入原账号详情页。` : `仅重新提交选中的 ${(Jt==null?void 0:Jt.length)??0} 条失败记录，成功和重复记录不会再次导入。`}</p>}{Be && <div className={"rounded border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[12.5px] leading-5 text-[var(--ink-2)]"}>{Rt ? "本次会自动选择另一条代理 IP 并覆盖绑定；代理权限和容量仍由服务端校验。" : "本次保留原账号的出口代理 IP。"}</div>}{<div className={"border border-[var(--rule)] bg-[var(--mute-bg)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleCheckbox label={Be ? "覆盖时替换出口代理 IP" : "是否换绑代理 IP"} checked={Rt} onChange={ee => pn(ee.target.checked)} />}{<p className={"mt-2 text-[12px] leading-4 text-[var(--ink-3)]"}>{Be ? "勾选后自动选择另一条可用代理 IP 并替换旧绑定；未勾选则保留原账号代理。" : "勾选后改用自动代理，并逐条排除上次使用的代理 IP；未勾选则继续使用原绑定。"}</p>}</div>}</div>}</ConsoleModal>}</Fragment>
}
return CreateAccountDialog;
}
