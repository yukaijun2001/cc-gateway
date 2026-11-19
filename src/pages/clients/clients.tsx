import * as p from 'react';
import * as n from 'react/jsx-runtime';
import type { ChangeEvent, KeyboardEvent, ReactNode } from 'react';
import { useAuth } from '../../store/preserved-console.ts';
import { clientResources } from '../../api/resources.ts';
import { personalResources } from '../../api/extended-resources.ts';
import type { ClientRecord, ClientIp, ClientPatch } from '../../api/clients.ts';
import type { GroupRecord } from '../../api/groups.ts';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { ConsoleBadge, SegmentedControl, ConsoleTable, FieldLabel, ConsoleInput } from '../../components/console-controls.tsx';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';

export interface ClientView extends ClientRecord {owner_username?: string | null;owner_email?: string | null;token_preview?: string | null;group_name?: string | null}
export interface ClientToastValue {message: string;tone: string}
export interface ClientReveal {title: string;description: string;token?: string}
export interface ClientRowActionsProps {client: ClientView;statusBusy: boolean;isAdmin?: boolean;onEdit(client: ClientView): void;onToggleStatus(client: ClientView): unknown;onRotate(client: ClientView): void;onDelete(client: ClientView): void}
export interface ClientIpEditorProps {clientId: string;mode: string;text: string;onModeChange(mode: string): void;onTextChange(text: string): void}
export interface ClientIpResult {clientId: string;rows: ClientIp[];error: string}
export interface ClipboardEnvironment {navigator?: {clipboard?: {writeText?(text: string): Promise<void>}};document?: Document}

