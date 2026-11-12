import * as p from 'react';
import * as n from 'react/jsx-runtime';
import type { ChangeEvent, ComponentType } from 'react';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { ConsoleButton, ConsoleCheckbox, ConsoleToggle } from '../../components/console-buttons.tsx';
import { ConsoleBadge } from '../../components/console-controls.tsx';

export interface AccountDialogRecord {
    id: string;
    name?: string | null;
    status?: string;
    auth_kind?: string | null;
    inference_backend?: string | null;
}
export interface RefreshTokenOptions { force: boolean; includeDisabled: boolean }
export interface RefreshTokenDialogProps {
    open: boolean;
    mode: string;
    accountName?: string | null;
    accountCount?: number;
    disabledCount?: number;
    busy?: boolean;
    onClose(): void;
    onConfirm(options: RefreshTokenOptions): unknown;
}
export interface ArchiveAccountsDialogProps {
    accounts: AccountDialogRecord[];
    mode: string;
    busy: boolean;
    onClose(): void;
    onConfirm(releaseIp: boolean): Promise<unknown>;
}
export interface AccountBatchItem {
    account_id: string;
    account_name?: string | null;
    status: string;
    error?: string | null;
}
export interface AccountBatchRun {
    id: string;
    status: string;
    success_count: number;
    failed_count: number;
    skipped_count: number;
    total_count: number;
    running_count: number;
    items: AccountBatchItem[];
}
export interface BackendSwitchRun extends AccountBatchRun { target_backend: string }
export interface BulkRefreshRun extends AccountBatchRun { force_refresh?: boolean }
export interface BackendSwitchProgressDialogProps { run: BackendSwitchRun | null; onClose(): void }
export interface BulkRefreshProgressDialogProps { run: BulkRefreshRun | null; onClose(): void }
export interface PolicyOverrideOptions { clean: { systemRewriteRules?: string } }
export interface PolicyEditorProps<Policy> {
    value: Policy;
    onChange(value: Policy): void;
    backend?: string;
    provider?: string;
    vendorLimited?: boolean;
}
export interface RequestOptionsEditorProps<Options> {
    authKind: string;
    provider?: string;
    value: Options;
    onChange(value: Options): void;
}
export interface PolicyOverrideDialogProps<Policy, Options extends PolicyOverrideOptions> {
    open: boolean;
    selectedRows: AccountDialogRecord[];
    authKind: string;
    backend?: string;
    provider?: string;
    policy: Policy;
    options: Options;
    busy: boolean;
    onPolicyChange(value: Policy): void;
    onOptionsChange(value: Options): void;
    onClose(): void;
    onSave(): unknown;
    groups: { id: string; name?: string | null }[];
    groupOverride: boolean;
    groupIds: string[];
    groupSelectionRequired: boolean;
    groupError: string;
    vendorLimited: boolean;
    onGroupOverrideChange(value: boolean): void;
    onToggleGroup(id: string): void;
}
export interface AccountDialogsDependencies<Policy, Options extends PolicyOverrideOptions> {
    isErrorAccount(account: AccountDialogRecord): boolean;
    normalizeInferenceBackend(value?: string | null): string;
    validateSystemRewriteRules(value?: string): string | null;
    PolicyEditor: ComponentType<PolicyEditorProps<Policy>>;
    RequestOptionsEditor: ComponentType<RequestOptionsEditorProps<Options>>;
}

