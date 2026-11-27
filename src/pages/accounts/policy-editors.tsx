import * as p from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { AccountPolicy } from './account-types.ts';
import type { AccountRequestOptions, HeaderOverride } from './request-options-types.ts';
import { FieldLabel, ConsoleInput, ConsoleSelect } from '../../components/console-controls.tsx';
import { ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { accountPlanTypes as SV } from './account-helpers.ts';
import type { AccountPolicyEditorProps, AccountRequestOptionsEditorProps, AccountNumberInputProps, AccountOptionToggleProps, AccountOptionWarningProps, AccountHeaderOverrideProps, PolicyEditorDependencies } from './policy-editor-types.ts';

export function createAccountPolicyEditors({ SystemRewriteEditor, betaFlagPattern: Q4 }: PolicyEditorDependencies) {
function AccountPolicyEditor({
    value: e,
    onChange: t,
    compact: r = !1,
    provider: s = "anthropic",
    backend: i = "native",
    vendorLimited: a = !1
}: AccountPolicyEditorProps) {
    const [o, u] = p.useState(!1), d = s === "openai", h = i === "docker", m = (g: Partial<AccountPolicy>) => t({
        ...e,
        ...g
    }), x = r ? "grid-cols-2" : "grid-cols-2 md:grid-cols-3";
    return a ? <div className={"flex flex-col gap-4"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"可调整的账号参数"}</div>}{<div className={`grid ${x} gap-3`}>{<AccountNumberInput label={"RPM"} hint={"每分钟请求"} value={e.max_rpm} onChange={g => m({
                        max_rpm: g
                    })} />}{<AccountNumberInput label={"TPM"} hint={"每分钟 token"} value={e.max_tpm} onChange={g => m({
                        max_tpm: g
                    })} />}{<AccountNumberInput label={"并发"} hint={"max_concurrent"} value={e.max_concurrent} onChange={g => m({
                        max_concurrent: g
                    })} />}{<AccountNumberInput label={"最大会话"} hint={h ? "Docker 进程上限（1-100）" : "0=不限"} value={e.max_sessions} onChange={g => m({
                        max_sessions: h ? normalizeDockerSessionLimit(g) : g
                    })} min={h ? 1 : 0} max={h ? 100 : void 0} zeroIsUnlimited={!h} />}</div>}</div>}{<p className={"text-[12.5px] leading-relaxed text-[var(--ink-3)]"}>{"账号类型、权重、冷却、重试、额度，以及校验、清洗、覆盖、事件等兼容选项均由所选策略模板带入。"}</p>}</div> : <div className={"flex flex-col gap-4"}>{<div className={`grid ${x} gap-3`}>{<FieldLabel label={"账号类型"}>{<ConsoleSelect value={e.account_type} onChange={g => m({
                        account_type: g.target.value
                    })}>{SV.map(g => <option value={g} key={g}>{g}</option>)}</ConsoleSelect>}</FieldLabel>}{<AccountNumberInput label={"调度权重"} hint={"越大越优先"} value={e.weight} onChange={g => m({
                    weight: g
                })} min={0} placeholder={"10"} />}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"速率上限"}</div>}{<div className={`grid ${x} gap-3`}>{<AccountNumberInput label={"RPM"} hint={"每分钟请求"} value={e.max_rpm} onChange={g => m({
                        max_rpm: g
                    })} />}{<AccountNumberInput label={"TPM"} hint={"每分钟 token"} value={e.max_tpm} onChange={g => m({
                        max_tpm: g
                    })} />}{<AccountNumberInput label={"并发"} hint={"max_concurrent"} value={e.max_concurrent} onChange={g => m({
                        max_concurrent: g
                    })} />}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"会话策略"}</div>}{<div className={`grid ${x} gap-3`}>{!d && <AccountNumberInput label={"最大会话"} hint={h ? "Docker 进程上限（1-100）" : "0=不限"} value={e.max_sessions} onChange={g => m({
                        max_sessions: h ? normalizeDockerSessionLimit(g) : g
                    })} min={h ? 1 : 0} max={h ? 100 : void 0} zeroIsUnlimited={!h} />}{<AccountNumberInput label={d ? "账号粘性(秒)" : "会话粘性(秒)"} hint={"session_ttl_seconds"} value={e.session_ttl_seconds} onChange={g => m({
                        session_ttl_seconds: g
                    })} />}{!d && <AccountNumberInput label={"推理请求总时限（秒）"} hint={"0=不限总时长；包含重试，持续输出不重置；连接与无数据等待独立超时"} value={e.request_timeout_seconds ?? 0} onChange={g => m({ request_timeout_seconds: g })} min={0} max={2147483} zeroIsUnlimited={false} />}</div>}</div>}{<div>{<button type={"button"} className={"text-[12.5px] text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors"} onClick={() => u(!o)}>{o ? "▼" : "▶"}{" 高阶（冷却 / 重试 / 日配额）"}</button>}{o && <div className={"mt-3 pl-3 border-l-2 border-[var(--rule)] flex flex-col gap-3"}>{<div className={`grid ${x} gap-3`}>{<AccountNumberInput label={"冷却(秒)"} hint={"错误冷却时长"} value={e.cooldown_seconds} onChange={g => m({
                            cooldown_seconds: g
                        })} />}{<AccountNumberInput label={"重试次数"} value={e.max_retries} onChange={g => m({
                            max_retries: g
                        })} />}</div>}{<div className={`grid ${x} gap-3`}>{<AccountNumberInput label={"每日请求上限"} hint={"0=不限"} value={e.max_daily_req} onChange={g => m({
                            max_daily_req: g
                        })} />}{<AccountNumberInput label={"每日 token 上限"} hint={"0=不限"} value={e.max_daily_tok} onChange={g => m({
                            max_daily_tok: g
                        })} />}{<AccountNumberInput label={"每日花费上限 (USD)"} hint={"0=不限"} value={e.max_daily_cost} onChange={g => m({
                            max_daily_cost: g
                        })} step={.01} />}</div>}</div>}</div>}</div>
}
function AccountRequestOptionsEditor({
    authKind: e,
    provider: t = "anthropic",
    value: r,
    onChange: s
}: AccountRequestOptionsEditorProps) {
    const i = t === "openai",
        a = (b: string, y: boolean) => s({
            ...r,
            validate: {
                ...r.validate,
                [b]: y
            }
        }),
        o = (b: string, y: boolean) => s({
            ...r,
            clean: {
                ...r.clean,
                [b]: y
            }
        }),
        u = (b: string) => s({
            ...r,
            clean: {
                ...r.clean,
                thinkingHistoryPolicy: b
            }
        }),
        d = (b: boolean) => s({
            ...r,
            clean: {
                ...r.clean,
                thirdPartyAppCompat: b,
                canonicalizeNonCCTools: b ? !1 : r.clean.canonicalizeNonCCTools
            }
        }),
        h = (b: string, y: boolean | number | null) => s({
            ...r,
            billing: {
                ...r.billing,
                [b]: y
            }
        }),
        m = (b: string, y: boolean) => s({
            ...r,
            pool: {
                ...r.pool,
                [b]: y
            }
        }),
        x = (b: string, y: HeaderOverride | Record<string, unknown>) => s({
            ...r,
            override: {
                ...r.override,
                [b]: y
            }
        }),
        cgVal = {
            ...contextGuardFallback,
            ...(r.contextGuard ?? {})
        },
        cg = (b: "enabled" | "limitTokens" | "targetTokens", y: boolean | number) => s({
            ...r,
            contextGuard: {
                ...cgVal,
                mode: "auto",
                [b]: y
            }
        }),
        g = JSON.stringify(r.override.extraHeaders, null, 2),
        B = Object.keys(r.override.extraHeaders).find(b => accountProtectedHeaders.includes(b.toLowerCase())),
        _ = B ? `禁止覆盖敏感头:${B}` : null;
    return <div className={"flex min-w-0 flex-col gap-5"}>{<section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"入站校验"}</div>}{<div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{!i && <AccountOptionToggle label={"消息体完整性"} checked={r.validate.body} onChange={b => a("body", b)} authKind={e} fieldId={"validate.body"} />}{!i && <AccountOptionToggle label={"请求形状"} checked={r.validate.shape} onChange={b => a("shape", b)} authKind={e} fieldId={"validate.shape"} />}{!i && <AccountOptionToggle label={"形状放宽 + 自动补齐"} checked={r.validate.shapeAutoComplete} onChange={b => a("shapeAutoComplete", b)} authKind={e} fieldId={"validate.shapeAutoComplete"} disabled={!r.validate.shape} reason={r.validate.shape ? void 0 : "(需先开启请求形状校验)"} />}{!i && <AccountOptionToggle label={"积极伪装 (语义破坏)"} checked={r.validate.aggressiveDisguise} onChange={b => a("aggressiveDisguise", b)} authKind={e} fieldId={"validate.aggressiveDisguise"} />}{!i && <AccountOptionToggle label={"强制伪装非 CC 客户端"} checked={r.validate.forceDisguiseNonCC} onChange={b => a("forceDisguiseNonCC", b)} authKind={e} fieldId={"validate.forceDisguiseNonCC"} />}{!i && <AccountOptionToggle label={"temperature 规整到 CC"} checked={r.validate.normalizeTemperature} onChange={b => a("normalizeTemperature", b)} authKind={e} fieldId={"validate.normalizeTemperature"} />}{<AccountOptionToggle label={"模型白名单"} checked={r.validate.model} onChange={b => a("model", b)} authKind={e} fieldId={"validate.model"} />}{!i && <AccountOptionToggle label={"拒绝 fast 模式"} checked={r.validate.fastMode} onChange={b => a("fastMode", b)} authKind={e} fieldId={"validate.fastMode"} />}{<AccountOptionToggle label={"严格契约（不静默改写）"} checked={r.validate.strictContract === !0} onChange={b => a("strictContract", b)} authKind={e} fieldId={"validate.strictContract"} />}</div>}{!i && <div className={"text-[12.5px] text-[var(--ink-3)] pt-2"}>{'(CC 模板绑定不在此显示;由"高级 → CC canonical"派生:开启则要求绑模板,缺模板会立即 503)'}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"出站清洗"}</div>}{<FieldLabel label={"思考历史策略"} hint={"默认不因历史清理删除合法 thinking；只有选定的兼容策略才会清理"}>{<select value={r.clean.thinkingHistoryPolicy ?? "preserve"} onChange={b => u(b.target.value)} className={"h-8 w-full max-w-[520px] px-2 border border-[var(--rule)] bg-[var(--surface)] text-[13px] rounded"}>{<option value={"preserve"}>{"完整保留（默认）"}</option>}{<option value={"retry_without_thinking"}>{"签名无效时，当次无 thinking 重试"}</option>}{<option value={"legacy_cleanup"}>{"兼容旧清理逻辑"}</option>}</select>}{<div className={"pt-1 text-[12.5px] text-[var(--ink-3)]"}>{r.clean.thinkingHistoryPolicy === "retry_without_thinking" ? "首次保留原文；仅上游明确返回 thinking signature 无效时重试一次，不标记账号。" : r.clean.thinkingHistoryPolicy === "legacy_cleanup" ? "启用原有的孤立块删除、畸形块清理、超预算裁剪、账号切换清理与 taint。" : "不因历史清理删除结构合法的 thinking / redacted_thinking；畸形块直接返回 400。“截断 tool_use 后多余块”仍是独立开关。"}</div>}</FieldLabel>}{<div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{<AccountOptionToggle label={"剥离 CC 伪装头"} checked={r.clean.ccHeaders} onChange={b => o("ccHeaders", b)} authKind={e} fieldId={"clean.ccHeaders"} />}{<AccountOptionToggle label={"剥离 CC beta flag"} checked={r.clean.ccBetaFlags} onChange={b => o("ccBetaFlags", b)} authKind={e} fieldId={"clean.ccBetaFlags"} />}{<AccountOptionToggle label={"清洗 system 文本"} checked={r.clean.systemText} onChange={b => o("systemText", b)} authKind={e} fieldId={"clean.systemText"} />}{<AccountOptionToggle label={"移除 metadata"} checked={r.clean.metadata} onChange={b => o("metadata", b)} authKind={e} fieldId={"clean.metadata"} />}{<AccountOptionToggle label={"截断 tool_use 后多余块"} checked={r.clean.toolUseTrailing} onChange={b => o("toolUseTrailing", b)} authKind={e} fieldId={"clean.toolUseTrailing"} />}{<AccountOptionToggle label={"cache_control ≤4 兜底"} checked={r.clean.capCacheControl} onChange={b => o("capCacheControl", b)} authKind={e} fieldId={"clean.capCacheControl"} />}{<AccountOptionToggle label={"强制 cache TTL 5m"} checked={r.clean.forceCacheTtl5m === !0} onChange={b => o("forceCacheTtl5m", b)} authKind={e} fieldId={"clean.forceCacheTtl5m"} />}{<AccountOptionToggle label={"透传 max_tokens"} checked={r.clean.passthroughMaxTokens !== !1} onChange={b => o("passthroughMaxTokens", b)} authKind={e} fieldId={"clean.passthroughMaxTokens"} />}{<AccountOptionToggle label={"system 统一为 blocks"} checked={r.clean.normalizeSystemToBlocks !== !1} onChange={b => o("normalizeSystemToBlocks", b)} authKind={e} fieldId={"clean.normalizeSystemToBlocks"} />}{<AccountOptionToggle label={"非 CC 工具集规整 (opencode 等)"} checked={r.clean.canonicalizeNonCCTools} onChange={b => o("canonicalizeNonCCTools", b)} authKind={e} fieldId={"clean.canonicalizeNonCCTools"} disabled={r.clean.thirdPartyAppCompat === !0} reason={r.clean.thirdPartyAppCompat === !0 ? "(第三方兼容模式已接管工具名)" : void 0} />}{<AccountOptionToggle label={"第三方 App 兼容（保留工具）"} checked={r.clean.thirdPartyAppCompat === !0} onChange={d} authKind={e} fieldId={"clean.thirdPartyAppCompat"} />}{<AccountOptionToggle label={"第三方 Tools 名兼容改写"} checked={r.clean.thirdPartyToolNameRewrite !== !1} onChange={b => o("thirdPartyToolNameRewrite", b)} authKind={e} fieldId={"clean.thirdPartyToolNameRewrite"} disabled={r.clean.thirdPartyAppCompat !== !0} reason={r.clean.thirdPartyAppCompat !== !0 ? "(需先开启第三方 App 兼容)" : void 0} />}{<AccountOptionToggle label={"OpenAI function tools 自动转换"} checked={r.clean.convertOpenAIFunctionTools !== !1} onChange={b => o("convertOpenAIFunctionTools", b)} authKind={e} fieldId={"clean.convertOpenAIFunctionTools"} />}</div>}{<div className={"pt-3"}>{<SystemRewriteEditor enabled={r.clean.systemRewriteEnabled} rules={r.clean.systemRewriteRules} onChange={(b, y) => s({
                        ...r,
                        clean: {
                            ...r.clean,
                            systemRewriteEnabled: b,
                            systemRewriteRules: y
                        }
                    })} />}</div>}{<div className={"pt-3"}>{<AccountBetaFlagsInput value={r.clean.blockedAnthropicBetaFlags} onChange={b => s({
                        ...r,
                        clean: {
                            ...r.clean,
                            blockedAnthropicBetaFlags: b
                        }
                    })} />}</div>}</section>}{<section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"出站覆盖"}</div>}{<div className={"flex flex-col gap-2"}>{!i && <div>{<AccountOptionToggle label={"请求头透传"} checked={r.clean.passthroughHeaders === !0} onChange={b => o("passthroughHeaders", b)} authKind={e} fieldId={"clean.passthroughHeaders"} />}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-1"}>{"默认关闭。开启后保留客户端业务请求头；鉴权、账号会话和连接信息仍由网关维护，指定的 beta 过滤规则继续生效。"}</p>}</div>}{<AccountHeaderOverride label={"User-Agent"} value={r.override.userAgent} onChange={b => x("userAgent", b)} authKind={e} fieldId={"override.userAgent"} />}{!i && <AccountHeaderOverride label={"anthropic-version"} value={r.override.anthropicVersion} onChange={b => x("anthropicVersion", b)} authKind={e} fieldId={"override.anthropicVersion"} />}{!i && <AccountHeaderOverride label={"anthropic-beta"} value={r.override.anthropicBeta} onChange={b => x("anthropicBeta", b)} withAppend={!0} authKind={e} fieldId={"override.anthropicBeta"} />}{<FieldLabel label={'自定义 Header (JSON,如 {"X-Pool-Key": "abc"})'}>{<textarea className={"w-full px-2 py-1 text-[13px] border border-[var(--rule)] rounded bg-[var(--bg)] min-h-[80px]"} value={g} onChange={b => {
                            try {
                                const y = JSON.parse(b.target.value || "{}");
                                y && typeof y == "object" && !Array.isArray(y) && x("extraHeaders", y)
                            } catch {}
                        }} />}{_ && <div className={"text-[12.5px] text-[var(--err)] pt-1"}>{_}</div>}</FieldLabel>}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"提示词透传（强制）"}</div>}{<p className={"text-[13px] text-[var(--ink-2)]"}>{"所有 Prompt 字段固定透传，Tools 提示词和 System blocks 覆盖已关闭，不允许保存非透传配置。"}</p>}{<div className={"text-[12.5px] text-[var(--ink-3)] mt-2"}>{<div>{"Date"}</div>}{<div>{"运行时 UTC 日期 (YYYY-MM-DD)"}</div>}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"事件 / 日志"}</div>}{<AccountOptionToggle label={"模拟 CC 发 event_logging 到 Anthropic"} checked={r.events.emitTengu} onChange={b => s({
                    ...r,
                    events: {
                        emitTengu: b
                    }
                })} authKind={e} fieldId={"events.emitTengu"} disabled={e === "api_key"} reason={e === "api_key" ? "(ApiKey 无 OAuth Bearer,event_logging 只接 OAuth)" : void 0} />}</section>}{<section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"号池 / 故障处理"}</div>}{<div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{<AccountOptionToggle label={"心跳快捷响应"} checked={r.pool.heartbeatShortcut !== !1} onChange={b => m("heartbeatShortcut", b)} authKind={e} fieldId={"pool.heartbeatShortcut"} />}{<AccountOptionToggle label={"无视账号报错（不进入冷却）"} checked={r.pool.ignoreAccountErrorCooldown === !0} onChange={b => m("ignoreAccountErrorCooldown", b)} authKind={e} fieldId={"pool.ignoreAccountErrorCooldown"} />}</div>}{<div className={"pt-1 text-[12.5px] text-[var(--ink-3)]"}>{"心跳开启时，符合探针规则的请求由网关本地响应；关闭后走真实上游。报错策略仅禁止累计账号错误和写入冷却，永久认证错误仍会禁用账号。"}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"长上下文保护"}</div>}{<div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{<AccountOptionToggle label={"长上下文保护（Claude 4.x）"} checked={cgVal.enabled} onChange={b => cg("enabled", b)} authKind={e} fieldId={"contextGuard.enabled"} />}</div>}{<div className={"grid grid-cols-1 md:grid-cols-3 gap-3 pt-2"}>{<FieldLabel label={"降级策略（内置只读）"}>{<div className={"h-8 w-full px-2 flex items-center border border-[var(--rule)] bg-[var(--bg)] text-[13px] text-[var(--ink-2)] rounded select-none"} aria-readonly={"true"}>{"先拒 2 次再截断（内置）"}</div>}</FieldLabel>}{<FieldLabel label={"上限 (tokens)"}>{<ConsoleInput type={"number"} min={1e4} max={1e6} step={1e4} value={cgVal.limitTokens} disabled={!cgVal.enabled} onChange={b => cg("limitTokens", Math.min(1e6, Math.max(1e4, Math.round(Number(b.target.value) || 2e5))))} />}</FieldLabel>}{<FieldLabel label={"截断目标 (tokens)"}>{<ConsoleInput type={"number"} min={1e4} max={1e6} step={1e4} value={cgVal.targetTokens} disabled={!cgVal.enabled} onChange={b => cg("targetTokens", Math.min(1e6, Math.max(1e4, Math.round(Number(b.target.value) || 16e4))))} />}</FieldLabel>}</div>}{<div className={"pt-1 text-[12.5px] text-[var(--ink-3)]"}>{"仅作用于 Claude 4.x 模型的 /v1/messages。网关内置自动降级：同一会话连续超限时，前 2 次经上游 count_tokens 核实后返回官方格式 400（prompt is too long: N tokens > M maximum），触发客户端主动压缩；若第 3 次仍超限，自动按 50k 分档确定性裁剪至目标值以内（响应头带 x-gateway-context-truncated），直至会话恢复到上限以内后计数清零。若仅 system + tools 已超限则返回官方 400。"}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"计费 / 响应"}</div>}{<div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{<AccountOptionToggle label={"账号切换缓存补偿"} checked={r.billing.accountSwitchCacheCredit} onChange={b => h("accountSwitchCacheCredit", b)} authKind={e} fieldId={"billing.accountSwitchCacheCredit"} />}</div>}{<div className={"grid grid-cols-1 md:grid-cols-3 gap-3 pt-2"}>{<FieldLabel label={"触发阈值(cache creation tokens)"}>{<ConsoleInput type={"number"} min={0} step={1e3} value={r.billing.minCacheCreationTokens} onChange={b => h("minCacheCreationTokens", Math.max(0, Number(b.target.value) || 0))} />}</FieldLabel>}{<FieldLabel label={"单次上限(tokens,空=不限)"}>{<ConsoleInput type={"number"} min={0} step={1e3} value={r.billing.maxCreditTokens ?? ""} onChange={b => {
                            const y = b.target.value.trim();
                            h("maxCreditTokens", y === "" ? null : Math.max(0, Number(y) || 0))
                        }} />}</FieldLabel>}{<FieldLabel label={"补偿次数(切号后)"}>{<ConsoleInput type={"number"} min={1} step={1} value={r.billing.maxCreditsPerSwitch ?? 1} onChange={b => h("maxCreditsPerSwitch", Math.max(1, Math.floor(Number(b.target.value) || 1)))} />}</FieldLabel>}</div>}</section>}{!i && <section>{<div className={"text-[12px] text-[var(--ink-3)] pb-2"}>{"高级"}</div>}{<AccountOptionToggle label={"走 CC canonical 改写 (Anthropic /v1/messages)"} checked={r.canonicalCcMessages} onChange={b => s({
                    ...r,
                    canonicalCcMessages: b
                })} authKind={e} fieldId={"canonicalCcMessages"} />}</section>}</div>
}
function AccountNumberInput({
    label: e,
    hint: t,
    value: r,
    onChange: s,
    min: i = 0,
    max: a,
    step: o = 1,
    placeholder: u,
    zeroIsUnlimited: d = !0
}: AccountNumberInputProps) {
    return <FieldLabel label={e} hint={t}>{<ConsoleInput type={"number"} min={i} max={a} step={o} value={d && r === 0 ? "" : String(r)} placeholder={u ?? (d && r === 0 ? "0 = 无限制" : void 0)} onChange={h => {
                const m = h.target.value.trim(),
                    x = m === "" ? d ? 0 : i : Number(m);
                Number.isFinite(x) && s(d && a === void 0 ? x : Math.min(a ?? x, Math.max(i, x)))
            }} />}</FieldLabel>
}
function AccountOptionToggle({
    label: e,
    checked: t,
    onChange: r,
    authKind: s,
    fieldId: i,
    disabled: a,
    reason: o
}: AccountOptionToggleProps) {
    return <div className={"flex items-center gap-1"}>{<ConsoleCheckbox label={e} checked={t} onChange={u => r(u.target.checked)} disabled={a} />}{<AccountOptionWarning authKind={s} fieldId={i} />}{a && o && <span className={"text-[12px] text-[var(--ink-3)] ml-1"}>{o}</span>}</div>
}
function AccountOptionWarning({
    authKind: e,
    fieldId: t
}: AccountOptionWarningProps) {
    const [r, s] = p.useState(!1);
    if (e !== "oauth" || !accountOptionWarnings[t]) return null;
    const i = accountOptionWarnings[t];
    return <span className={"relative inline-flex"}>{<button type={"button"} className={"ml-1 text-[var(--warn)] cursor-help bg-transparent border-0 p-0 leading-none"} title={i} onClick={a => {
                a.preventDefault(), s(o => !o)
            }} aria-label={"show warning"}>{"⚠"}</button>}{r && <span className={"absolute left-0 top-[1.4em] z-50 max-w-[420px] w-[max-content] bg-[var(--bg)] border border-[var(--warn)] text-[var(--ink)] text-[12.5px] leading-relaxed p-2 rounded shadow-lg whitespace-normal"} onClick={() => s(!1)}>{i}</span>}</span>
}
function AccountBetaFlagsInput({
    value: e,
    onChange: t
}: {value: string[]; onChange(value: string[]): void}) {
    const r = e.join(", "),
        [s, i] = p.useState(r);
    p.useEffect(() => i(r), [r]);
    const a = () => {
        const o = normalizeAccountBetaFlags(s);
        i(o.join(", ")), t(o)
    };
    return <FieldLabel label={"禁止透传 anthropic-beta 标记"} hint={"逗号或换行分隔，按完整标记精确移除；留空表示不额外过滤"}>{<textarea className={"w-full min-h-[64px] rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-[13px]"} value={s} onChange={o => i(o.target.value)} onBlur={a} placeholder={"redact-thinking-2026-02-12, server-side-fallback-2026-06-01"} />}</FieldLabel>
}
function AccountHeaderOverride({
    label: e,
    value: t,
    onChange: r,
    withAppend: s,
    authKind: i,
    fieldId: a
}: AccountHeaderOverrideProps) {
    const o = (u: string) => {
        r(u === "omit" || u === "passthrough" || u === "remove" ? {
            mode: u,
            value: null
        } : {
            mode: u,
            value: t.value ?? ""
        })
    };
    return <FieldLabel label={`${e}`} hint={i === "oauth" && accountOptionWarnings[a] ? `⚠ ${accountOptionWarnings[a]}` : void 0}>{<div className={"flex items-center gap-3 flex-wrap"}>{<label className={"text-[13px]"}>{<input type={"radio"} checked={t.mode === "omit"} onChange={() => o("omit")} />}{"模板（默认）"}</label>}{<label className={"text-[13px]"}>{<input type={"radio"} checked={t.mode === "passthrough"} onChange={() => o("passthrough")} />}{" 透传"}</label>}{<label className={"text-[13px]"}>{<input type={"radio"} checked={t.mode === "override"} onChange={() => o("override")} />}{" 覆盖"}</label>}{a === "override.userAgent" && <label className={"text-[13px]"}>{<input type={"radio"} checked={t.mode === "remove"} onChange={() => o("remove")} />}{"不发送"}</label>}{s && <label className={"text-[13px]"}>{<input type={"radio"} checked={t.mode === "append"} onChange={() => o("append")} />}{" 追加"}</label>}{(t.mode === "override" || t.mode === "append") && <ConsoleInput value={t.value ?? ""} onChange={u => r({
                    ...t,
                    value: u.target.value
                })} placeholder={""} />}</div>}</FieldLabel>
}
function normalizeDockerSessionLimit(e: unknown) {
    const t = typeof e == "number" ? e : Number(e);
    return Number.isFinite(t) ? Math.min(100, Math.max(1, Math.floor(t))) : 1
}
function normalizeAccountBetaFlags(e: string) {
    return [...new Set(e.split(/[\n,]/).map(t => t.trim()).filter(t => t.length <= 128 && Q4.test(t)))].slice(0, 64)
}
const contextGuardFallback = { enabled: true, mode: "auto" as const, limitTokens: 200_000, targetTokens: 160_000 };
const accountProtectedHeaders = ["authorization", "x-api-key", "host", "cookie", "content-length", "connection"];
const accountOptionWarnings: Record<string, string> = {
    "validate.body": "关闭后,thinking signature 异常请求会直接出站,可能触发反作弊",
    "validate.shape": "关闭后,empty-tools / side-query 请求会直接出站,Anthropic 可能识别为非 CC",
    "validate.shapeAutoComplete": "Tier 1 零副作用补齐:(1) 接受 CC 源码确认但 HAR Pending 的 profile;(2) 缺 temperature 自动补 1 (=上游默认值,响应语义不变)。不动 tools / messages / context_management 等会改变响应语义的字段。",
    "validate.aggressiveDisguise": "调用方提供有效非空 system 时原样使用，不追加 Claude Code 身份提示；缺省或空内容才使用网关模板。工具列表保留调用方注册的工具；其他请求兼容处理继续按策略生效。",
    "validate.forceDisguiseNonCC": '跳过 baseline 拒非 CC 校验,但强制走 disguiseBody 全套清洗。旧用法通常搭配 aggressive/canonicalize,会牺牲部分工具语义。Hermes / ZIOS / OpenClaw / OpenCode 这类客户端优先使用"第三方 App 兼容（保留工具）"，并按需配置 Tools 名兼容改写。',
    "validate.normalizeTemperature": "temperature 规整到 CC 真实分布:thinking active (enabled/adaptive) → 删 temperature;否则 → temperature=1。让 IDE agent (Roo Code / Cline 等默认 temperature=0) 的请求经修正后命中 agentic_*_t1_like profile,自动通过 shape 校验。OAuth 通道默认开,APIKEY 通道默认关 (透传客户端原值)。关闭后 OAuth 通道客户端发 temperature≠1 会被 shape 校验拦下 (unknown_messages_shape)。",
    "validate.strictContract": "默认关闭。绑定模板的账号始终发送网关模板 system，不使用调用方 system，与本开关无关。开启严格契约后，temperature/top_p/top_k、thinking、tool_choice、max_tokens、cache_control 和 anthropic-version 不再自动规整；兜底 system 不注入缓存断点，由上游校验。“移除 metadata”“截断 tool_use 后多余块”“思考历史策略”仍按各自开关执行。",
    "validate.model": "关闭后,任意模型字段会被透传,可能触发账户限制",
    "clean.ccHeaders": "OAuth 启用清洗会剥掉自己的 CC 伪装头,反而暴露身份",
    "clean.ccBetaFlags": "同上",
    "clean.systemText": "仅作用于网关兜底 system；调用方提供的有效 system 原样保留。",
    "clean.metadata": "同上",
    "clean.toolUseTrailing": "关闭后,客户端 SDK 重组 streaming 产生的 [text, tool_use, text(重复)] 畸形会原样发到上游;Anthropic 会以 `tool_use ids found without tool_result blocks immediately after` 报 400 (字面是配对缺失,实际是 block 顺序违规)。仅在 APIKEY 透传到第三方 provider 不期望网关改 body 时关闭。",
    "clean.capCacheControl": '按策略规整工具和消息缓存断点；调用方 system 的断点保持原样。断点超过上游限制时仍可能返回 400。',
    "clean.forceCacheTtl5m": '将工具、消息和网关兜底 system 的 1h 缓存规整为 5m；调用方 system 中的 cache_control 保持原样。严格契约模式跳过此处理。',
    "clean.passthroughMaxTokens": "默认透传客户端 max_tokens。没传时仍走旧规整:补模型默认上限(32k/64k/128k),低于 1024/1025 会抬楼,超过则封顶。关闭后即使客户端传了也按旧规整处理。探活/分类器等小 max_tokens 请保持开启。",
    "clean.normalizeSystemToBlocks": '仅规整网关生成的兜底 system；调用方非空字符串或 text blocks 保持原始结构。',
    "clean.canonicalizeNonCCTools": "为 read/exec/sessions_* 等工具设置可逆名称别名，历史 tool_use 和 tool_choice 同步改写，响应 JSON/SSE 还原客户端名称。保留原始 input_schema、required、参数大小写与输入内容；别名冲突时保留原名，服务端搜索工具定义不改名。",
    "clean.thirdPartyAppCompat": '第三方 App 兼容（保留工具）:给 Hermes / ZIOS / OpenClaw / OpenCode 等客户端用。后端自动跳过 baseline 并使用 aggressive system/header/context 清洗,但不替换客户端 tools,不改 input_schema keys。工具名是否临时改写由"第三方 Tools 名兼容改写"单独控制。与"非 CC 工具集规整"互斥,开启后后端忽略 canonicalize。高风险:没有官方 CC 模式会在 cli UA / cli 指纹下保留第三方 schema。新 OAuth 账号默认关闭;存量账号若已打开则保持打开。打开等于接受上游 fingerprint 抽样把该账号标成第三方。',
    "clean.thirdPartyToolNameRewrite": "开启时把第三方 tool.name 临时改写为 Compat* 并在响应中还原；关闭时保留原始名称，可让 /count_tokens 与实际请求的工具名计数一致，但会暴露第三方工具命名指纹。",
    "clean.convertOpenAIFunctionTools": "把 OpenAI function-calling 工具格式 {type:function,function:{name,description,parameters}} 自动转成 Anthropic custom tool schema。默认开;关闭后 Hermes/OpenClaw/OpenCode 等客户端若发送 function tools,上游会直接 400 schema tag mismatch。",
    "pool.ignoreAccountErrorCooldown": "开启后,上游 429/5xx、网络错误和 token 刷新的临时失败不会让该账号进入冷却,可能导致新请求持续命中故障账号。无效凭证、refresh token 失效、组织封禁等永久错误仍会禁用账号。",
    "billing.accountSwitchCacheCredit": '账号切换缓存补偿:同一 client/session 切到本账号后的前 N 次响应,把 cache_creation 等量转为 cache_read。客户端扣费会降低,差额在账号侧边栏"缓存补偿损失"单独展示;不降低上下文 token 总量。',
    "override.userAgent": "模板（默认）保留所选模板 UA；透传使用调用方实际 UA（缺失不补模板）；覆盖使用填写值；不发送清空 UA 标识。UA 不是身份认证，本地不会仅凭版本号拒绝请求。",
    "contextGuard.enabled": "订阅账号没有 Usage credits 时，Claude 4.x 输入超过 200k 会被上游 429 拒绝。网关内置「先拒 2 次再截断」自动降级（只读，无需手动切换）：同一会话前 2 次超限先返回官方 400，触发支持压缩的客户端自动压缩；若第 3 次仍超限则自动转为按 50k 分档确定性截断。另外，上游若返回「long context 需要 Usage credits」的 429，网关也会统一转为 400 prompt is too long，不冷却也不切号。",
    canonicalCcMessages: "控制是否使用绑定 CC 模板的请求兼容处理；调用方非空 system 始终优先，UA 按独立配置处理。真实 OAuth 兼容性需结合上游结果验证。"
};
return {AccountPolicyEditor,AccountRequestOptionsEditor,AccountNumberInput,AccountOptionToggle,AccountOptionWarning,AccountBetaFlagsInput,AccountHeaderOverride,normalizeDockerSessionLimit,normalizeAccountBetaFlags,accountProtectedHeaders,accountOptionWarnings};
}