export function ClientsPage() {
    const [page, setPage] = p.useState(1);
    const [total, setTotal] = p.useState(0);
    const [loaded, setLoaded] = p.useState(false), [pendingLoaded, setPendingLoaded] = p.useState(false), [groupsLoaded, setGroupsLoaded] = p.useState(false);
    const [loadError, setLoadError] = p.useState("");
    const [pendingError, setPendingError] = p.useState("");
    const [pendingLoading, setPendingLoading] = p.useState(true);
    const [groupsLoading, setGroupsLoading] = p.useState(true);
    const [groupsError, setGroupsError] = p.useState("");
    const listRequest = p.useRef<AbortController | null>(null);
    const e = useAuth(le => le.user),
        t = (e == null ? void 0 : e.role) === "admin",
        [r, s] = p.useState<ClientView[]>([]),
        [i, a] = p.useState<ClientView[]>([]),
        [o, u] = p.useState(!0),
        [d, h] = p.useState("mine"),
        [m, x] = p.useState<ClientToastValue | null>(null),
        [g, B] = p.useState(!1),
        [_, b] = p.useState(""),
        [y, j] = p.useState(""),
        [k, D] = p.useState(!1),
        [O, N] = p.useState<ClientReveal | null>(null),
        [S, E] = p.useState<ClientView | null>(null),
        [M, A] = p.useState(!1),
        [z, G] = p.useState<ClientView | null>(null),
        [R, K] = p.useState(!1),
        [P, I] = p.useState<string | null>(null),
        [$, Y] = p.useState<ClientView | null>(null),
        [V, W] = p.useState<GroupRecord[]>([]),
        X = p.useRef(!0),
        L = p.useCallback(async () => {
            listRequest.current?.abort();
            const controller = new AbortController();
            listRequest.current = controller;
            u(true); setLoadError("");
            try {
                const le = await clientResources.page(page, 100, controller.signal);
                if (!controller.signal.aborted) { setLoaded(true); s(le.items ?? []); setTotal(le.total ?? 0); if (le.page !== page) setPage(le.page); }
            } catch (cause) {
                if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "令牌加载失败")
            } finally {
                if (!controller.signal.aborted) u(false)
            }
        }, [page, e?.id]),
        H = p.useCallback(async () => {
            if (!t) { setPendingLoading(false); return; }
            setPendingLoading(true); setPendingError("");
            try {
                const le = await clientResources.pending();
                a(Array.isArray(le) ? le : []); setPendingLoaded(true)
            } catch (cause) {
                setPendingError(cause instanceof Error ? cause.message : "待审核令牌加载失败")
            } finally {
                setPendingLoading(false)
            }
        }, [t, e?.id]),
        re = p.useCallback(async () => {
            setGroupsLoading(true); setGroupsError("");
            try {
                const le = await personalResources.groups();
                W(Array.isArray(le == null ? void 0 : le.items) ? le.items! : []); setGroupsLoaded(true)
            } catch (cause) {
                setGroupsError(cause instanceof Error ? cause.message : "调度组加载失败");
            } finally { setGroupsLoading(false); }
        }, [e?.id]);
    p.useLayoutEffect(() => { s([]); a([]); W([]); setTotal(0); setLoaded(false); setPendingLoaded(false); setGroupsLoaded(false); }, [e?.id]);
    p.useEffect(() => {
        let disposed = false;
        u(!0);
        void L().finally(() => { if (!disposed) { u(!1); X.current = !1; } });
        return () => { disposed = true; listRequest.current?.abort(); };
    }, [L]);
    p.useEffect(() => { void Promise.all([H(), re()]); }, [H, re]);
    useConsoleHydration([`/clients?page_mode=1&page=${page}&limit=100`], ([value]) => {
        const result = value as {items?:ClientView[];total?:number}; s(result.items ?? []); setTotal(result.total ?? 0); setLoaded(true); u(false);
    });
    useConsoleHydration(['/groups'], ([value]) => { W((value as {items?:GroupRecord[]}).items ?? []); setGroupsLoaded(true); setGroupsLoading(false); });
    useConsoleRefresh(L);
    const ue = () => {
            b(""), j(""), B(!0)
        },
        ye = async () => {
            const le = _.trim();
            if (!le) {
                j("请填写客户端名称");
                return
            }
            D(!0), j("");
            try {
                const Ue = await clientResources.create({
                        name: le
                    });
                B(!1), N({
                    title: "令牌创建成功",
                    description: "请立即保存下方令牌（以 sk- 开头），这是唯一一次完整明文展示的机会。新令牌状态为 pending，需管理员审核通过后才能使用。",
                    token: Ue.token ?? ""
                }), await L(), await H()
            } catch (Ue) {
                j(Ue instanceof Error ? Ue.message : "创建失败")
            } finally {
                D(!1)
            }
        }, Me = async () => {
            if (S) {
                A(!0);
                try {
                    await clientResources.remove(S.id), x({
                        message: `已删除 ${S.name}`,
                        tone: "ok"
                    }), E(null), await L()
                } catch (le) {
                    x({
                        message: le instanceof Error ? le.message : "删除失败",
                        tone: "err"
                    }), E(null)
                } finally {
                    A(!1)
                }
            }
        }, Re = async (le: ClientView) => {
            if (le.status !== "active" && le.status !== "disabled") return;
            const Ue = le.status === "disabled";
            I(le.id);
            try {
                await clientResources.setEnabled(le.id, Ue), x({
                    message: `已${Ue?"启用":"禁用"} ${le.name}`,
                    tone: "ok"
                }), await L()
            } catch (Ze) {
                x({
                    message: Ze instanceof Error ? Ze.message : `${Ue?"启用":"禁用"}失败`,
                    tone: "err"
                })
            } finally {
                I(null)
            }
        }, We = async () => {
            if (z) {
                K(!0);
                try {
                    const le = await clientResources.rotate(z.id),
                        Ue = z.name;
                    G(null), N({
                        title: "令牌轮换成功",
                        description: `客户端 ${Ue} 的旧令牌已立即失效。请立即保存下方新令牌，关闭后将无法再次查看。`,
                        token: le.token
                    }), await L()
                } catch (le) {
                    x({
                        message: le instanceof Error ? le.message : "轮换失败",
                        tone: "err"
                    }), G(null)
                } finally {
                    K(!1)
                }
            }
        }, _e = async (le: string) => {
            try {
                await clientResources.approve(le), x({
                    message: "已通过审核",
                    tone: "ok"
                }), await Promise.all([L(), H()])
            } catch (Ue) {
                x({
                    message: Ue instanceof Error ? Ue.message : "操作失败",
                    tone: "err"
                })
            }
        }, Te = async (le: string) => {
            try {
                await clientResources.reject(le), x({
                    message: "已拒绝申请",
                    tone: "ok"
                }), await H()
            } catch (Ue) {
                x({
                    message: Ue instanceof Error ? Ue.message : "操作失败",
                    tone: "err"
                })
            }
        }, De: ConsoleColumn<ClientView>[] = [{
            key: "name",
            header: "名称",
            render: le => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[14px] text-[var(--ink)]",
                    children: le.name
                }), t && le.owner_username && n.jsxs("div", {
                    className: "text-[12.5px] text-[var(--ink-3)] mt-0.5",
                    children: [le.owner_username, le.owner_email && n.jsxs("span", {
                        className: "ml-1",
                        children: ["(", le.owner_email, ")"]
                    })]
                })]
            })
        }, {
            key: "token",
            header: "令牌",
            render: le => n.jsx(ClientTokenPreview, {
                preview: le.token_preview
            })
        }, {
            key: "ip_allowlist",
            header: "IP 白名单",
            render: le => clientAllowlistBadge(le)
        }, {
            key: "quota",
            header: "额度",
            render: le => n.jsx(ClientQuotaDisplay, {
                used: le.used_usd,
                quota: le.quota_usd,
                quota5h: le.quota_5h_usd,
                quota7d: le.quota_7d_usd
            })
        }, {
            key: "group",
            header: "调度组",
            render: le => le.group_name ? n.jsx(ConsoleBadge, {
                tone: "info",
                children: le.group_name
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "created_at",
            header: "创建时间",
            render: le => n.jsx("span", {
                className: "text-[var(--ink-2)] tabular-nums",
                children: clientCreatedAt(le.created_at)
            })
        }, {
            key: "status",
            header: "状态",
            render: le => clientStatusLabel(le.status)
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: le => n.jsx(ClientRowActions, {
                client: le,
                isAdmin: t,
                statusBusy: P === le.id,
                onEdit: Y,
                onToggleStatus: Re,
                onRotate: G,
                onDelete: E
            }),
            className: "text-right"
        }], Z: ConsoleColumn<ClientView>[] = [{
            key: "name",
            header: "名称",
            render: le => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[14px] text-[var(--ink)]",
                    children: le.name
                }), le.owner_username && n.jsxs("div", {
                    className: "text-[12.5px] text-[var(--ink-3)] mt-0.5",
                    children: [le.owner_username, le.owner_email && n.jsxs("span", {
                        className: "ml-1",
                        children: ["(", le.owner_email, ")"]
                    })]
                })]
            })
        }, {
            key: "group",
            header: "调度组",
            render: le => le.group_name ? n.jsx(ConsoleBadge, {
                tone: "info",
                children: le.group_name
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "created_at",
            header: "申请时间",
            render: le => n.jsx("span", {
                className: "text-[var(--ink-2)] tabular-nums",
                children: clientCreatedAt(le.created_at)
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: le => n.jsxs("div", {
                className: "flex items-center gap-1.5 justify-end",
                children: [n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "primary",
                    onClick: () => _e(le.id),
                    children: "通过"
                }), n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "danger",
                    onClick: () => Te(le.id),
                    children: "拒绝"
                })]
            }),
            className: "text-right"
        }];
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        "aria-busy": d === "pending" ? pendingLoading : o,
        children: [n.jsx(ClientToast, {
            toast: m,
            onClose: () => x(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-semibold tracking-tight",
                    children: "令牌管理"
                }), n.jsx("p", {
                    className: "text-[14px] text-[var(--mute)] mt-1",
                    children: "管理接入网关的 API 令牌"
                })]
            }), n.jsx(ConsoleButton, {
                variant: "primary",
                onClick: ue,
                children: "新建令牌"
            })]
        }), t && n.jsx("div", {
            className: "flex items-center gap-3",
            children: n.jsx(SegmentedControl, {
                value: d,
                onChange: h,
                options: [{
                    value: "mine",
                    label: "我的"
                }, {
                    value: "pending",
                    label: i.length > 0 ? `待审核 (${i.length})` : "待审核"
                }]
            })
        }), (d === "pending" ? pendingError && i.length > 0 : loadError && r.length > 0) && <LoadError message={d === "pending" ? pendingError : loadError} onRetry={() => void (d === "pending" ? H() : L())} compact />, d === "pending" && t ? n.jsx("div", {
            className: "border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]",
            children: n.jsx(ConsoleTable, {
                rows: i,
                columns: Z,
                loading: pendingLoading && !pendingLoaded,
                error: pendingError,
                onRetry: () => void H(),
                emptyLabel: "没有待审核的客户端。"
            })
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]",
            children: n.jsx(ConsoleTable, {
                rows: r,
                columns: De,
                loading: o && !loaded,
                error: loadError,
                onRetry: () => void L(),
                emptyLabel: "还没有客户端，点击右上角创建。"
            })
        }), d !== "pending" && total > 100 && <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--ink-3)]"><span>第 {page} / {Math.max(1, Math.ceil(total / 100))} 页 · 共 {total} 条</span><div className="flex items-center gap-2"><ConsoleButton size="sm" variant="ghost" disabled={o || page <= 1} onClick={() => setPage(value => value - 1)}>上一页</ConsoleButton><ConsoleButton size="sm" variant="ghost" disabled={o || page * 100 >= total} onClick={() => setPage(value => value + 1)}>下一页</ConsoleButton></div></div>, n.jsx(ConsoleModal, {
            open: g,
            title: "新建令牌",
            onClose: () => B(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    onClick: () => B(!1),
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    onClick: ye,
                    disabled: k || !_.trim(),
                    children: k ? "创建中…" : "创建"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx("p", {
                    className: "text-[13px] text-[var(--ink-2)] leading-relaxed",
                    children: "每个 client 代表一台设备的凭证。创建后初始为 pending 状态，需管理员审核通过后方可使用。"
                }), n.jsx(FieldLabel, {
                    label: "名称",
                    hint: "建议使用设备名，如 alice-macbook",
                    children: n.jsx(ConsoleInput, {
                        autoFocus: !0,
                        value: _,
                        onChange: (le: ChangeEvent<HTMLInputElement>) => {
                            b(le.target.value), j("")
                        },
                        onKeyDown: (le: KeyboardEvent<HTMLInputElement>) => {
                            le.key === "Enter" && ye()
                        },
                        placeholder: "my-macbook"
                    })
                }), y && n.jsx("div", {
                    className: "text-[12.5px]",
                    style: {
                        color: "var(--err)"
                    },
                    children: y
                })]
            })
        }), n.jsx(ClientTokenReveal, {
            state: O,
            onClose: () => N(null)
        }), n.jsx(ClientEditor, {
            client: $,
            groups: V,
            groupsLoading,
            groupsLoaded,
            groupsError,
            onRetryGroups: () => void re(),
            onClose: () => Y(null),
            onSaved: (le: string) => {
                x({
                    message: le,
                    tone: "ok"
                }), L()
            }
        }), n.jsx(ConsoleModal, {
            open: !!S,
            title: "删除客户端",
            onClose: () => E(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    onClick: () => E(null),
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "danger",
                    onClick: Me,
                    disabled: M,
                    children: M ? "删除中…" : "删除"
                })]
            }),
            children: n.jsxs("p", {
                className: "text-[13px] text-[var(--ink-2)] leading-relaxed",
                children: ["确定删除客户端「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: S == null ? void 0 : S.name
                }), "」？ 该客户端的令牌将立即失效，此操作不可撤销。"]
            })
        }), n.jsx(ConsoleModal, {
            open: !!z,
            title: "轮换令牌",
            onClose: () => G(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    onClick: () => G(null),
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    onClick: We,
                    disabled: R,
                    children: R ? "轮换中…" : "确认轮换"
                })]
            }),
            children: n.jsxs("p", {
                className: "text-[13px] text-[var(--ink-2)] leading-relaxed",
                children: ["将为客户端「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: z == null ? void 0 : z.name
                }), "」生成一条新的令牌， 旧令牌立即失效。轮换后请在客户端配置中手动替换令牌。"]
            })
        })]
    })
}