/** Editors and rule helpers remain shared with the existing account forms. */
export function createAccountDialogs<Policy, Options extends PolicyOverrideOptions>({
    isErrorAccount, normalizeInferenceBackend, validateSystemRewriteRules,
    PolicyEditor, RequestOptionsEditor,
}: AccountDialogsDependencies<Policy, Options>) {
function RefreshTokenDialog({
    open: e,
    mode: t,
    accountName: r,
    accountCount: s = 1,
    disabledCount: i = 0,
    busy: a = !1,
    onClose: o,
    onConfirm: u
}: RefreshTokenDialogProps) {
    const [d, h] = p.useState(!1), [m, x] = p.useState(!1), g = t === "bulk" && i > 0 && !m, B = t === "single" ? "刷新 OAuth Token" : "批量刷新 OAuth Token";
    return n.jsx(ConsoleModal, {
        open: e,
        title: B,
        onClose: () => {
            a || o()
        },
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(ConsoleButton, {
                variant: "ghost",
                onClick: o,
                disabled: a,
                children: "取消"
            }), n.jsx(ConsoleButton, {
                variant: d ? "danger" : "primary",
                onClick: () => u({
                    force: d,
                    includeDisabled: m
                }),
                disabled: a || g,
                children: a ? "提交中…" : d ? "强制刷新" : "开始刷新"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4 text-[13px] text-[var(--ink-2)]",
            children: [n.jsx("p", {
                children: t === "single" ? n.jsxs(n.Fragment, {
                    children: ["将刷新账号「", r ?? "-", "」的 OAuth 凭证。"]
                }) : n.jsxs(n.Fragment, {
                    children: ["将为选中的 ", s, " 个 OAuth 账号创建刷新任务，服务端并发度为 3。"]
                })
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                children: [n.jsx(ConsoleToggle, {
                    checked: d,
                    onChange: (_: ChangeEvent<HTMLInputElement>) => h(_.target.checked),
                    disabled: a,
                    label: "强制刷新"
                }), n.jsx("div", {
                    className: "mt-2 text-[12.5px] leading-5 text-[var(--ink-3)]",
                    children: d ? "不复用数据库中尚未过期的 access token；等待刷新锁并始终向上游换取新 token。" : "发生并发刷新或 token 轮换冲突时，允许复用数据库中仍有效的 access token。"
                })]
            }), d && n.jsx("div", {
                className: "rounded border border-[var(--warn)] bg-[var(--warn)]/10 px-3 py-2 text-[12.5px] leading-5 text-[var(--warn)]",
                children: "如果 refresh token 已失效或账号被上游限制，强制刷新会直接暴露该错误，账号也可能被停用。"
            }), t === "bulk" && i > 0 && n.jsxs("div", {
                className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-2",
                children: [n.jsx(ConsoleCheckbox, {
                    checked: m,
                    onChange: (_: ChangeEvent<HTMLInputElement>) => x(_.target.checked),
                    disabled: a,
                    label: `包含 ${i} 个已停用账号`
                }), n.jsx("div", {
                    className: "mt-1.5 text-[12.5px] text-[var(--ink-3)]",
                    children: "为避免误操作，需要勾选后才能开始本次批量刷新。"
                })]
            })]
        })
    })
}

function RefreshTokenConfirmation(e: RefreshTokenDialogProps) {
    return e.open ? n.jsx(RefreshTokenDialog, {
        ...e
    }) : null
}

function ArchiveAccountsDialog({
    accounts: e,
    mode: t,
    busy: r,
    onClose: s,
    onConfirm: i
}: ArchiveAccountsDialogProps) {
    var O;
    const [a, o] = p.useState(!1), [u, d] = p.useState(!1), [h, m] = p.useState(!1), [x, g] = p.useState<string | null>(null), B = p.useRef(!1), _ = p.useId(), b = t === "bulk" ? e.filter(N => !isErrorAccount(N)) : [], y = r || h, j = () => {
        !r && !B.current && s()
    }, k = async () => {
        if (!(r || B.current || e.length === 0)) {
            if (b.length > 0 && !u) {
                d(!0);
                return
            }
            B.current = !0, m(!0), g(null);
            try {
                await i(a)
            } catch (N) {
                g(N instanceof Error ? N.message : "归档失败，请重试")
            } finally {
                B.current = !1, m(!1)
            }
        }
    }, D = u ? "确认归档非异常账号" : t === "single" ? `归档账号「${((O=e[0])==null?void 0:O.name)??""}」` : `批量归档 ${e.length} 个账号`;
    return n.jsx(ConsoleModal, {
        open: !0,
        title: D,
        onClose: j,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(ConsoleButton, {
                variant: "ghost",
                disabled: y,
                onClick: j,
                children: "取消"
            }), u && n.jsx(ConsoleButton, {
                disabled: y,
                onClick: () => {
                    d(!1), g(null)
                },
                children: "返回修改"
            }), n.jsx(ConsoleButton, {
                variant: "danger",
                disabled: y || e.length === 0,
                onClick: () => {
                    k()
                },
                children: y ? "归档中…" : b.length > 0 && !u ? "继续" : "确认归档"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4 text-sm",
            children: [n.jsx("p", {
                children: "归档后，账号将停止使用并从账号池列表隐藏。供应商归属、历史记录和 7d/30d 历史统计会保留。"
            }), u ? n.jsxs(n.Fragment, {
                children: [n.jsxs("p", {
                    className: "text-[var(--warn)]",
                    children: ["以下 ", b.length, " 个账号不是异常状态，归档后将立即停止使用，请再次确认。"]
                }), n.jsxs("ul", {
                    className: "max-h-36 overflow-auto list-disc pl-5",
                    children: [b.slice(0, 20).map(N => n.jsx("li", {
                        children: N.name
                    }, N.id)), b.length > 20 && n.jsxs("li", {
                        children: ["另有 ", b.length - 20, " 个非异常账号"]
                    })]
                }), n.jsxs("p", {
                    children: ["绑定 IP：", n.jsx("strong", {
                        children: a ? "释放绑定 IP" : "保留绑定 IP"
                    })]
                })]
            }) : n.jsxs("fieldset", {
                className: "space-y-3",
                disabled: y,
                children: [n.jsx("legend", {
                    className: "mb-3",
                    children: "是否释放账号绑定的 IP？"
                }), n.jsxs("label", {
                    className: "flex items-start gap-2 border border-border p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsx("input", {
                        type: "radio",
                        name: _,
                        value: "keep",
                        checked: !a,
                        onChange: () => o(!1)
                    }), n.jsxs("span", {
                        children: [n.jsx("strong", {
                            children: "保留绑定 IP（默认）"
                        }), n.jsx("span", {
                            className: "block text-muted-foreground",
                            children: "保留账号与代理的绑定关系。"
                        })]
                    })]
                }), n.jsxs("label", {
                    className: "flex items-start gap-2 border border-border p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsx("input", {
                        type: "radio",
                        name: _,
                        value: "release",
                        checked: a,
                        onChange: () => o(!0)
                    }), n.jsxs("span", {
                        children: [n.jsx("strong", {
                            children: "释放绑定 IP"
                        }), n.jsx("span", {
                            className: "block text-muted-foreground",
                            children: "解除这些账号的代理绑定，释放绑定额度供后续分配；代理本身不会被删除，其他账号的绑定不受影响。"
                        })]
                    })]
                })]
            }), x && n.jsx("div", {
                role: "alert",
                className: "rounded border border-[var(--err)]/30 bg-[var(--err)]/5 p-3 text-[var(--err)]",
                children: x
            })]
        })
    })
}

