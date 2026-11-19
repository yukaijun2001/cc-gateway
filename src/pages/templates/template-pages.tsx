import * as p from 'react';
import {Fragment} from 'react';
import {ConsoleButton,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleBadge,ConsoleInput,FieldLabel,ConsoleTable} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import {ApiError as Ia} from '../../api/client.ts';
import {disguiseTemplatesResources,tlsProfilesResources,policyTemplatesResources} from '../../api/extended-resources.ts';
import {groupResources} from '../../api/resources.ts';
import type {GroupRecord} from '../../api/groups.ts';
import type {JsonObject,JsonValue} from '../../api/resource-transport.ts';
import type {AccountPolicy} from '../accounts/account-types.ts';
import type {TemplateToast,DisguiseTemplate,TlsProfile,TlsArrayKey,PolicyTemplate,PolicyDraft,TemplateDependencies} from './template-types.ts';
import {parseTlsProfileYaml,tlsProfileYamlFor,mergeTlsProfileYaml} from './tls-profile-yaml.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createTemplatePages({At,zd,La,Qr,Rk,Components}:TemplateDependencies){
function Ote() {
    const [loadError, setLoadError] = p.useState<string | null>(null);
    const [tlsLoading, setTlsLoading] = p.useState(true);
    const [tlsError, setTlsError] = p.useState<string | null>(null);
    const [tlsRevision, setTlsRevision] = p.useState(0);
    const [detailLoading, setDetailLoading] = p.useState(false);
    const [templatesLoaded, setTemplatesLoaded] = p.useState(false);
    const [detailError, setDetailError] = p.useState<string | null>(null);
    const [detailTarget, setDetailTarget] = p.useState<DisguiseTemplate | null>(null);
    const detailSequence = p.useRef(0);
    const [e, t] = p.useState<DisguiseTemplate[]>([]), [r, s] = p.useState(!0), [i, a] = p.useState<TemplateToast|null>(null), [o, u] = p.useState(""), [d, h] = p.useState("all"), [m, x] = p.useState(!1), [g, B] = p.useState<DisguiseTemplate|null>(null), [_, b] = p.useState("create"), [y, j] = p.useState(""), [k, D] = p.useState(""), [O, N] = p.useState("manual"), [S, E] = p.useState(""), [M, A] = p.useState(""), [z, G] = p.useState(""), [R, K] = p.useState(""), [P, I] = p.useState(!1), [$, Y] = p.useState(!1), [V, W] = p.useState<TlsProfile[]>([]), [X, L] = p.useState(""), [H, re] = p.useState<DisguiseTemplate|null>(null), [ue, ye] = p.useState(!1), [Me, Re] = p.useState<string|null>(null), We = p.useCallback(async () => {
        try {
            setLoadError(null);
            const ve = await disguiseTemplatesResources.list<{items?:DisguiseTemplate[]}>();
            t(Array.isArray(ve == null ? void 0 : ve.items) ? ve.items! : []); setTemplatesLoaded(true)
        } catch (ve) {
            a({
                message: ve instanceof Error ? ve.message : "加载失败",
                tone: "err"
            }), setLoadError(ve instanceof Error ? ve.message : "加载模板失败")
        }
    }, []);
    p.useEffect(() => {
        We().finally(() => s(!1))
    }, [We]), p.useEffect(() => {
        let disposed = false; setTlsLoading(true); setTlsError(null);
        tlsProfilesResources.list<{profiles?:TlsProfile[]}>().then(ve => { if (!disposed) W(ve.profiles ?? []); }).catch(cause => { if (!disposed) setTlsError(cause instanceof Error ? cause.message : "TLS 配置加载失败"); }).finally(() => { if (!disposed) setTlsLoading(false); });
        return () => { disposed = true; };
    }, [tlsRevision]);
    useConsoleHydration(['/admin/cc-disguise-templates', '/admin/tls-profiles'], ([templates, profiles]) => {
        t((templates as {items?: DisguiseTemplate[]}).items ?? []); W((profiles as {profiles?: TlsProfile[]}).profiles ?? []); setTemplatesLoaded(true); setTlsLoading(false); s(false);
    });
    useConsoleRefresh(We);
    const _e = p.useMemo(() => $V(e, d, o), [e, o, d]),
        Te = p.useMemo(() => IV(e), [e]),
        De = () => {
            detailSequence.current += 1; setDetailError(null); setDetailLoading(false);
            b("create"), B(null), j(""), D(""), N("manual"), E("claude-cli/2.1.132 (external, cli)"), A(`[
  {
    "name": "Bash",
    "description": "Execute bash commands",
    "input_schema": {"type": "object", "properties": {}}
  }
]`), G("[]"), K(""), L(""), x(!0)
        },
        Z = async () => {
            Y(!0), K("");
            try {
                const ve = await disguiseTemplatesResources.listSystemDefault<DisguiseTemplate>();
                j(ve.name), D(ve.description ?? ""), N(ve.source), E(ve.source_ua ?? ""), A(JSON.stringify(ve.tools ?? [], null, 2)), G(JSON.stringify(ve.system_blocks ?? [], null, 2))
            } catch (ve) {
                K(ve instanceof Error ? ve.message : "系统模板加载失败")
            } finally {
                Y(!1)
            }
        }, le = async (ve:DisguiseTemplate) => {
            const sequence = ++detailSequence.current;
            setDetailTarget(ve); setDetailLoading(true); setDetailError(null); b("edit"); B(ve); x(true);
            try {
                const dt = await disguiseTemplatesResources.getById<DisguiseTemplate>(ve.id);
                if (sequence !== detailSequence.current) return;
                b("edit"), B(dt), j(dt.name), D(dt.description ?? ""), N(dt.source), E(dt.source_ua ?? ""), A(JSON.stringify(dt.tools ?? [], null, 2)), G(JSON.stringify(dt.system_blocks ?? [], null, 2)), K(""), L(dt.tls_profile_id ?? ""), x(!0)
            } catch (dt) {
                if (sequence !== detailSequence.current) return;
                a({
                    message: dt instanceof Error ? dt.message : "加载详情失败",
                    tone: "err"
                }); setDetailError(dt instanceof Error ? dt.message : "加载详情失败")
            } finally { if (sequence === detailSequence.current) setDetailLoading(false); }
        }, Ue = async () => {
            const ve = y.trim();
            if (!ve) {
                K("请填写名称");
                return
            }
            let dt, Ut;
            try {
                dt = JSON.parse(M)
            } catch {
                K("tools 不是合法 JSON");
                return
            }
            try {
                Ut = z.trim() ? JSON.parse(z) : []
            } catch {
                K("system_blocks 不是合法 JSON");
                return
            }
            const ct:JsonObject = {
                name: ve,
                description: k.trim() || null,
                source_ua: S.trim() || null,
                tools: dt,
                system_blocks: Ut,
                tls_profile_id: X || null
            };
            _ === "create" && (ct.source = O), I(!0), K("");
            try {
                _ === "edit" && g ? (await disguiseTemplatesResources.updateById(g.id, ct), a({
                    message: `已更新 ${ve}`,
                    tone: "ok"
                })) : (await disguiseTemplatesResources.create(ct), a({
                    message: `已创建 ${ve}`,
                    tone: "ok"
                })), x(!1), await We()
            } catch (mt) {
                K(mt instanceof Error ? mt.message : "保存失败")
            } finally {
                I(!1)
            }
        }, Ze = async (ve:DisguiseTemplate) => {
            try {
                await disguiseTemplatesResources.createByIdClone(ve.id, {}), a({
                    message: `已克隆 ${ve.name}`,
                    tone: "ok"
                }), await We()
            } catch (dt) {
                a({
                    message: dt instanceof Error ? dt.message : "克隆失败",
                    tone: "err"
                })
            }
        }, $e = async (ve:DisguiseTemplate) => {
            if (!(ve.is_default || Me)) {
                Re(ve.id);
                try {
                    await disguiseTemplatesResources.createByIdSetDefault(ve.id), a({
                        message: `已将 ${ve.name} 设为默认模板`,
                        tone: "ok"
                    }), await We()
                } catch (dt) {
                    a({
                        message: dt instanceof Error ? dt.message : "设置默认模板失败",
                        tone: "err"
                    })
                } finally {
                    Re(null)
                }
            }
        }, Qe = async () => {
            if (H) {
                ye(!0);
                try {
                    const ve = await disguiseTemplatesResources.removeById<{unbound_accounts:number}>(H.id),
                        dt = ve.unbound_accounts > 0 ? `，解绑 ${ve.unbound_accounts} 个账号` : "";
                    a({
                        message: `已删除 ${H.name}${dt}`,
                        tone: "ok"
                    }), re(null), await We()
                } catch (ve) {
                    a({
                        message: ve instanceof Error ? ve.message : "删除失败",
                        tone: "err"
                    })
                } finally {
                    ye(!1)
                }
            }
        }, Ct = [{
            key: "name",
            header: "名称",
            render: (ve:DisguiseTemplate) => {
                const dt = Rk(ve.source);
                return <div className={"flex flex-col gap-0.5"}>{<span className={"inline-flex items-center gap-2"}>{<span className={"text-[14px] text-[var(--ink)] font-medium"}>{ve.name}</span>}{<ConsoleBadge tone={dt.tone}>{dt.label}</ConsoleBadge>}{ve.is_default && <ConsoleBadge tone={"info"}>{"默认"}</ConsoleBadge>}</span>}{ve.description && <span className={"text-[12.5px] text-[var(--ink-3)]"}>{ve.description}</span>}</div>
            }
        }, {
            key: "source_ua",
            header: "UA",
            render: (ve:DisguiseTemplate) => ve.source_ua ? <span className={"text-[12.5px] text-[var(--ink-2)]"}>{ve.source_ua}</span> : <span className={"text-[var(--ink-3)]"}>{"—"}</span>
        }, {
            key: "tools",
            header: "工具",
            render: (ve:DisguiseTemplate) => {
                const dt = ve.tool_names.slice(0, 3).join(", "),
                    Ut = ve.tool_names.length > 3 ? ` +${ve.tool_names.length-3}` : "";
                return <div className={"flex flex-col gap-0.5"}>{<span className={"tabular-nums text-[var(--ink)]"}>{ve.tools_count}</span>}{dt && <span className={"text-[12px] text-[var(--ink-3)] truncate max-w-[220px]"}>{dt}{Ut}</span>}</div>
            }
        }, {
            key: "system",
            header: "system",
            render: (ve:DisguiseTemplate) => <span className={"tabular-nums text-[var(--ink-2)]"}>{ve.system_blocks_count}</span>
        }, {
            key: "used_by",
            header: "绑定账号",
            render: (ve:DisguiseTemplate) => <span className={"tabular-nums text-[var(--ink-2)]"}>{ve.used_by}</span>
        }, {
            key: "updated",
            header: "更新",
            render: (ve:DisguiseTemplate) => <span className={"whitespace-nowrap text-[var(--ink-2)]"}>{Dte(ve.updated_at)}</span>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            render: (ve:DisguiseTemplate) => <div className={"flex items-center gap-1.5 justify-end"}>{<ConsoleButton size={"sm"} variant={ve.is_default ? "default" : "primary"} disabled={ve.is_default || Me !== null} onClick={() => void $e(ve)}>{ve.is_default ? "默认模板" : Me === ve.id ? "设置中…" : "设为默认"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => le(ve)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => Ze(ve)}>{"克隆"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} onClick={() => re(ve)}>{"删除"}</ConsoleButton>}</div>,
            className: "text-right"
        }];
    return <div className={"max-w-[1200px] mx-auto space-y-6"}>{<TemplateToast toast={i} onClose={() => a(null)} />}{<header className={"flex items-start justify-between gap-4"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"CC 伪装模板"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"账号的 CC 指纹基线（tools + system blocks）。模板仅能从真实 CC 2.1.132+ 的 HAR 导入，或在现有模板上克隆/手动编辑。未显式绑定模板的 OAuth 账号会使用默认模板；未设置默认模板时才会被拒绝转发。"}</p>}{<p className={"text-[13px] text-[var(--ink-3)] mt-1"}>{"导入时会把 "}{<span className={"font-mono"}>{"# Environment"}</span>}{" 段里的 PII 替换为 "}{<span className={"font-mono"}>{"{{CWD}} {{PLATFORM}} {{SHELL}} {{OS_VERSION}} {{MODEL_MARKETING}} {{MODEL_ID}} {{CUTOFF}}"}</span>}{' 占位符，请求时网关再从账号的 identity_profile 回填。CC 2.1.132 的原文（如 "Claude 4.X" / "Fast mode for..."）逐字保留。'}</p>}</div>}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"ghost"} onClick={() => {
                        s(!0), We().finally(() => s(!1))
                    }}>{"刷新"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={De}>{"新建模板"}</ConsoleButton>}</div>}</header>}{<div className={"flex flex-wrap items-center gap-2"}>{FV(Te).map(ve => <button onClick={() => h(ve.k)} className={`px-2.5 py-1 rounded text-[12.5px] border transition-colors ${d===ve.k?"border-[var(--accent)] bg-[var(--accent-weak)] text-[var(--ink)] font-medium":"border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--ink-3)]"}`} key={ve.k}>{ve.label}</button>)}{<div className={"ml-auto w-[240px]"}>{<ConsoleInput value={o} onChange={ve => u(ve.target.value)} placeholder={"搜索名称 / UA / 工具 / 账号"} />}</div>}</div>}{loadError && e.length > 0 && <LoadError compact message={loadError} onRetry={() => void We()} />}{<div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<ConsoleTable rows={_e} columns={Ct} loading={r && !templatesLoaded} error={loadError} onRetry={() => { s(true); void We().finally(() => s(false)); }} emptyLabel={e.length === 0 ? "暂无模板 — 请从真实 CC 2.1.132 的 HAR 导入一个。" : "无匹配结果。"} />}</div>}{<ConsoleModal open={m} title={_ === "edit" ? `编辑 ${(g==null?void 0:g.name)??""}` : "新建 CC 伪装模板"} onClose={() => { detailSequence.current += 1; x(!1); }} size={"lg"} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => { detailSequence.current += 1; x(!1); }}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={Ue} disabled={P || detailLoading || !!detailError || tlsLoading || !!tlsError || !y.trim()}>{P ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{detailLoading ? <DataPanelSkeleton label="正在加载模板详情" rows={0} formFields={6} /> : detailError ? <LoadError message={detailError} onRetry={() => detailTarget && void le(detailTarget)} /> : <div className={"space-y-3"}>{R && <div className={"border border-[var(--err)] rounded px-3 py-2 text-[13px] text-[var(--err)]"}>{R}</div>}{_ === "create" && <div className={"flex items-center justify-between gap-3 border border-[var(--rule)] rounded px-3 py-2 bg-[var(--surface)]"}>{<div>{<div className={"text-[13px] text-[var(--ink)] font-medium"}>{"从系统模板创建"}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"使用内置 CC 2.1.290 的 tools 和 system blocks 预填充表单，确认后点击保存创建。"}</div>}</div>}{<ConsoleButton variant={"default"} onClick={Z} disabled={$}>{$ ? "填充中…" : "填充"}</ConsoleButton>}</div>}{<FieldLabel label={"名称"} hint={"deployment 内唯一"}>{<ConsoleInput value={y} onChange={ve => {
                            j(ve.target.value), K("")
                        }} />}</FieldLabel>}{<FieldLabel label={"描述"}>{<ConsoleInput value={k} onChange={ve => D(ve.target.value)} />}</FieldLabel>}{<FieldLabel label={"TLS 指纹 profile"} hint={"账号出站时使用的 TLS 指纹；不选则不伪装"}>{tlsLoading && V.length === 0 ? <DataPanelSkeleton label="正在加载 TLS 选项" rows={0} formFields={1} /> : tlsError ? <LoadError compact message={tlsError} onRetry={() => setTlsRevision(value => value + 1)} /> : <select value={X} onChange={ve => L(ve.target.value)} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] w-full"}>{<option value={""}>{"不伪装（默认）"}</option>}{V.map(ve => <option value={ve.id} key={ve.id}>{ve.name}</option>)}</select>}</FieldLabel>}{<FieldLabel label={"来源 UA"} hint={"claude-cli/2.1.132 ... — 用于显示，不影响校验"}>{<ConsoleInput value={S} onChange={ve => E(ve.target.value)} />}</FieldLabel>}{<FieldLabel label={"Tools (JSON 数组)"} hint={"至少包含 3 个 CC 核心工具 [Task, Agent, Bash, Edit, Read, Write, Glob, Grep]"}>{<textarea value={M} onChange={ve => A(ve.target.value)} rows={12} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] resize-vertical w-full"} spellCheck={!1} />}</FieldLabel>}{<FieldLabel label={"System blocks (JSON 数组，可选)"} hint={"运行时会把 {{CWD}} / {{PLATFORM}} / {{SHELL}} / {{OS_VERSION}} / {{MODEL_MARKETING}} / {{MODEL_ID}} / {{CUTOFF}} 替换为绑定账号的 identity_profile 值。billing-header 会自动过滤。"}>{<textarea value={z} onChange={ve => G(ve.target.value)} rows={6} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] resize-vertical w-full"} spellCheck={!1} />}</FieldLabel>}{(() => {
                    const ve = Nte(z),
                        dt = Object.values(ve.found).some(ct => ct.count > 0),
                        Ut = sx.filter(ct => ve.found[ct]!.count === 0);
                    return !dt && ve.unknown.length === 0 ? <div className={"text-[12.5px] text-[var(--warn)] border border-[var(--warn)] rounded px-2.5 py-2"}>{'此模板未检测到任何占位符 —— 通常说明它是老版 `# Environment` 剥离版（会在请求中露出"没有 Environment 段"这个负指纹），或手动填写时漏了占位符。建议从最新 HAR 重新导入。'}</div> : <div className={"border border-[var(--rule)] rounded px-2.5 py-2 space-y-1.5"}>{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"已识别的占位符（runtime 由 identity_profile / body.model 填充，失败回退到下面的默认值）"}</div>}{<div className={"flex flex-col gap-1"}>{sx.map(ct => {
                                const mt = ve.found[ct]!,
                                    q = mt.count > 0;
                                return <div className={"flex items-center gap-2"} key={ct}>{<span title={kte[ct]} className={`text-[12px] px-1.5 py-[2px] rounded border ${q?"border-[var(--ok)] text-[var(--ok)] bg-[var(--ok-weak,rgba(0,128,0,0.08))]":"border-[var(--rule)] text-[var(--ink-3)]"}`}>{`{{${ct}}}`}{q && mt.count > 1 ? ` ×${mt.count}` : ""}</span>}{q && mt.defaults.length > 0 && <span className={"text-[12px] text-[var(--ink-3)] truncate"} title={mt.defaults.join(" / ")}>{"默认 → "}{mt.defaults[0]}{mt.defaults.length > 1 ? ` (+${mt.defaults.length-1})` : ""}</span>}{q && mt.defaults.length === 0 && <span className={"text-[12px] text-[var(--warn)]"}>{"无默认值 → runtime 失败时会丢弃该占位符"}</span>}</div>
                            })}</div>}{Ut.length > 0 && <div className={"text-[12.5px] text-[var(--warn)]"}>{"模板缺少："}{Ut.map(ct => `{{${ct}}}`).join(" ")}{" —— 这些字段不会在请求中出现（CC 版本指纹缺口）。"}</div>}{ve.missingDefaults.length > 0 && <div className={"text-[12.5px] text-[var(--warn)]"}>{"无默认值占位符："}{ve.missingDefaults.map(ct => `{{${ct}}}`).join(" ")}{" —— 建议改为 "}{"{"}{"{"}{"KEY|fallback"}{"}"}{"}"}{"  的形式。"}</div>}{ve.unknown.length > 0 && <div className={"text-[12.5px] text-[var(--err)]"}>{"未知占位符 "}{ve.unknown.map(ct => `{{${ct}}}`).join(" ")}{" —— 网关不会替换，会原样发出去。检查拼写或更新网关端列表。"}</div>}</div>
                })()}{_ === "edit" && g && g.bound_accounts.length > 0 && <FieldLabel label={"已绑定账号"} hint={"编辑后下次 gateway reload 生效"}>{<div className={"flex flex-wrap gap-1.5"}>{g.bound_accounts.map(ve => <span className={"text-[12.5px] px-2 py-[2px] rounded bg-[var(--mute-bg)] text-[var(--ink-2)] border border-[var(--rule)]"} key={ve.id}>{ve.name}</span>)}</div>}</FieldLabel>}</div>}</ConsoleModal>}{<ConsoleModal open={!!H} title={"删除模板"} onClose={() => re(null)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => re(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"danger"} onClick={Qe} disabled={ue}>{ue ? "删除中…" : "确认删除"}</ConsoleButton>}</Fragment>}>{<div className={"text-[14px] text-[var(--ink-2)] space-y-2"}>{<p>{"即将删除 "}{<span className={"font-mono text-[var(--ink)]"}>{H == null ? void 0 : H.name}</span>}{"。"}</p>}{H && H.used_by > 0 && <p className={"text-[13px] text-[var(--warn)]"}>{"当前有 "}{H.used_by}{" 个账号绑定到此模板 — 删除后会解绑，这些账号在重新绑定模板前会 503。"}</p>}</div>}</ConsoleModal>}</div>
}