export function ClientToast({
    toast: e,
    onClose: t
}: {toast: ClientToastValue | null; onClose(): void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return n.jsx("div", {
        className: "fixed top-6 right-6 z-[60]",
        children: n.jsxs("div", {
            className: "flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]",
            style: {
                borderColor: r,
                color: r
            },
            children: [n.jsx("span", {
                children: e.message
            }), n.jsx("button", {
                onClick: t,
                className: "text-[var(--ink-3)] hover:text-[var(--ink)]",
                children: "×"
            })]
        })
    })
}

export function ClientTokenPreview({
    preview: e
}: {preview?: string | null}) {
    return n.jsx("code", {
        className: "text-[13px] text-[var(--ink-2)]",
        title: "完整令牌只在创建或轮换时显示一次；丢失请轮换",
        children: e || "未保存预览"
    })
}

export function clientAllowlistBadge(e: ClientView) {
    var s;
    const t = e.ip_allowlist_mode ?? "off",
        r = ((s = e.allowed_ips) == null ? void 0 : s.length) ?? 0;
    return t === "enforce" ? n.jsxs(ConsoleBadge, {
        tone: "ok",
        children: ["强制 · ", r]
    }) : t === "monitor" ? n.jsxs(ConsoleBadge, {
        tone: "warn",
        children: ["观察 · ", r]
    }) : n.jsx("span", {
        className: "text-[var(--ink-3)]",
        children: "未开启"
    })
}

export function ClientQuotaDisplay({
    used: e,
    quota: t,
    quota5h: r,
    quota7d: s
}: {used?: unknown; quota?: unknown; quota5h?: unknown; quota7d?: unknown}) {
    const i = Number(e ?? 0),
        a = t == null || t === "" ? null : Number(t),
        o = n.jsxs("div", {
            className: "mt-2 space-y-0.5",
            children: [n.jsx(ClientRollingQuota, {
                label: "5小时",
                value: r
            }), n.jsx(ClientRollingQuota, {
                label: "周",
                value: s
            })]
        });
    if (a === null || !Number.isFinite(a)) return n.jsxs("div", {
        className: "text-[13px]",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2 mb-1",
            children: [n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "已用"
            }), n.jsx("span", {
                className: "tabular-nums text-[var(--ink)]",
                children: clientMoney(i)
            }), n.jsx(ConsoleBadge, {
                tone: "info",
                children: "无限"
            })]
        }), n.jsx("div", {
            className: "h-1.5 bg-[var(--rule-2)] rounded overflow-hidden",
            children: n.jsx("div", {
                className: "h-full",
                style: {
                    width: "0%",
                    background: "var(--accent)"
                }
            })
        }), o]
    });
    const u = a > 0 ? Math.min(100, i / a * 100) : 100,
        d = Math.max(0, a - i),
        h = u >= 100 ? "var(--err)" : u >= 80 ? "var(--warn)" : "var(--ok)";
    return n.jsxs("div", {
        className: "text-[13px]",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between mb-1 tabular-nums",
            children: [n.jsxs("span", {
                className: "text-[var(--ink)]",
                children: [clientMoney(d), " 剩余"]
            }), n.jsxs("span", {
                className: "text-[var(--ink-3)]",
                children: ["/ ", clientMoney(a)]
            })]
        }), n.jsx("div", {
            className: "h-1.5 bg-[var(--rule-2)] rounded overflow-hidden",
            children: n.jsx("div", {
                className: "h-full",
                style: {
                    width: `${u}%`,
                    background: h
                }
            })
        }), n.jsxs("div", {
            className: "mt-0.5 text-[12px] text-[var(--ink-3)] tabular-nums",
            children: ["已用 ", clientMoney(i), " · ", u.toFixed(1), "%"]
        }), o]
    })
}