function BackendSwitchProgressDialog({
    run: e,
    onClose: t
}: BackendSwitchProgressDialogProps) {
    const r = (e == null ? void 0 : e.status) === "queued" || (e == null ? void 0 : e.status) === "running",
        s = ((e == null ? void 0 : e.success_count) ?? 0) + ((e == null ? void 0 : e.failed_count) ?? 0) + ((e == null ? void 0 : e.skipped_count) ?? 0);
    return n.jsx(ConsoleModal, {
        open: e !== null,
        title: "批量切换运行时进度",
        onClose: t,
        footer: n.jsx(ConsoleButton, {
            variant: "default",
            onClick: t,
            children: r ? "后台继续" : "关闭"
        }),
        children: e && n.jsxs("div", {
            className: "space-y-3 text-[13px]",
            children: [n.jsxs("div", {
                className: "font-mono text-[var(--ink-2)]",
                children: ["目标 ", e.target_backend === "docker" ? "Docker" : "Native", " ·", " ", s, "/", e.total_count, " · 成功 ", e.success_count, " · 失败 ", e.failed_count, " · 跳过 ", e.skipped_count, r ? ` · 运行中 ${e.running_count}` : ""]
            }), n.jsx("div", {
                className: "h-2 rounded bg-[var(--mute-bg)] overflow-hidden",
                children: n.jsx("div", {
                    className: "h-full bg-[var(--ok)] transition-all",
                    style: {
                        width: `${e.total_count>0?Math.round(s/e.total_count*100):100}%`
                    }
                })
            }), n.jsx("div", {
                className: "text-[var(--ink-2)]",
                children: "进度反映数据库侧的切换结果；容器的创建与回收由网关 reconcile 循环完成，会滞后一个周期。"
            }), n.jsx("div", {
                className: "max-h-[300px] overflow-auto border border-[var(--rule)] rounded divide-y divide-[var(--rule)]",
                children: e.items.map(i => n.jsxs("div", {
                    className: "flex items-start justify-between gap-3 px-3 py-2",
                    children: [n.jsxs("div", {
                        className: "min-w-0",
                        children: [n.jsx("div", {
                            className: "truncate text-[var(--ink)]",
                            children: i.account_name ?? i.account_id
                        }), i.error && n.jsx("div", {
                            className: "text-[var(--err)] mt-0.5 break-all",
                            children: i.error
                        })]
                    }), n.jsx(ConsoleBadge, {
                        tone: i.status === "success" ? "ok" : i.status === "failed" ? "err" : i.status.startsWith("skipped") ? "mute" : "warn",
                        children: i.status
                    })]
                }, i.account_id))
            })]
        })
    })
}