function Mte() {
    const [loadError, setLoadError] = p.useState<string | null>(null);
    const [loaded, setLoaded] = p.useState(false);
    const [e, t] = p.useState(!0), [r, s] = p.useState<TlsProfile[]>([]), [i, a] = p.useState<string|null>(null), [o, u] = p.useState(!1), [d, h] = p.useState("create"), [m, x] = p.useState<string|null>(null), [g, B] = p.useState(""), [_, b] = p.useState(""), [y, j] = p.useState(!1), [k, D] = p.useState(!1), [O, N] = p.useState(!1), [S, E] = p.useState($T), [M, A] = p.useState(!1), [z, G] = p.useState(""), [yamlDirty, setYamlDirty] = p.useState(!1), R = p.useCallback(async () => {
        try {
            setLoadError(null); t(true);
            const X = await tlsProfilesResources.list<{profiles?:TlsProfile[]}>();
            s(X.profiles ?? []); setLoaded(true)
        } catch (cause) {
            setLoadError(cause instanceof Error ? cause.message : "TLS 指纹加载失败");
        } finally { t(false); }
    }, []);
    p.useEffect(() => {
        R().finally(() => t(!1))
    }, [R]);
    useConsoleHydration(['/admin/tls-profiles'], ([value]) => { s((value as {profiles?:TlsProfile[]}).profiles ?? []); setLoaded(true); t(false); });
    useConsoleRefresh(R);

    function K(X:string) {
        a(X), setTimeout(() => a(null), 3e3)
    }

    function P() {
        h("create"), x(null), B(""), b(""), j(!1), D(!1), N(!1), E($T), G(""), setYamlDirty(!1), u(!0)
    }

    function I(X:TlsProfile) {
        h("edit"), x(X.id), B(X.name), b(X.description ?? ""), j(X.enable_grease), D(X.is_default), N(!1), G(tlsProfileYamlFor(X)), setYamlDirty(!1), E({
            cipher_suites: JSON.stringify(X.cipher_suites, null, 2),
            curves: JSON.stringify(X.curves, null, 2),
            point_formats: JSON.stringify(X.point_formats, null, 2),
            signature_algorithms: JSON.stringify(X.signature_algorithms, null, 2),
            alpn_protocols: JSON.stringify(X.alpn_protocols, null, 2),
            supported_versions: JSON.stringify(X.supported_versions, null, 2),
            key_share_groups: JSON.stringify(X.key_share_groups, null, 2),
            psk_modes: JSON.stringify(X.psk_modes, null, 2),
            extensions: JSON.stringify(X.extensions, null, 2)
        }), u(!0)
    }
    async function $() {
        try {
            const L = ((await tlsProfilesResources.list<{profiles?:TlsProfile[]}>()).profiles ?? []).find(H => H.is_builtin);
            if (!L) {
                await At.alert("没有可克隆的内置 profile");
                return
            }
            h("create"), x(null), B(`${L.name} 副本`), b(L.description ?? ""), j(L.enable_grease), D(!1), G(tlsProfileYamlFor({ ...L, config_yaml: null, name: `${L.name} 副本` })), setYamlDirty(!1), E({
                cipher_suites: JSON.stringify(L.cipher_suites, null, 2),
                curves: JSON.stringify(L.curves, null, 2),
                point_formats: JSON.stringify(L.point_formats, null, 2),
                signature_algorithms: JSON.stringify(L.signature_algorithms, null, 2),
                alpn_protocols: JSON.stringify(L.alpn_protocols, null, 2),
                supported_versions: JSON.stringify(L.supported_versions, null, 2),
                key_share_groups: JSON.stringify(L.key_share_groups, null, 2),
                psk_modes: JSON.stringify(L.psk_modes, null, 2),
                extensions: JSON.stringify(L.extensions, null, 2)
            }), N(!0)
        } catch {
            await At.alert("加载内置 profile 失败")
        }
    }
    async function V() {
        let yamlFields:Partial<TlsProfile> = {};
        if (z.trim()) {
            try {
                const parsed = parseTlsProfileYaml(z);
                if (yamlDirty) yamlFields = parsed.fields as Partial<TlsProfile>
            } catch (error) {
                await At.alert((error as Error).message);
                return
            }
        }
        const X = (yamlFields.name ?? g).trim();
        if (!X) {
            await At.alert("请填写名称");
            return
        }
        const L:Partial<Record<TlsArrayKey,JsonValue[]>> = {};
        for (const {
                key: re,
                label: ue
            }
            of FT) {
            if (yamlFields[re] !== void 0) {
                L[re] = yamlFields[re];
                continue
            }
            const ye = S[re].trim();
            if (!ye || ye === "[]") {
                L[re] = [];
                continue
            }
            let Me;
            try {
                Me = JSON.parse(ye)
            } catch {
                await At.alert(`字段「${ue}」不是合法 JSON 数组`);
                return
            }
            if (!Array.isArray(Me)) {
                await At.alert(`字段「${ue}」必须是 JSON 数组`);
                return
            }
            L[re] = Me
        }
        const H:JsonObject = {
            name: X,
            description: yamlFields.description !== void 0 ? yamlFields.description : _.trim() || null,
            enable_grease: yamlFields.enable_grease ?? y,
            ...L
        };
        H.config_yaml = z.trim() ? yamlDirty ? z : mergeTlsProfileYaml(z, H) : tlsProfileYamlFor(H);
        A(!0);
        try {
            if (d === "create") {
                const re = await tlsProfilesResources.create<{id?:string}>(H);
                k && re.id && await tlsProfilesResources.updateById(re.id, {
                        is_default: !0
                    }), K(`已创建 profile「${X}」`)
            } else H.is_default = k, await tlsProfilesResources.updateById(m!, H), K(`已更新 profile「${X}」`);
            u(!1), await R()
        } catch (re) {
            await At.alert(re instanceof Error ? re.message : "保存失败")
        } finally {
            A(!1)
        }
    }
    async function W(X:TlsProfile) {
        var L;
        if (await At.confirm(`删除 profile「${X.name}」？`, {
                danger: !0
            })) try {
            await tlsProfilesResources.removeById(X.id), K(`已删除 profile「${X.name}」`), await R()
        } catch (H) {
            if (H instanceof Ia && H.code === "cannot_delete_builtin") await At.alert("内置 profile 不可删除");
            else if (H instanceof Ia && H.code === "profile_in_use") {
                const re = ((L = H.detail as {count?:number}|null|undefined) == null ? void 0 : L.count) ?? "?";
                await At.alert(`该 profile 正被 ${re} 个模板引用，无法删除`)
            } else await At.alert(H instanceof Error ? H.message : "删除失败")
        }
    }
    return !loaded && e ? <DataPanelSkeleton label="正在加载 TLS 指纹" cards={3} columns={3} rows={4} /> : !loaded && loadError ? <LoadError message={loadError} onRetry={() => void R()} /> : <div className={"space-y-6"}>{loadError && <LoadError compact message={loadError} onRetry={() => void R()} />}{<div className={"flex items-start justify-between gap-4"}>{<div>{<h1 className={"text-[22px] font-semibold tracking-tight text-foreground"}>{"TLS 指纹"}</h1>}{<p className={"text-[14px] text-muted-foreground mt-0.5"}>{"管理出站 TLS 指纹 profile。内置 profile 可编辑但不可删除；自定义 profile 可自由删除（被引用时除外）。"}</p>}</div>}{<div className={"flex items-center gap-3"}>{i && <span className={"text-[13px] text-[var(--ok)] font-medium"}>{i}</span>}{<button onClick={P} className={IT}>{"新建 profile"}</button>}</div>}</div>}{o && <div className={RT}>{<div className={"flex items-center justify-between mb-4"}>{<div className={"text-[15px] font-semibold text-foreground"}>{d === "create" ? "新建 TLS 指纹 profile" : "编辑 TLS 指纹 profile"}</div>}{<div className={"flex items-center gap-2"}>{d === "create" && <button onClick={$} className={Gv}>{"从内置克隆"}</button>}{<button onClick={() => u(!1)} className={Gv}>{"取消"}</button>}{<button onClick={V} disabled={M || !g.trim() && !z.trim()} className={IT}>{M ? "保存中..." : "保存"}</button>}</div>}</div>}{<div className={"space-y-4"}>{<div className={"border border-border rounded-lg p-4 space-y-2 rounded-2xl shadow-[var(--shadow-xs)]"}>{<p className={"text-[13px] text-muted-foreground"}>{"直接编辑 YAML，保存后生效"}</p>}{<textarea rows={8} value={z} onChange={X => { G(X.target.value), setYamlDirty(!0) }} placeholder={`# 在此粘贴指纹配置文本
# 支持 YAML 风格，含 name / enable_grease / cipher_suites 等字段
# extensions 字段写在注释行也可识别`} className={zv + " text-[13px] resize-vertical"} spellCheck={!1} />}</div>}{<div className={"grid grid-cols-1 md:grid-cols-2 gap-4"}>{<div>{<label className={"block text-[13px] font-medium text-foreground mb-1"}>{"名称 "}{<span className={"text-[var(--err)]"}>{"*"}</span>}</label>}{<input type={"text"} value={g} onChange={X => B(X.target.value)} placeholder={"profile 名称"} className={zv} />}</div>}{<div>{<label className={"block text-[13px] font-medium text-foreground mb-1"}>{"描述"}</label>}{<input type={"text"} value={_} onChange={X => b(X.target.value)} placeholder={"可选描述"} className={zv} />}</div>}</div>}{<div className={"flex items-center gap-6"}>{<label className={"flex items-center gap-2 cursor-pointer text-[14px] text-foreground"}>{<input type={"checkbox"} checked={y} onChange={X => j(X.target.checked)} className={"w-4 h-4 rounded border-border accent-[var(--accent)]"} />}{"启用 GREASE"}</label>}{<label className={"flex items-center gap-2 cursor-pointer text-[14px] text-foreground"}>{<input type={"checkbox"} checked={k} onChange={X => D(X.target.checked)} className={"w-4 h-4 rounded border-border accent-[var(--accent)]"} />}{"设为默认"}</label>}</div>}{<div className={"border border-border rounded-lg overflow-hidden"}>{<button type={"button"} onClick={() => N(X => !X)} className={"w-full flex items-center justify-between px-4 py-3 text-[14px] font-medium text-foreground hover:bg-muted/40 transition-colors"}>{<span>{"高级设置（数组字段）"}</span>}{<span className={"text-muted-foreground text-[12.5px]"}>{O ? "收起 ▲" : "展开 ▼"}</span>}</button>}{O && <div className={"p-4 space-y-4 border-t border-border"}>{FT.map(({
                            key: X,
                            label: L
                        }) => <div key={X}>{<label className={"block text-[13px] font-medium text-foreground mb-1"}>{L}</label>}{<textarea rows={4} value={S[X]} onChange={H => E(re => ({
                                    ...re,
                                    [X]: H.target.value
                                }))} className={zv + " text-[13px] resize-vertical"} spellCheck={!1} />}</div>)}</div>}</div>}</div>}</div>}{<div className={RT}>{<div className={"flex items-center justify-between mb-4"}>{<div className={"text-[15px] font-semibold text-foreground"}>{"Profile 列表"}</div>}{<div className={"text-[13px] text-muted-foreground"}>{r.length}{" 个 profile"}</div>}</div>}{r.length === 0 ? <div className={"text-center text-muted-foreground text-[14px] py-10"}>{"暂无 TLS 指纹 profile"}</div> : <div className={"space-y-3"}>{r.map(X => <div className={"border border-border p-4 rounded-2xl shadow-[var(--shadow-xs)]"} key={X.id}>{<div className={"flex items-start justify-between gap-4"}>{<div className={"min-w-0 flex-1"}>{<div className={"flex items-center gap-2 flex-wrap"}>{<span className={"text-[14px] font-semibold text-foreground"}>{X.name}</span>}{X.is_builtin && <span className={"px-2 py-0.5 rounded-full text-[12.5px] font-medium bg-muted text-muted-foreground"}>{"内置"}</span>}{X.is_default && <span className={"px-2 py-0.5 rounded-full text-[12.5px] font-medium bg-[var(--accent-weak)] text-[var(--accent)]"}>{"默认"}</span>}</div>}{X.ja3 && <div className={"mt-1 text-[13px] text-muted-foreground truncate max-w-[560px]"} title={X.ja3}>{"JA3: "}{X.ja3}</div>}{<div className={"mt-1 text-[13px] text-muted-foreground"}>{"被 "}{X.ref_count}{" 个模板引用"}</div>}</div>}{<div className={"flex items-center gap-2 shrink-0"}>{!(o && d === "edit" && m === X.id) && <button onClick={() => I(X)} className={Gv}>{"编辑"}</button>}{<button onClick={() => W(X)} className={Ate}>{"删除"}</button>}</div>}</div>}</div>)}</div>}</div>}</div>
}