export function clientCreatedAt(e?: string) {
    return new Date(e as string).toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })
}

export function clientStatusLabel(e?: string) {
    return e === "active" ? n.jsx(ConsoleBadge, {
        tone: "ok",
        children: "启用"
    }) : e === "disabled" ? n.jsx(ConsoleBadge, {
        tone: "mute",
        children: "已禁用"
    }) : e === "pending" ? n.jsx(ConsoleBadge, {
        tone: "warn",
        children: "待审核"
    }) : e === "suspended" ? n.jsx(ConsoleBadge, {
        tone: "err",
        children: "已暂停"
    }) : n.jsx(ConsoleBadge, {
        tone: "mute",
        children: e
    })
}

export function ClientRowActions({
    client: e,
    isAdmin = false,
    statusBusy: t,
    onEdit: r,
    onToggleStatus: s,
    onRotate: i,
    onDelete: a
}: ClientRowActionsProps) {
    const o = e.status === "active" || (e.status === "disabled" && (isAdmin || e.disabled_by_owner === true)),
        u = e.status === "disabled";
    return n.jsxs("div", {
        className: "flex items-center gap-1.5 justify-end",
        children: [n.jsx(ConsoleButton, {
            size: "sm",
            variant: "default",
            onClick: () => r(e),
            disabled: t,
            children: "编辑"
        }), o && n.jsx(ConsoleButton, {
            size: "sm",
            variant: "default",
            onClick: () => s(e),
            disabled: t,
            children: t ? "处理中…" : u ? "启用" : "禁用"
        }), n.jsx(ConsoleButton, {
            size: "sm",
            variant: "default",
            onClick: () => i(e),
            disabled: t || e.status === "suspended" || u,
            children: "轮换 key"
        }), n.jsx(ConsoleButton, {
            size: "sm",
            variant: "danger",
            onClick: () => a(e),
            disabled: t,
            children: "删除"
        })]
    })
}