function BulkRefreshProgressDialog({
    run: e,
    onClose: t
}: BulkRefreshProgressDialogProps) {
    const r = (e == null ? void 0 : e.status) === "queued" || (e == null ? void 0 : e.status) === "running",
        s = ((e == null ? void 0 : e.success_count) ?? 0) + ((e == null ? void 0 : e.failed_count) ?? 0) + ((e == null ? void 0 : e.skipped_count) ?? 0);
    return n.jsx(ConsoleModal, {
        open: e !== null,
        title: "批量 Refresh 进度",
        onClose: t,
        footer: n.jsx(ConsoleButton, {
            variant: "default",
            onClick: t,
            children: r ? "后台继续" : "关闭"
        }),
        children: e && n.jsxs("div", {
            className: "space-y-3 text-[13px]",
            children: [e.force_refresh && n.jsx(ConsoleBadge, {
                tone: "warn",
                children: "强制刷新"
            }), n.jsxs("div", {
                className: "font-mono text-[var(--ink-2)]",
                children: [s, "/", e.total_count, " · 成功 ", e.success_count, " · 失败 ", e.failed_count, " · 跳过 ", e.skipped_count, r ? ` · 运行中 ${e.running_count}` : ""]
            }), n.jsx("div", {
                className: "h-2 rounded bg-[var(--mute-bg)] overflow-hidden",
                children: n.jsx("div", {
                    className: "h-full bg-[var(--ok)] transition-all",
                    style: {
                        width: `${e.total_count>0?Math.round(s/e.total_count*100):100}%`
                    }
                })
            }), n.jsx("div", {
                className: "max-h-[300px] overflow-auto border border-[var(--rule)] rounded divide-y divide-[var(--rule)]",
                children: e.items.map(i => n.jsxs("div", {
                    className: "flex items-start justify-between gap-3 px-3 py-2",
                    children: [n.jsxs("div", {
                        className: "min-w-0",
                        children: [n.jsx("div", {
                            className: "truncate text-[var(--ink)]",
                            children: i.account_name ?? i.account_id
                        }), i.error && n.jsx("div", {
                            className: "text-[var(--err)] mt-0.5 break-all",
                            children: i.error
                        })]
                    }), n.jsx(ConsoleBadge, {
                        tone: i.status === "success" ? "ok" : i.status.includes("failed") ? "err" : i.status.startsWith("skipped") ? "mute" : "warn",
                        children: i.status
                    })]
                }, i.account_id))
            })]
        })
    })
}