function ute() {
    const [policyLoaded, setPolicyLoaded] = p.useState(false);
    const [saveNotice, setSaveNotice] = p.useState<string | null>(null);
    const [e, t] = p.useState<PolicyTemplate[]>([]), [r, s] = p.useState<GroupRecord[]>([]), [i, a] = p.useState(!0), [o, u] = p.useState(!1), [d, h] = p.useState<string|null>(null), [m, x] = p.useState<PolicyDraft|null>(null), [g, B] = p.useState(!1), [_, b] = p.useState<string|null>(null), y = p.useCallback(async () => {
        a(!0), b(null);
        try {
            const [S, E] = await Promise.all([policyTemplatesResources.list<{items?:PolicyTemplate[]}>(), groupResources.list()]);
            t(S.items ?? []), s(E.items ?? []); setPolicyLoaded(true)
        } catch (S) {
            b(S instanceof Error ? S.message : "策略模板加载失败")
        } finally {
            a(!1)
        }
    }, []);
    p.useEffect(() => {
        y()
    }, [y]);
    useConsoleHydration(['/admin/account-policy-templates', '/admin/groups'], ([policies, groups]) => { t((policies as {items?:PolicyTemplate[]}).items ?? []); s((groups as {items?:GroupRecord[]}).items ?? []); setPolicyLoaded(true); a(false); });
    useConsoleRefresh(y);
    const j = (S:PolicyTemplate) => {
            x({
                id: S.id,
                name: S.name,
                description: S.description ?? "",
                group_ids: [...S.group_ids ?? []],
                policy: {
                    ...S.policy
                },
                account_options: zd(S.account_options, { ...La, clean: { ...La.clean, forceCacheTtl5m: false } })
            }), B(!1)
        },
        k = () => {
            x(ote()), B(!1)
        },
        D = async () => {
            if (m != null && m.name.trim()) {
                u(!0), b(null);
                try {
                    const saved = await policyTemplatesResources.save(m.id ? `${m.id}` : null, m.id ? "PATCH" : "POST", {
                            name: m.name.trim(),
                            description: m.description.trim() || null,
                            group_ids: m.group_ids,
                            policy: m.policy as JsonObject,
                            account_options: m.account_options as unknown as JsonObject
                        });
                    setSaveNotice(m.id ? `模板已保存，已同步 ${saved.synced_accounts ?? 0} 个绑定账号；后续请求使用新策略。` : '模板已创建，新账号可选择此模板。');
                    x(null); await y()
                } catch (S) {
                    b(S instanceof Error ? S.message : "策略模板保存失败")
                } finally {
                    u(!1)
                }
            }
        }, O = async (S:PolicyTemplate) => {
            if (await At.confirm(`删除策略模板「${S.name}」？绑定账号保留当前配置并解除关联，后续不再同步。`, {
                    danger: !0
                })) try {
                await policyTemplatesResources.removeById(S.id), await y()
            } catch (M) {
                b(M instanceof Error ? M.message : "策略模板删除失败")
            }
        }, N = async (S:PolicyTemplate) => {
            if (!S.is_default) {
                h(S.id), b(null);
                try {
                    await policyTemplatesResources.createByIdSetDefault(S.id), await y()
                } catch (E) {
                    b(E instanceof Error ? E.message : "设置默认策略模板失败")
                } finally {
                    h(null)
                }
            }
        };
    return <div className={"mx-auto max-w-[1200px] space-y-6"}>{<header className={"flex flex-wrap items-start justify-between gap-3"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"策略模板"}</h1>}{<p className={"mt-1 text-[13px] text-[var(--ink-3)]"}>{"集中维护账号调度与请求策略；保存后自动同步所有绑定账号，下一次请求生效。分组选择用于新账号，已有账号归属不变。"}</p>}</div>}{<div className={"flex gap-2"}>{<ConsoleButton variant={"default"} onClick={() => void y()} disabled={i}>{<Components.f6 size={14} />}{"刷新"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={k}>{<Components.a_ size={14} />}{"新增模板"}</ConsoleButton>}</div>}</header>}{saveNotice && <p role="status" className="text-[13px] text-[var(--ok)]">{saveNotice}</p>}{_ && e.length > 0 && <LoadError compact message={_} onRetry={() => void y()} />}{<div className={"overflow-hidden rounded-[10px] border border-[var(--rule)] bg-[var(--surface)]"}>{i && !policyLoaded ? <DataPanelSkeleton label="正在加载策略模板" columns={3} rows={5} /> : _ && e.length === 0 ? <LoadError message={_} onRetry={() => void y()} /> : e.length === 0 ? <div className={"grid h-40 place-items-center text-center text-[13px] text-[var(--ink-3)]"}>{<div>{<p>{"暂无策略模板"}</p>}{<p className={"mt-1 text-[12px]"}>{"新增后可在新建账号向导中选择。"}</p>}</div>}</div> : e.map(S => {
                var E;
                return <div className={"flex flex-wrap items-center gap-3 border-t border-[var(--rule)] px-4 py-3 first:border-t-0"} key={S.id}>{<div className={"min-w-0 flex-1"}>{<div className={"flex items-center gap-2"}>{<span className={"text-[14px] font-medium text-[var(--ink)]"}>{S.name}</span>}{<ConsoleBadge tone={"mute"}>{S.policy.account_type}</ConsoleBadge>}{S.is_default && <ConsoleBadge tone={"mute"}>{"默认"}</ConsoleBadge>}</div>}{S.description && <p className={"mt-1 text-[12.5px] text-[var(--ink-2)]"}>{S.description}</p>}{<p className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{cte(S.policy)}</p>}{<p className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{(E = S.group_ids) != null && E.length ? `${S.group_ids.length} 个账号组` : "共享账号池"}{" · 已保存请求兼容参数"}{typeof S.bound_accounts_count === "number" ? ` · ${S.bound_accounts_count} 个绑定账号` : ""}</p>}</div>}{<ConsoleButton variant={S.is_default ? "default" : "ghost"} disabled={S.is_default || d === S.id} onClick={() => void N(S)}>{<Components.Qee size={14} />}{S.is_default ? "默认模板" : d === S.id ? "设置中…" : "设为默认"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={() => j(S)}>{<Components.rte size={14} />}{"编辑"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} className={"text-[var(--err)]"} onClick={() => void O(S)}>{<Components.pd size={14} />}{"删除"}</ConsoleButton>}</div>
            })}</div>}{<ConsoleModal open={!!m} onClose={() => !o && x(null)} title={m != null && m.id ? "编辑策略模板" : "新增策略模板"} size={"lg"} footer={<Fragment>{<ConsoleButton variant={"ghost"} disabled={o} onClick={() => x(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={o || !(m != null && m.name.trim())} onClick={() => void D()}>{o ? "保存中…" : "保存模板"}</ConsoleButton>}</Fragment>}>{m && <div className={"space-y-5"}>{<div className={"grid gap-3 sm:grid-cols-2"}>{<FieldLabel label={"模板名称 *"}>{<ConsoleInput value={m.name} maxLength={80} onChange={S => x({
                                ...m,
                                name: S.target.value
                            })} placeholder={"例如：Max 高吞吐"} />}</FieldLabel>}{<FieldLabel label={"说明"}>{<ConsoleInput value={m.description} maxLength={500} onChange={S => x({
                                ...m,
                                description: S.target.value
                            })} placeholder={"适用场景或使用约定"} />}</FieldLabel>}</div>}{<section className={"space-y-4 border-t border-[var(--rule)] pt-4"}>{<div className={"grid grid-cols-[28px_minmax(0,1fr)] items-center gap-3 rounded-[8px] border border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-3"}>{<span className={"grid size-7 place-items-center text-[var(--ink-3)]"}>{<Components.m6 size={15} />}</span>}{<span>{<span className={"flex flex-wrap items-center gap-2"}>{<span className={"text-[13px] font-medium text-[var(--ink)]"}>{"上号后的账号配置"}</span>}{<ConsoleBadge tone={"mute"}>{"同步绑定账号"}</ConsoleBadge>}</span>}{<span className={"mt-1 block text-[12px] text-[var(--ink-3)]"}>{"保存后同步账号池参数与请求兼容参数；已有账号保留分组、凭据、归属和使用记录，正在执行的请求不受影响。"}</span>}</span>}</div>}{<div>{<h3 className={"text-[13px] font-medium text-[var(--ink)]"}>{"账号池参数"}</h3>}{<p className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{"分组、权重、限流、并发、会话和冷却策略"}</p>}</div>}{<FieldLabel label={"所属分组"} hint={"不勾选即进入共享池；可同时归入多个账号组"}>{r.length === 0 ? <div className={"rounded-[8px] border border-dashed border-[var(--rule)] px-3 py-3 text-[12.5px] text-[var(--ink-3)]"}>{"暂无可选账号组，套用后将进入共享池。"}</div> : <div className={"flex flex-wrap gap-2 border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{r.map(S => <ConsoleCheckbox label={S.name} checked={m.group_ids.includes(S.id)} onChange={E => x({
                                    ...m,
                                    group_ids: E.target.checked ? [...m.group_ids, S.id] : m.group_ids.filter(M => M !== S.id)
                                })} key={S.id} />)}</div>}</FieldLabel>}{<Components.hx value={m.policy} onChange={S => x({
                            ...m,
                            policy: S
                        })} />}{<div className={"border-t border-[var(--rule)] pt-4"}>{<button type={"button"} aria-expanded={g} onClick={() => B(S => !S)} className={"group flex min-h-11 w-full items-center justify-between gap-3 rounded-[8px] border border-[var(--rule)] bg-[var(--surface)] px-3 py-3 text-left shadow-[var(--shadow-elev)] transition hover:border-[var(--ink-3)] hover:shadow-[var(--shadow-pop)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"}>{<span>{<span className={"block text-[13px] font-medium text-[var(--ink)]"}>{"请求兼容参数"}</span>}{<span className={"mt-0.5 block text-[12px] text-[var(--ink-3)]"}>{"入站校验、请求清洗、身份覆盖、提示词环境、事件和计费补偿"}</span>}</span>}{<span className={"flex items-center gap-1 text-[12px] text-[var(--ink-3)] group-hover:text-[var(--ink)]"}>{g ? "收起设置" : "展开设置"}{g ? <Components.sS size={16} /> : <Components.i_ size={16} />}</span>}</button>}{g && <div className={"mt-4 border-l-2 border-[var(--rule)] pl-3"}>{<Components.Pf authKind={"oauth"} value={m.account_options} onChange={S => x({
                                    ...m,
                                    account_options: S
                                })} />}</div>}</div>}</section>}</div>}</ConsoleModal>}</div>
}