export function ClientTokenReveal({
    state: e,
    onClose: t
}: {state: ClientReveal | null; onClose(): void}) {
    const [r, s] = p.useState(!1);
    if (p.useEffect(() => {
            s(!1)
        }, [e]), !e) return null;
    const i = async () => {
        try {
            await copyClientToken(e.token as string), s(!0), setTimeout(() => s(!1), 1800)
        } catch {}
    };
    return n.jsxs(ConsoleModal, {
        open: !0,
        title: e.title,
        onClose: t,
        footer: n.jsx(ConsoleButton, {
            variant: "primary",
            onClick: t,
            children: "我已保存"
        }),
        children: [n.jsx("p", {
            className: "text-[13px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), n.jsxs("div", {
            className: "mt-4 relative bg-[var(--surface-2)] border border-[var(--rule)] p-3 rounded-2xl shadow-[var(--shadow-xs)]",
            children: [n.jsx("pre", {
                className: "font-mono text-[12px] text-[var(--ink)] break-all whitespace-pre-wrap leading-relaxed pr-14 select-all m-0",
                children: e.token
            }), n.jsx("button", {
                onClick: i,
                className: "absolute top-2 right-2 px-2 py-1 text-[12px] border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)] rounded",
                children: r ? "已复制" : "复制"
            })]
        }), n.jsx("p", {
            className: "mt-3 text-[12.5px] text-[var(--ink-3)]",
            children: "关闭后将无法再次查看此 Token，请立即保存。"
        })]
    })
}