function PolicyOverrideDialog({
    open: e,
    selectedRows: t,
    authKind: r,
    backend: s,
    provider: i,
    policy: a,
    options: o,
    busy: u,
    onPolicyChange: d,
    onOptionsChange: h,
    onClose: m,
    onSave: x,
    groups: g,
    groupOverride: B,
    groupIds: _,
    groupSelectionRequired: b,
    groupError: y,
    vendorLimited: j,
    onGroupOverrideChange: k,
    onToggleGroup: D
}: PolicyOverrideDialogProps<Policy, Options>) {
    const O = new Set(t.map(N => `${N.auth_kind??"oauth"}:${normalizeInferenceBackend(N.inference_backend)}`));
    return n.jsx(ConsoleModal, {
        open: e,
        title: "统一覆盖策略",
        size: "lg",
        onClose: m,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(ConsoleButton, {
                variant: "ghost",
                onClick: m,
                disabled: u,
                children: "取消"
            }), n.jsxs(ConsoleButton, {
                variant: "primary",
                onClick: x,
                disabled: u || t.length === 0 || !j && !!validateSystemRewriteRules(o.clean.systemRewriteRules),
                children: ["覆盖 ", t.length, " 个账号"]
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4",
            children: [j ? n.jsxs("section", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between gap-3",
                    children: [n.jsx("h3", {
                        className: "font-semibold tracking-tight text-[18px] text-[var(--ink)]",
                        children: "策略"
                    }), n.jsx("span", {
                        className: "text-[12.5px] text-[var(--ink-3)]",
                        children: "仅可调整 RPM、TPM、并发与最大会话"
                    })]
                }), n.jsxs("div", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: ["已选 ", t.length, " 个 · 类型 ", Array.from(O).join(" / ") || "-"]
                }), n.jsx(PolicyEditor, {
                    value: a,
                    onChange: d,
                    backend: s,
                    provider: i,
                    vendorLimited: j
                })]
            }) : n.jsxs(n.Fragment, {
                children: [n.jsxs("div", {
                    className: "border border-[var(--warn)] bg-[color-mix(in_srgb,var(--warn)_8%,transparent)] p-3 rounded text-[13px] text-[var(--ink)] leading-relaxed",
                    children: ["将以当前表单的账号池参数和完整请求兼容参数覆盖全部选中账号。初始值来自第一条选中账号；OAuth / API Key 及 Native / Docker 均需按类型分开操作。", n.jsxs("div", {
                        className: "text-[12.5px] text-[var(--ink-3)] mt-1",
                        children: ["已选 ", t.length, " 个 · 类型 ", Array.from(O).join(" / ") || "-"]
                    })]
                }), n.jsxs("section", {
                    className: "space-y-3",
                    children: [n.jsxs("div", {
                        children: [n.jsx("h3", {
                            className: "text-[13px] font-medium text-[var(--ink)]",
                            children: "账号池参数"
                        }), n.jsx("p", {
                            className: "mt-0.5 text-[12px] text-[var(--ink-3)]",
                            children: "与策略模板一致：账号类型、权重、RPM、TPM、并发、会话、冷却、重试和日配额"
                        })]
                    }), n.jsx(PolicyEditor, {
                        value: a,
                        onChange: d,
                        backend: s,
                        provider: i
                    })]
                })]
            }), !j && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-3",
                children: [n.jsxs("label", {
                    className: "flex items-center gap-2 cursor-pointer",
                    children: [n.jsx(ConsoleCheckbox, {
                        checked: B,
                        onChange: (N: ChangeEvent<HTMLInputElement>) => k(N.target.checked)
                    }), n.jsxs("span", {
                        className: "text-[13px] text-[var(--ink)]",
                        children: ["同时覆盖分组到选中账号", b ? " *" : ""]
                    })]
                }), B && n.jsxs("div", {
                    className: "mt-2",
                    children: [n.jsx("div", {
                        className: "border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]",
                        children: g.length === 0 ? n.jsx("div", {
                            className: "text-[12.5px] text-[var(--ink-3)] px-1 py-1",
                            children: "暂无可选分组。"
                        }) : g.map(N => n.jsxs("label", {
                            className: "flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded",
                            children: [n.jsx(ConsoleCheckbox, {
                                checked: _.includes(N.id),
                                onChange: () => D(N.id)
                            }), n.jsx("span", {
                                className: "text-[13px] text-[var(--ink)]",
                                children: N.name
                            })]
                        }, N.id))
                    }), n.jsx("div", {
                        className: `mt-1 text-[12.5px] ${y?"text-[var(--err)]":"text-[var(--ink-3)]"}`,
                        children: y || (b ? "供应商账号至少需要绑定一个分组" : "未勾选任何分组 = 移入共享池（清空分组）")
                    })]
                })]
            }), !j && n.jsxs("section", {
                className: "space-y-3 border-t border-[var(--rule)] pt-3",
                children: [n.jsxs("div", {
                    children: [n.jsx("h3", {
                        className: "text-[13px] font-medium text-[var(--ink)]",
                        children: "请求兼容参数"
                    }), n.jsx("p", {
                        className: "mt-0.5 text-[12px] text-[var(--ink-3)]",
                        children: "入站校验、请求清洗、身份覆盖、提示词环境、事件和计费补偿"
                    })]
                }), n.jsx(RequestOptionsEditor, {
                    authKind: r,
                    provider: i,
                    value: o,
                    onChange: h
                })]
            })]
        })
    })
}

return {RefreshTokenDialog, RefreshTokenConfirmation, ArchiveAccountsDialog, BackendSwitchProgressDialog, BulkRefreshProgressDialog, PolicyOverrideDialog};
}