function IV(e:DisguiseTemplate[]) {
    let t = 0,
        r = 0,
        s = 0,
        i = 0;
    for (const a of e) a.is_default && i++, a.source === "imported" ? t++ : a.source === "manual" ? r++ : a.source === "cloned" && s++;
    return {
        total: e.length,
        default: i,
        imported: t,
        manual: r,
        cloned: s
    }
}

function FV(e:ReturnType<typeof IV>) {
    return [{
        k: "all",
        label: `全部 ${e.total}`
    }, {
        k: "default",
        label: `默认 ${e.default}`
    }, {
        k: "imported",
        label: `导入 ${e.imported}`
    }, {
        k: "manual",
        label: `手动 ${e.manual}`
    }, {
        k: "cloned",
        label: `克隆 ${e.cloned}`
    }]
}

function $V(e:DisguiseTemplate[], t:string, r:string) {
    const s = r.trim().toLowerCase();
    return e.filter(i => {
        if (t === "default") {
            if (!i.is_default) return !1
        } else if (t !== "all" && i.source !== t) return !1;
        return !!(!s || i.name.toLowerCase().includes(s) || (i.description ?? "").toLowerCase().includes(s) || (i.source_ua ?? "").toLowerCase().includes(s) || (i.tool_names ?? []).some(a => a.toLowerCase().includes(s)))
    })
}