export function ClientEditor({
    client: e,
    groups: t,
    groupsLoading = false,
    groupsLoaded = false,
    groupsError = "",
    onRetryGroups,
    onClose: r,
    onSaved: s
}: {client: ClientView | null; groups: GroupRecord[]; groupsLoading?: boolean; groupsLoaded?: boolean; groupsError?: string; onRetryGroups?(): void; onClose(): void; onSaved(message: string): void}) {
    const [i, a] = p.useState(""), [o, u] = p.useState("auto"), [d, h] = p.useState(""), [m, x] = p.useState("override"), [g, B] = p.useState("0"), [_, b] = p.useState("0"), [y, j] = p.useState("off"), [k, D] = p.useState(""), [O, N] = p.useState(!1), [S, E] = p.useState("");
    if (p.useEffect(() => {
            e && (a(e.name), u(e.group_id ?? "auto"), h(e.quota_usd === null || e.quota_usd === void 0 || e.quota_usd === "" ? "" : String(e.quota_usd)), B(String(Number(e.quota_5h_usd ?? 0))), b(String(Number(e.quota_7d_usd ?? 0))), j(e.ip_allowlist_mode ?? "off"), D((e.allowed_ips ?? []).join(`
`)), x("override"), E(""))
        }, [e]), !e) return null;
    const M = e.quota_usd === null || e.quota_usd === void 0 || e.quota_usd === "" ? null : Number(e.quota_usd),
        A = (K: string) => {
            x(K), E(""), h(K === "override" ? M === null ? "" : String(M) : "")
        },
        G = (() => {
            const K = d.trim();
            if (m === "override") {
                if (K === "") return {
                    value: null,
                    error: null
                };
                const $ = Number(K);
                return !Number.isFinite($) || $ < 0 ? {
                    value: null,
                    error: "额度必须为非负数,或留空表示无限"
                } : {
                    value: $,
                    error: null
                }
            }
            const P = K === "" ? 0 : Number(K);
            return !Number.isFinite(P) || P < 0 ? {
                value: null,
                error: "增减额度必须为非负数"
            } : M === null ? {
                value: null,
                error: "当前额度为无限,无法增加或减少,请改用「覆盖」"
            } : {
                value: m === "increase" ? M + P : Math.max(0, M - P),
                error: null
            }
        })(),
        R = async () => {
            if (groupsLoading || groupsError) return;
            const K: ClientPatch = {};
            if (i.trim() && i.trim() !== e.name && (K.name = i.trim()), o !== (e.group_id ?? "auto") && (K.group_id = o === "auto" ? null : o), G.error) {
                E(G.error);
                return
            }
            const P = M === null ? "" : String(M);
            (G.value === null ? "" : String(G.value)) !== P && (K.quota_usd = G.value);
            const $ = (ue: string, ye: string) => {
                    const Me = ue.trim(),
                        Re = Me === "" ? 0 : Number(Me);
                    return !Number.isFinite(Re) || Re < 0 ? (E(`${ye}必须为非负数,0 表示不限制`), null) : Re
                },
                Y = $(g, "5小时限额");
            if (Y === null) return;
            const V = Number(e.quota_5h_usd ?? 0);
            Y !== V && (K.quota_5h_usd = Y);
            const W = $(_, "周限额");
            if (W === null) return;
            const X = Number(e.quota_7d_usd ?? 0);
            W !== X && (K.quota_7d_usd = W);
            const L = parseClientIps(k),
                H = e.allowed_ips ?? [],
                re = e.ip_allowlist_mode ?? "off";
            if (y !== "off" && L.length === 0) {
                E("开启 IP 白名单前至少要添加一个 IP 或网段");
                return
            }
            if ((y !== re || L.join(`
`) !== H.join(`
`)) && (K.allowed_ips = L, K.ip_allowlist_mode = y), Object.keys(K).length === 0) {
                r();
                return
            }
            N(!0), E("");
            try {
                await clientResources.update(e.id, K), s("已保存"), r()
            } catch (ue) {
                E(ue instanceof Error ? ue.message : "保存失败")
            } finally {
                N(!1)
            }
        };
    return n.jsx(ConsoleModal, {
        open: !0,
        size: "lg",
        title: `编辑令牌 · ${e.name}`,
        onClose: r,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(ConsoleButton, {
                variant: "ghost",
                onClick: r,
                children: "取消"
            }), n.jsx(ConsoleButton, {
                variant: "primary",
                onClick: R,
                disabled: O || groupsLoading || !!groupsError,
                children: O ? "保存中…" : "保存"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4",
            children: [n.jsx(FieldLabel, {
                label: "名称",
                children: n.jsx(ConsoleInput, {
                    value: i,
                    onChange: (K: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => a(K.target.value),
                    placeholder: "my-macbook"
                })
            }), n.jsx(FieldLabel, {
                label: "调度组",
                hint: "决定请求落到哪个 OAuth 账号池,不同分组成本倍率不同",
                children: groupsLoading && !groupsLoaded ? <DataPanelSkeleton label="加载调度组" formFields={1} rows={0} /> : groupsError ? <LoadError message={groupsError} onRetry={onRetryGroups} compact /> : n.jsxs("select", {
                    value: o,
                    onChange: (K: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => u(K.target.value),
                    className: "w-full px-3 py-1.5 text-[14px] bg-[var(--surface)] border border-[var(--rule)] rounded text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]",
                    children: [n.jsx("option", {
                        value: "auto",
                        children: "自动 (调度器选最低倍率组)"
                    }), t.map(K => n.jsxs("option", {
                        value: K.id,
                        children: [K.name, " · ×", Number(K.cost_multiplier).toFixed(2), K.is_default ? " (默认)" : ""]
                    }, K.id))]
                })
            }), n.jsx(FieldLabel, {
                label: "额度上限 (USD)",
                hint: m === "override" ? "留空 = 无限;超出后请求立即返回 402" : m === "increase" ? "在当前额度基础上增加,留空 = 不变" : "在当前额度基础上减少,最低为 0,留空 = 不变",
                children: n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx(SegmentedControl, {
                        value: m,
                        onChange: A,
                        options: [{
                            value: "override",
                            label: "覆盖"
                        }, {
                            value: "increase",
                            label: "增加"
                        }, {
                            value: "decrease",
                            label: "减少"
                        }]
                    }), n.jsx(ConsoleInput, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: d,
                        onChange: (K: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => h(K.target.value),
                        placeholder: m === "override" ? "无限" : "0"
                    }), n.jsx("div", {
                        className: "text-[12.5px] text-[var(--ink-3)]",
                        children: G.error ? G.error : `当前 ${M===null?"无限":clientMoney(M)} → 变更后 ${G.value===null?"无限":clientMoney(G.value)}`
                    })]
                })
            }), n.jsxs("div", {
                className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                children: [n.jsx(FieldLabel, {
                    label: "5小时限额 (USD)",
                    hint: "0 = 不限制;按过去 5 小时滚动统计",
                    children: n.jsx(ConsoleInput, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: g,
                        onChange: (K: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => B(K.target.value),
                        placeholder: "0"
                    })
                }), n.jsx(FieldLabel, {
                    label: "周限额 (USD)",
                    hint: "0 = 不限制;按过去 7 天滚动统计",
                    children: n.jsx(ConsoleInput, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: _,
                        onChange: (K: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => b(K.target.value),
                        placeholder: "0"
                    })
                })]
            }), n.jsx(ClientIpEditor, {
                clientId: e.id,
                mode: y,
                text: k,
                onModeChange: (K: string) => {
                    j(K), E("")
                },
                onTextChange: (K: string) => {
                    D(K), E("")
                }
            }), S && n.jsx("div", {
                className: "text-[12.5px]",
                style: {
                    color: "var(--err)"
                },
                children: S
            })]
        })
    })
}

export function ClientIpEditor({
    clientId: e,
    mode: t,
    text: r,
    onModeChange: s,
    onTextChange: i
}: ClientIpEditorProps) {
    const [a, o] = p.useState<ClientIpResult | null>(null);
    const [reload, setReload] = p.useState(0);
    p.useEffect(() => {
        let y = !1; o(null);
        return clientResources.ips(e).then(j => {
            y || o({
                clientId: e,
                rows: Array.isArray(j == null ? void 0 : j.ips) ? j.ips! : [],
                error: ""
            })
        }).catch(j => {
            y || o({
                clientId: e,
                rows: [],
                error: j instanceof Error ? j.message : "加载失败"
            })
        }), () => {
            y = !0
        }
    }, [e, reload]);
    const u = (a == null ? void 0 : a.clientId) !== e,
        d = u ? [] : a!.rows,
        h = u ? "" : a!.error,
        m = p.useMemo(() => parseClientIps(r), [r]),
        x = p.useMemo(() => new Set(m.map(y => y.replace(/\/(32|128)$/, ""))), [m]),
        g = (y: ClientIp) => y.in_allowlist || x.has(y.ip),
        B = d.filter(y => !g(y)),
        _ = (y: string) => {
            const j = [...m, y];
            i(j.join(`
`))
        },
        b = () => {
            const y = [...m, ...B.map(j => j.ip)];
            i(y.join(`
`))
        };
    return n.jsx(FieldLabel, {
        label: "IP 白名单",
        hint: clientIpModeHints[t],
        children: n.jsxs("div", {
            className: "space-y-2",
            children: [n.jsx(SegmentedControl, {
                value: t,
                onChange: s,
                options: [{
                    value: "off",
                    label: "关闭"
                }, {
                    value: "monitor",
                    label: "观察"
                }, {
                    value: "enforce",
                    label: "强制"
                }]
            }), n.jsx("textarea", {
                rows: 4,
                value: r,
                onChange: (y: ChangeEvent<HTMLTextAreaElement>) => i(y.target.value),
                placeholder: `每行一个 IP 或网段，例如
47.85.5.52
47.79.0.0/16`,
                className: "w-full px-3 py-1.5 text-[13px] bg-[var(--surface)] border border-[var(--rule)] rounded text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
            }), n.jsxs("div", {
                className: "text-[12.5px] text-[var(--ink-3)]",
                children: ["共 ", m.length, " 项；支持 IPv4 / IPv6 和 CIDR 网段，最多 256 项。"]
            }), t === "enforce" && B.length > 0 && n.jsxs("div", {
                className: "text-[12.5px] leading-relaxed",
                style: {
                    color: "var(--warn)"
                },
                children: ["最近 30 天有 ", B.length, " 个调用 IP 不在名单内，保存后它们的请求会被拒绝。"]
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] rounded",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between px-3 py-2 border-b border-[var(--rule)]",
                    children: [n.jsx("span", {
                        className: "text-[13px] text-[var(--ink-2)]",
                        children: "最近 30 天的调用 IP"
                    }), B.length > 0 && n.jsxs("button", {
                        type: "button",
                        onClick: b,
                        className: "text-[12.5px] text-[var(--accent)] hover:underline",
                        children: ["全部加入（", B.length, "）"]
                    })]
                }), n.jsx("div", {
                    className: "max-h-[220px] overflow-auto",
                    children: u ? <DataPanelSkeleton label="加载调用 IP" columns={3} rows={3} /> : h ? <LoadError message={h} onRetry={() => setReload(value => value + 1)} compact /> : d.length === 0 ? n.jsx("div", {
                        className: "px-3 py-2 text-[13px] text-[var(--mute)]",
                        children: "暂无记录。网关约每 30 秒写入一次，升级后才开始统计。"
                    }) : n.jsxs("table", {
                        className: "w-full text-[13px]",
                        children: [n.jsx("thead", {
                            children: n.jsxs("tr", {
                                className: "text-left text-[12.5px] text-[var(--ink-3)]",
                                children: [n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal",
                                    children: "IP"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal",
                                    children: "最近使用"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal text-right",
                                    children: "请求"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal text-right",
                                    children: "拦截"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal"
                                })]
                            })
                        }), n.jsx("tbody", {
                            children: d.map(y => n.jsxs("tr", {
                                className: "border-t border-[var(--rule)]",
                                children: [n.jsx("td", {
                                    className: "px-3 py-1.5",
                                    children: y.ip
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-[var(--ink-2)]",
                                    children: clientIpLastSeen(y.last_seen_at)
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-right",
                                    children: y.request_count.toLocaleString()
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-right",
                                    title: "已拦截 / 观察模式下本应拦截",
                                    children: y.blocked_count > 0 || y.would_block_count > 0 ? `${y.blocked_count} / ${y.would_block_count}` : "—"
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 text-right",
                                    children: g(y) ? n.jsx(ConsoleBadge, {
                                        tone: "ok",
                                        children: "已在名单"
                                    }) : n.jsx("button", {
                                        type: "button",
                                        onClick: () => _(y.ip),
                                        className: "text-[12.5px] text-[var(--accent)] hover:underline",
                                        children: "加入"
                                    })
                                })]
                            }, y.ip))
                        })]
                    })
                })]
            })]
        })
    })
}