const sx = ["CWD", "PLATFORM", "SHELL", "OS_VERSION", "MODEL_MARKETING", "MODEL_ID", "CUTOFF", "MEMORY_DIR", "DATE", "IS_GIT_REPO"],
    kte:Record<string,string> = {
        CWD: "按账号派生的 workspace 路径（home_prefix + hash）",
        PLATFORM: "identity_profile.prompt_env.platform（darwin/win32/linux）",
        SHELL: "identity_profile.prompt_env.shell（zsh/bash/...）",
        OS_VERSION: "identity_profile.prompt_env.os_version（Darwin 24.3.0 等）",
        MODEL_MARKETING: "由 body.model 映射（Opus 4.7 / Sonnet 4.6 / ...）",
        MODEL_ID: "body.model 逐字回填",
        CUTOFF: "由 body.model 映射知识截止月份",
        MEMORY_DIR: "按账号派生的文件型记忆目录（home + cwd slug，与 {{CWD}} 同 hash）",
        DATE: "当前 UTC 日期 YYYY-MM-DD（每日变化，对所有账号相同）",
        IS_GIT_REPO: "恒为 true"
    };

function Nte(e:string) {
    const t = Object.fromEntries(sx.map(i => [i, {
            count: 0,
            defaults: [] as string[]
        }])),
        r = new Set<string>;
    for (const i of e.matchAll(/\{\{([A-Z_]+)(?:\|([^}]*))?\}\}/g)) {
        const a = i[1]!,
            o = i[2];
        if (sx.includes(a)) {
            const u = t[a]!;
            u.count++, typeof o == "string" && o.length > 0 && !u.defaults.includes(o) && u.defaults.push(o)
        } else r.add(a)
    }
    const s = sx.filter(i => t[i]!.count > 0 && t[i]!.defaults.length === 0);
    return {
        found: t,
        unknown: Array.from(r),
        missingDefaults: s
    }
}

function TemplateToast({
    toast: e,
    onClose: t
}: {toast:TemplateToast|null;onClose():void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return <div className={"fixed top-6 right-6 z-[60]"}>{<div className={"flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{<span>{e.message}</span>}{<button onClick={t} className={"text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div>}</div>
}

function Dte(e?:string|null) {
    if (!e) return "—";
    const t = Date.now() - new Date(e).getTime(),
        r = Math.floor(t / 6e4);
    if (r < 1) return "刚刚";
    if (r < 60) return `${r}分钟前`;
    const s = Math.floor(r / 60);
    return s < 24 ? `${s}小时前` : `${Math.floor(s/24)}天前`
}

const RT = "bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)] p-5",
    zv = "w-full px-3 py-2 border border-[var(--input)] bg-[var(--surface)] rounded-[10px] text-[13.5px] text-[var(--ink)] shadow-[var(--shadow-xs)] placeholder:text-[var(--ink-3)] hover:border-[var(--ink-3)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)] transition-[border-color,box-shadow]",
    IT = "inline-flex items-center justify-center h-9 px-3.5 bg-[var(--primary)] text-[var(--primary-foreground)] text-[13.5px] font-semibold rounded-[10px] shadow-[var(--shadow-sm)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity",
    Gv = "inline-flex items-center h-8 px-3 text-[12.5px] font-semibold text-[var(--accent)] bg-[var(--accent-weak)] rounded-[9px] hover:brightness-95 transition-[filter]",
    Ate = "inline-flex items-center h-8 px-3 text-[12.5px] font-semibold text-[var(--err)] bg-[var(--err-weak)] rounded-[9px] hover:brightness-95 transition-[filter]",
    FT: {key:TlsArrayKey;label:string}[] = [{
        key: "cipher_suites",
        label: "密码套件"
    }, {
        key: "curves",
        label: "曲线"
    }, {
        key: "point_formats",
        label: "点格式"
    }, {
        key: "signature_algorithms",
        label: "签名算法"
    }, {
        key: "alpn_protocols",
        label: "ALPN"
    }, {
        key: "supported_versions",
        label: "TLS 版本"
    }, {
        key: "key_share_groups",
        label: "key share 组"
    }, {
        key: "psk_modes",
        label: "PSK 模式"
    }, {
        key: "extensions",
        label: "扩展"
    }],
    Tte = ["cipher_suites", "curves", "point_formats", "signature_algorithms", "alpn_protocols", "supported_versions", "key_share_groups", "psk_modes", "extensions"];

function Pte(e:string) {
    const t:{arrays:Partial<Record<TlsArrayKey,JsonValue[]>>;name?:string;enableGrease?:boolean;description?:string} = {
        arrays: {}
    };
    let r, s;
    const i = e.split(`
`);
    for (const a of i) {
        const o = a.trim(),
            u = o.startsWith("#") ? o.replace(/^#+\s*/, "").trim() : o,
            d = u.match(/^name:\s*"?([^"]+)"?\s*$/);
        if (d) {
            t.name = d[1]!.trim();
            continue
        }
        const h = u.match(/^enable_grease:\s*(true|false)/i);
        if (h) {
            t.enableGrease = h[1]!.toLowerCase() === "true";
            continue
        }
        const m = u.match(/^Model:\s*(.+)/);
        if (m) {
            r = m[1]!.trim();
            continue
        }
        const x = u.match(/^Platform:\s*(.+)/);
        if (x) {
            s = x[1]!.trim();
            continue
        }
        for (const g of Tte as TlsArrayKey[]) {
            const B = `${g}:`;
            if (!u.startsWith(B)) continue;
            const _ = u.indexOf("["),
                b = u.indexOf("]");
            if (_ === -1 || b === -1 || b < _) break;
            const y = u.slice(_, b + 1);
            try {
                const j = JSON.parse(y);
                Array.isArray(j) && (t.arrays[g] = j)
            } catch {}
            break
        }
    }
    if (r || s) {
        const a = [];
        r && a.push(`Model: ${r}`), s && a.push(`Platform: ${s}`), t.description = a.join(" | ")
    }
    return t
}

const $T = {
    cipher_suites: "[]",
    curves: "[]",
    point_formats: "[]",
    signature_algorithms: "[]",
    alpn_protocols: "[]",
    supported_versions: "[]",
    key_share_groups: "[]",
    psk_modes: "[]",
    extensions: "[]"
};

const ote = ():PolicyDraft => ({
        id: null,
        name: "",
        description: "",
        group_ids: [],
        policy: {
            ...Qr
        },
        account_options: zd(La)
    });

function cte(e:AccountPolicy) {
    return `${e.account_type} · RPM ${e.max_rpm||"不限"} · TPM ${e.max_tpm||"不限"} · 并发 ${e.max_concurrent||"不限"} · 会话 ${e.max_sessions||"不限"}`
}
return {Ote,Mte,ute,IV,FV,$V,sx,kte,Nte,Dte,RT,zv,IT,Gv,Ate,FT,Tte,Pte,$T,ote,cte,Ete:TemplateToast};
}