export function ClientRollingQuota({
    label: e,
    value: t
}: {label?: ReactNode; value?: unknown}) {
    const r = Number(t ?? 0);
    return n.jsxs("div", {
        className: "flex items-center justify-between gap-3 text-[12px] text-[var(--ink-3)] tabular-nums",
        children: [n.jsx("span", {
            children: e
        }), n.jsx("span", {
            children: Number.isFinite(r) && r > 0 ? clientMoney(r) : "不限制"
        })]
    })
}

export function clientMoney(e: unknown, t = 4) {
    const r = Number(e ?? 0);
    return Number.isFinite(r) ? `$${r.toFixed(t)}` : "$0.0000"
}

export function parseClientIps(e: string) {
    const t = new Set,
        r = [];
    for (const s of e.split(/[\s,，;；]+/)) {
        const i = s.trim();
        !i || t.has(i) || (t.add(i), r.push(i))
    }
    return r
}

export async function copyClientToken(e: string, t: ClipboardEnvironment = globalThis) {
    var i;
    const r = (i = t.navigator) == null ? void 0 : i.clipboard,
        s = r == null ? void 0 : r.writeText;
    if (s) try {
        await s.call(r, e);
        return
    } catch {}
    copyClientTokenFallback(e, t.document)
}

export function copyClientTokenFallback(e: string, t?: Document) {
    var s, i, a;
    if (!(t != null && t.body) || !t.execCommand) throw new Error("当前浏览器不支持复制，请手动选择文本复制");
    const r = t.createElement("textarea");
    r.value = e, (s = r.setAttribute) == null || s.call(r, "readonly", ""), r.style && (r.style.position = "fixed", r.style.left = "-9999px", r.style.top = "0"), t.body.appendChild(r);
    try {
        if ((i = r.focus) == null || i.call(r), r.select(), (a = r.setSelectionRange) == null || a.call(r, 0, e.length), !t.execCommand("copy")) throw new Error("复制失败，请手动选择文本复制")
    } finally {
        t.body.removeChild(r)
    }
}

export function clientIpLastSeen(e?: string | null) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "—"
}

export const clientIpModeHints: Record<string, string> = {
    off: "不检查调用方 IP。",
    monitor: "只记录、不拦截：名单外的 IP 照常放行，但会计入「本应拦截」，适合先观察几天。",
    enforce: "名单外的 IP 一律拒绝（返回 403 并说明原因）。"
};
