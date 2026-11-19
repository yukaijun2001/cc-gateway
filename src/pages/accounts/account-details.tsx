import type { AccountDisguiseStatus, DisguiseTemplate } from './account-detail-panels-types.ts';
import { DataPanelSkeleton, LoadError, Skeleton, SkeletonRegion, SkeletonText } from '../../components/skeleton.tsx';
import * as p from 'react';
import { Fragment } from 'react';
import { AccountModelsPanel } from './account-models-panel.tsx';
import { useAccountReportUpdates, useConsoleIdentityRevision } from '../../api/use-account-report-updates.ts';
import { AccountReportStatus } from './account-report-status.tsx';
import { AccountPolicyBinding } from './account-policy-binding.tsx';
import { RequestLogError } from '../admin-logs/request-log-error.tsx';
import { copyClientToken } from '../clients/clients.tsx';
import { ApiError } from '../../api/client.ts';
import { AccountDetailPreview, accountDetailScope } from './account-detail-preview.tsx';
import { oauthAccountsResources, outboundProxiesResources, disguiseTemplatesResources } from '../../api/extended-resources.ts';
import { useAuth as Or, hideAccountPolicy as yd, viewAccountPolicy as f9, requestJson as Q } from '../../store/preserved-console.ts';
import { isVendor as si, canViewAccountPolicy as m4, canEditAccountPolicy as p4, isPlatformAdministrator as yl, isAccountPolicyHidden as jk, isAccountPolicyHiddenError as UB, isAccountPolicyReadOnlyError as V9 } from '../../permissions/console-access.ts';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleBadge, ConsoleInput, ConsoleSelect, FieldLabel, ConsoleTable } from '../../components/console-controls.tsx';
import { ConsoleDrawer } from '../../components/console-overlays.tsx';
import { AccountAvatar, AccountUsageSummary } from './account-components.tsx';
import { accountBackend as Gi, accountBackendLabel as Cd, accountPlanLabel as hd, accountTypeLabel as ux, accountFableUsage as Pk, accountLastUsed as fo, accountTimestamp as Zp, accountDuration as Lk } from './account-helpers.ts';
import { accountFableAccess as H4, accountResetLabel as fd, accountFableWindowLabel as U4, accountUsagePercent as vu, accountWindowColors as ml } from './account-display-helpers.ts';
import type { AccountDetailsData, AccountFailureHistory, DetailNotice, DetailProxy, SessionSlotsData, RefreshAccountResult, ReauthorizedAccountResult, AccountDetailsProps, DetailTabProps, AccountDetailsDependencies, DetailColumns, DetailError } from './account-details-types.ts';
import type { AccountSubscription } from './account-types.ts';
import type { JsonObject } from '../../api/resource-transport.ts';
const DetailTable = ConsoleTable<DetailError>;
export function createAccountDetails(dependencies: AccountDetailsDependencies) {
  const { Components, W4, Qr, La, HZ, zZ, fj, zV, UV, UZ, VF, bV, hT, At, dT, IZ, uT, $Z, FZ, Ed } = dependencies;
function ScopedAccountDetails({
    accountId: e,
    readOnly: t = !1,
    groups: r,
    open: s,
    onClose: i,
    onChange: a,
    canSwitchBackend: o,
    groupSelectionRequired: u,
    initialSnapshot
}: AccountDetailsProps) {
    var Xt, Cr, Qt, se, st, yt, pr, os, Tr, Qn, Ur, zr, Jt, er, Rt, pn;
    const [storedDetail, B] = p.useState<AccountDetailsData | null>(null);
    const g = storedDetail?.account.id === e ? storedDetail : null;
    const d = Or(Be => Be.user),
        h = si(d),
        m = m4(d),
        x = m && p4(d),
        [_, b] = p.useState(0),
        y = W4(e ? [e] : [], "", s && !!e && (g == null ? void 0 : g.account.id) === e, _, g?.model_usage ? { key: `:${e}`, value: g.model_usage } : undefined),
        [j, k] = p.useState(!1),
        [D, O] = p.useState<string | null>(null),
        [N, S] = p.useState<DetailNotice | null>(null),
        [E, M] = p.useState(!1),
        [clearingError, setClearingError] = p.useState(false),
        [clearingFailureHistory, setClearingFailureHistory] = p.useState(false),
        [A, z] = p.useState<{id: string;name: string;status: string} | null>(null),
        [G, R] = p.useState(!1),
        [K, P] = p.useState(!1),
        [I, $] = p.useState<string[]>([]),
        [Y, V] = p.useState(Qr),
        [W, X] = p.useState(Qr),
        [L, H] = p.useState("slots"),
        [re, ue] = p.useState(La),
        [ye, Me] = p.useState(La),
        [Re, We] = p.useState(""),
        [_e, Te] = p.useState(""),
        [De, Z] = p.useState(""),
        [le, Ue] = p.useState(""),
        [Ze, $e] = p.useState<DetailProxy[]>([]),
        [Qe, Ct] = p.useState<SessionSlotsData | null>(null),
        [ve, dt] = p.useState<AccountDisguiseStatus | null>(null),
        [Ut, ct] = p.useState<DisguiseTemplate[] | null>(null);
    const identityRevision = useConsoleIdentityRevision();
    const [previewDenied, setPreviewDenied] = p.useState(false);
    const preview = !g && s && !previewDenied && initialSnapshot?.account.id === e && !!d?.id
      && initialSnapshot.actorId === d.id && initialSnapshot.identityRevision === identityRevision
      && initialSnapshot.scopeKey === accountDetailScope(d, identityRevision) ? initialSnapshot : null;
    const [disguiseError, setDisguiseError] = p.useState<string | null>(null);
    const [disguiseRevision, setDisguiseRevision] = p.useState(0);
    const [slotsError, setSlotsError] = p.useState<string | null>(null);
    const [slotsRevision, setSlotsRevision] = p.useState(0);
    const [failureHistory, setFailureHistory] = p.useState<AccountFailureHistory | null>(null);
    const [failureHistoryLoading, setFailureHistoryLoading] = p.useState(false);
    const [failureHistoryError, setFailureHistoryError] = p.useState<string | null>(null);
    const [failureHistoryRevision, setFailureHistoryRevision] = p.useState(0);
    const failureHistoryRequest = p.useRef<AbortController | null>(null);
    const [proxyLoading, setProxyLoading] = p.useState(false);
    const [proxyError, setProxyError] = p.useState<string | null>(null);
    const [proxyLoadedKey, setProxyLoadedKey] = p.useState('');
    const proxyReadKey = p.useRef('');
    const [proxyRevision, setProxyRevision] = p.useState(0);
    p.useEffect(() => {
        if (!N) return;
        const Be = window.setTimeout(() => S(null), 6e3);
        return () => window.clearTimeout(Be)
    }, [N]);
    const detailRequest = p.useRef<AbortController | null>(null);
    const reportRequest = p.useRef<AbortController | null>(null);
    const mt = p.useCallback(async () => {
        if (e) {
            reportRequest.current?.abort();
            detailRequest.current?.abort();
            const controller = new AbortController();
            detailRequest.current = controller;
            k(!0), O(null);
            try {
                const Be = await oauthAccountsResources.get<AccountDetailsData>(e, controller.signal, { includeFailureHistory: false });
                if (controller.signal.aborted) return;
                jk(Be) && yd(), B(Be);
                const pt = Array.isArray(Be.account.group_ids) ? Be.account.group_ids.filter(lr => typeof lr == "string" && lr.length > 0) : Be.account.group_id ? [Be.account.group_id] : [];
                $(pt);
                const Et = HZ(Be.account);
                V(Et), X(Et);
                const gt = zZ(Be.account.auth_kind ?? "oauth", Be.account.options);
                ue(gt), Me(gt);
                const ne = Be.account.outbound_proxy_id ?? "";
                We(ne), Te(ne);
                const je = Be.account.docker_machine_auth_code ?? "";
                Z(je), Ue(je);

            } catch (Be) {
                if (!controller.signal.aborted) {
                    if (Be instanceof ApiError && [401, 403, 404].includes(Be.status)) { setPreviewDenied(true); B(null); }
                    O(Be instanceof Error ? Be.message : "Failed to load account");
                }
            } finally {
                if (!controller.signal.aborted) k(!1)
                if (detailRequest.current === controller) detailRequest.current = null;
            }
        }
    }, [e]);
    p.useLayoutEffect(() => {
        if (z(null), !s || !e) {
            B(null), Ct(null), dt(null), ct(null);
            return
        }
        B(null); Ct(null); dt(null); ct(null); setDisguiseError(null); setSlotsError(null);
        setFailureHistory(null); setFailureHistoryError(null); setProxyLoadedKey(''); proxyReadKey.current = ''; setProxyError(null); $e([]);
        void mt();
        return () => { detailRequest.current?.abort(); reportRequest.current?.abort(); };
    }, [s, e, mt]), p.useEffect(() => {
        if (!(!s || !e)) {
            if (!o && L === "runtime") {
                H("policy");
                return
            }
            if ((g == null ? void 0 : g.account.provider) === "openai" && (L === "slots" || L === "disguise")) {
                H("policy");
                return
            }
        }
    }, [L, s, e, Qe, ve, Ut, g == null ? void 0 : g.account.provider, g == null ? void 0 : g.account.inference_backend, o]);
    useAccountReportUpdates(`${d?.id ?? ''}:${e ?? ''}`, s && !!e && !!d?.id, async () => {
        if (!e || !g || E || detailRequest.current || reportRequest.current) return;
        const controller = new AbortController();
        reportRequest.current = controller;
        try {
            const value = await oauthAccountsResources.get<AccountDetailsData>(e, controller.signal, { includeFailureHistory: false });
            if (controller.signal.aborted) return;
            if (jk(value)) yd();
            B(previous => previous?.account.id === e ? {
                ...previous,
                stats: value.stats, cost_windows: value.cost_windows, model_usage: value.model_usage, skip_log: value.skip_log,
                report_generated_at: value.report_generated_at, report_stale: value.report_stale, report_refreshing: value.report_refreshing,
                // Live status is independent from the draft policy, groups,
                // proxy and runtime settings currently being edited.
                account: { ...previous.account, stats: value.account.stats,
                    req_24h: value.account.req_24h, ok_24h: value.account.ok_24h, limited_24h: value.account.limited_24h,
                    last_used_at: value.account.last_used_at, last_error: value.account.last_error,
                    status: value.account.status, health_status: value.account.health_status,
                    recovery_state: value.account.recovery_state, next_recovery_at: value.account.next_recovery_at,
                    recovery_attempts: value.account.recovery_attempts, subscription_info: value.account.subscription_info,
                    proxy_block_reason: value.account.proxy_block_reason,
                },
            } : previous);
        } catch { /* Keep the visible report and all unsaved edits on reconnect. */ }
        finally { if (reportRequest.current === controller) reportRequest.current = null; }
    });
    p.useEffect(() => {
        if (!s || !e || t || L !== 'disguise' || g?.account.id !== e || g.account.provider === 'openai' || ve !== null) return;
        const controller = new AbortController();
        setDisguiseError(null);
        void oauthAccountsResources.listByIdDisguiseStatus<AccountDisguiseStatus>(e, controller.signal)
            .then(status => { if (!controller.signal.aborted) dt(status); })
            .catch(cause => { if (!controller.signal.aborted) setDisguiseError(cause instanceof Error ? cause.message : '账号伪装配置加载失败'); });
        return () => controller.abort();
    }, [s, e, t, L, g?.account.id, g?.account.provider, ve, disguiseRevision]);
    p.useEffect(() => {
        if (!s || !e || t || L !== 'disguise' || g?.account.id !== e || g.account.provider === 'openai' || Ut !== null) return;
        const controller = new AbortController();
        setDisguiseError(null);
        void disguiseTemplatesResources.list<{items?: DisguiseTemplate[]}>(controller.signal)
            .then(templates => { if (!controller.signal.aborted) ct(templates.items ?? []); })
            .catch(cause => { if (!controller.signal.aborted) setDisguiseError(cause instanceof Error ? cause.message : '可绑定模板加载失败'); });
        return () => controller.abort();
    }, [s, e, t, L, g?.account.id, g?.account.provider, Ut, disguiseRevision]);
    p.useEffect(() => {
        if (!s || !e || t || L !== "slots" || g?.account.id !== e || g.account.provider === "openai") return;
        let disposed = false;
        const controller = new AbortController();
        let timer: number | undefined;
        setSlotsError(null);
        const refresh = async () => {
            try {
                const value = await oauthAccountsResources.listByIdSessionSlots<SessionSlotsData>(e, controller.signal);
                if (!disposed) { Ct({ ...value, history: value.history ?? [] }); setSlotsError(null); }
            } catch (cause) {
                if (!disposed) setSlotsError(cause instanceof Error ? cause.message : '会话槽位加载失败');
            } finally {
                if (!disposed) timer = window.setTimeout(() => void refresh(), 5000);
            }
        };
        void refresh();
        return () => { disposed = true; controller.abort(); if (timer !== undefined) window.clearTimeout(timer); };
    }, [L, s, e, t, g?.account.id, g?.account.provider, slotsRevision]);
    p.useEffect(() => {
        if (!s || !e || t || L !== 'errors' || g?.account.id !== e || !g.failure_history_deferred || failureHistory) return;
        failureHistoryRequest.current?.abort();
        const controller = new AbortController(); failureHistoryRequest.current = controller;
        setFailureHistoryLoading(true); setFailureHistoryError(null);
        void oauthAccountsResources.failureHistory<AccountFailureHistory>(e, controller.signal)
            .then(value => { if (!controller.signal.aborted) setFailureHistory(value); })
            .catch(cause => { if (!controller.signal.aborted) setFailureHistoryError(cause instanceof Error ? cause.message : '失败历史加载失败'); })
            .finally(() => { if (!controller.signal.aborted) setFailureHistoryLoading(false); });
        return () => controller.abort();
    }, [s, e, t, L, g?.account.id, g?.failure_history_deferred, failureHistory, failureHistoryRevision]);
    // Editing choices must not block first paint of account details.
    p.useEffect(() => {
        if (!s || !e || t || L !== "policy" || g?.account.id !== e) return;
        const controller = new AbortController();
        const backend = Gi(g.account.inference_backend);
        const key = `${e}:${backend}:${g.account.outbound_proxy_id ?? ''}`;
        const readKey = `${key}:${proxyRevision}`;
        if (proxyReadKey.current === readKey) return;
        const query = new URLSearchParams({ limit: "1000", available_for_binding: "1", inference_backend: backend });
        if (g.account.outbound_proxy_id) query.set("include_proxy_id", g.account.outbound_proxy_id);
        setProxyLoading(true); setProxyError(null);
        void outboundProxiesResources.listValue<{proxies?: DetailProxy[]}>(query.toString(), controller.signal)
            .then(value => { if (!controller.signal.aborted) { $e(fj(value.proxies ?? [], backend)); setProxyLoadedKey(key); proxyReadKey.current = readKey; } })
            .catch(cause => { if (!controller.signal.aborted) setProxyError(cause instanceof Error ? cause.message : '代理选项加载失败'); })
            .finally(() => { if (!controller.signal.aborted) setProxyLoading(false); });
        return () => controller.abort();
    }, [s, e, t, L, g?.account.id, g?.account.inference_backend, g?.account.outbound_proxy_id, proxyRevision]);
    async function q() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                const Be = g.account.status === "active" ? "disabled" : "active";
                await oauthAccountsResources.update(g.account.id, {
                        status: Be
                    }), await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: Be === "active" ? "账号已启用" : "账号已停用"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to update status";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `更新账号状态失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function pe(Be: boolean) {
        var pt, Et, gt;
        if (!(!g || E)) {
            R(!1), M(!0), S(null);
            try {
                const ne = await oauthAccountsResources.refresh<RefreshAccountResult>(g.account.id, {
                        force: Be
                    });
                await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: g.account.oauth_credential_kind === "session_access" ? `${ne.validity_extended===!1?"SI 凭据已更新，有效期未延长":"SI 续期成功"}：${((pt=ne.access_token)==null?void 0:pt.masked)??"-"}${ne.expires_at?`，到期时间 ${new Date(ne.expires_at).toLocaleString()}`:""}` : `Token ${ne.force_refresh?"强制":"普通"}刷新成功${ne.reused_db_token?"（复用了数据库中的有效 token）":""}：access_token ${((Et=ne.access_token)==null?void 0:Et.masked)??"-"}（${hT(ne.access_token)}）；refresh_token ${((gt=ne.refresh_token)==null?void 0:gt.masked)??"-"}（${hT(ne.refresh_token)}）`
                })
            } catch (ne) {
                const je = ne instanceof Error ? ne.message : "Failed to refresh token";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `Token 重置失败：${je}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function ke(Be: ReauthorizedAccountResult) {
        P(!1), M(!0), S(null);
        try {
            await mt(), a(), S({
                scope: "account-actions",
                tone: "ok",
                message: Be.oauth_flow === "si_token" ? `${Be.credential_changed?"SI 凭据已原位更新":"SI 验证通过，当前凭据未变化"}；账号配置、历史、启停及冷却状态均已保留${Be.usage_fetched?"，官方用量已更新":""}。` : `账号授权已原位更新${Be.account.status==="disabled"?"，账号仍保持停用":"并恢复启用"}（Token rev ${Be.account.token_revision}）；账号配置与 7d / 30d 历史均已保留。`
            })
        } finally {
            M(!1)
        }
    }
    async function wt() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                const Be = await oauthAccountsResources.pullIdentity<{subscription_info?: AccountSubscription | null}>(g.account.id);
                await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: `识别结果：${hd(Be.subscription_info)}`
                })
            } catch (Be) {
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `套餐识别失败：${Be instanceof Error?Be.message:"请稍后重试"}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function kt() {
        if (!(!g || E)) {
            M(!0), O(null), S(null);
            try {
                const Be = await oauthAccountsResources.refreshUsage<{access_token_masked?: string}>(g.account.id);
                await mt(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: `用量刷新成功：已使用 access_token ${Be.access_token_masked} 调用 usage 接口`
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to refresh usage";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `用量刷新失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function it() {
        if (!(!g || E)) {
            const accountId = g.account.id;
            M(!0), setClearingError(true), S(null);
            try {
                const cleared = await oauthAccountsResources.clearError(accountId);
                if (!cleared.ok) throw new Error("服务端未确认清除成功，请重试");
                // Stop an older detail read from restoring the pre-clear snapshot.
                detailRequest.current?.abort();
                B(current => current?.account.id === accountId ? {
                    ...current,
                    account: { ...current.account, last_error: null }
                } : current);
                S({
                    scope: "account-actions",
                    tone: "ok",
                    message: "最近错误已清除，历史请求记录保留"
                });
                await mt();
                a();
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to clear error";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `清除错误状态失败：${pt}`
                })
            } finally {
                M(!1), setClearingError(false)
            }
        }
    }

    async function clearFailureHistory() {
        if (!g || E || t || !(yl(d) || h) || g.account.can_manage === false) return;
        const accountId = g.account.id;
        if (!await At.confirm(`清空「${g.account.name}」的全部失败历史展示？完整请求日志、计费和用量将保留；后续新失败仍会显示。`, {
            danger: true, title: '清空失败历史', okLabel: '确认清空', cancelLabel: '取消'
        })) return;
        M(true); setClearingFailureHistory(true); S(null);
        try {
            const result = await oauthAccountsResources.clearFailureHistory(accountId);
            if (!result.ok) throw new Error('服务端未确认清空成功，请重试');
            detailRequest.current?.abort();
            B(current => current?.account.id === accountId ? { ...current, recent_errors: [], recent_errors_has_more: false } : current);
            failureHistoryRequest.current?.abort(); setFailureHistory(null); setFailureHistoryRevision(value => value + 1);
            S({ scope: 'failure-history', tone: 'ok', message: `已清空 ${result.cleared} 条失败历史展示，完整请求日志和计费用量已保留。` });
        } catch (cause) {
            S({ scope: 'failure-history', tone: 'err', message: `清空失败历史失败：${cause instanceof Error ? cause.message : String(cause)}` });
        } finally { M(false); setClearingFailureHistory(false); }
    }

    function Cn() {
        if (!g || g.account.id !== e || E) return;
        const {
            id: Be,
            name: pt,
            status: Et
        } = g.account;
        z({
            id: Be,
            name: pt,
            status: Et
        })
    }
    async function xt(Be: boolean) {
        if (!(!A || A.id !== e || E)) {
            M(!0), S(null);
            try {
                await VF(Q, {
                    mode: "single",
                    ids: [A.id]
                }, Be), z(null), a(), i()
            } catch (pt) {
                const Et = pt instanceof Error ? pt.message : "Failed to archive account";
                throw new Error(`归档账号失败：${Et}`)
            } finally {
                M(!1)
            }
        }
    }
    async function purgeDisabledAccount() {
        if (!g || g.account.id !== e || E || !yl(d) || g.account.status !== "disabled") return;
        const name = g.account.name || g.account.email || g.account.id;
        if (!await At.confirm(`永久删除已停用账号「${name}」？删除后账号、凭据和池内记录都无法恢复。`, {
            title: "二次确认删除",
            okLabel: "确认永久删除",
            cancelLabel: "取消",
            danger: true
        })) return;
        M(true), S(null);
        try {
            await oauthAccountsResources.purge(g.account.id);
            a(), i();
        } catch (pt) {
            const Et = pt instanceof Error ? pt.message : "Failed to delete account";
            S({ scope: "account-actions", tone: "err", message: `永久删除失败：${Et}` });
        } finally {
            M(false);
        }
    }

    function Hr(Be: string) {
        $(pt => pt.includes(Be) ? pt.filter(Et => Et !== Be) : [...pt, Be])
    }
    async function ht() {
        if (!(!g || E)) {
            if (u && I.length === 0) {
                S({
                    scope: "groups",
                    tone: "err",
                    message: "账号至少需要绑定一个分组"
                });
                return
            }
            M(!0), S(null);
            try {
                await oauthAccountsResources.update(g.account.id, {
                        group_ids: I,
                        group_id: I[0] ?? null
                    }), await mt(), a(), S({
                    scope: "groups",
                    tone: "ok",
                    message: "账号分组已保存"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to assign groups";
                S({
                    scope: "groups",
                    tone: "err",
                    message: `保存账号分组失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function zt() {
        if (!(!g || E)) {
            if (proxyLoading || proxyError) return;
            M(!0), S(null);
            try {
                const Be = h ? bV({
                    policy: Y,
                    outboundProxyId: Re,
                    policyVisible: x
                }) : {
                    ...Y,
                    options: re,
                    outbound_proxy_id: Re || null
                };
                await oauthAccountsResources.update(g.account.id, Be), await mt(), a(), S({
                    scope: "policy",
                    tone: "ok",
                    message: x ? "账号策略已保存" : "出口代理已保存"
                })
            } catch (Be) {
                UB(Be as {code?: unknown} | null) && yd(), V9(Be as {code?: unknown} | null) && f9();
                const pt = Be instanceof Error ? Be.message : "Failed to save policy";
                S({
                    scope: "policy",
                    tone: "err",
                    message: `保存${x?"账号策略":"出口代理"}失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function Wt() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                await oauthAccountsResources.update(g.account.id, {
                        docker_machine_auth_code: De.trim().toUpperCase() || null
                    }), await mt(), a(), S({
                    scope: "machine-code",
                    tone: "ok",
                    message: "Docker 机器码已保存"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to save machine code";
                S({
                    scope: "machine-code",
                    tone: "err",
                    message: `保存 Docker 机器码失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function Ne(Be: string) {
        if (!g || E) return;
        const pt = Be === "docker" ? `切换到 Docker 内置运行时?

· 网关会为该账号启动 claude-inject 容器
· 当前出口代理将被清空,需重新选择 docker 代理
· max_sessions 将作为容器会话数上限` : `切回 Native 原生运行?

· 该账号的 claude-inject 容器将被移除
· 已绑定的机器码与 docker 出口代理将被清空`;
        if (await At.confirm(pt, {
                danger: Be === "native"
            })) {
            M(!0), S(null);
            try {
                await oauthAccountsResources.setInferenceBackend(g.account.id, {
                        inference_backend: Be
                    }), await mt(), a(), S({
                    scope: "runtime-backend",
                    tone: "ok",
                    message: `已切换到 ${Cd(Be)}`
                })
            } catch (Et) {
                const gt = Et instanceof Error ? Et.message : "Failed to switch inference backend";
                S({
                    scope: "runtime-backend",
                    tone: "err",
                    message: `切换推理运行模式失败：${gt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function rt() {
        if (!(!g || E) && await At.confirm("解除模板绑定？下次请求会重新学习", {
                danger: !1
            })) {
            M(!0), S(null);
            try {
                await oauthAccountsResources.removeDisguiseTemplate(g.account.id), dt(null), H("disguise"), S({
                    scope: "disguise",
                    tone: "ok",
                    message: "CC 伪装模板绑定已解除"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to clear disguise";
                S({
                    scope: "disguise",
                    tone: "err",
                    message: `解除 CC 伪装模板失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function jt(Be: string | null) {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                await oauthAccountsResources.setTemplate(g.account.id, {
                        template_id: Be
                    }), dt(null), H("disguise"), a(), S({
                    scope: "disguise",
                    tone: "ok",
                    message: "CC 伪装模板绑定成功"
                })
            } catch (pt) {
                const Et = pt instanceof Error ? pt.message : "Failed to bind template";
                S({
                    scope: "disguise",
                    tone: "err",
                    message: `绑定 CC 伪装模板失败：${Et}`
                })
            } finally {
                M(!1)
            }
        }
    }
    const Yt = p.useMemo(() => g ? Array.isArray(g.account.group_ids) && g.account.group_ids.length > 0 ? g.account.group_ids : g.account.group_id ? [g.account.group_id] : [] : [], [g]),
        Bt = p.useMemo(() => {
            if (I.length !== Yt.length) return !0;
            const Be = [...I].sort(),
                pt = [...Yt].sort();
            return Be.some((Et, gt) => Et !== pt[gt])
        }, [I, Yt]),
        at = p.useMemo(() => !UZ(Y, W) || Re !== _e || !h && JSON.stringify(re) !== JSON.stringify(ye), [Y, W, Re, _e, re, ye, h]),
        Yr = De !== le,
        Tt = p.useMemo(() => {
            const Be = Gi(g == null ? void 0 : g.account.inference_backend);
            const key = g ? `${g.account.id}:${Be}:${g.account.outbound_proxy_id ?? ''}` : '';
            return zV(fj(proxyLoadedKey === key ? Ze : [], Be), g ? UV(g.account, Be) : null)
        }, [Ze, g, proxyLoadedKey]),
        mr = p.useMemo(() => {
            var pt;
            if (!g) return null;
            const Be = g.account.canonical_identity;
            if (!Be) return null;
            if (typeof Be == "string") try {
                return ((pt = JSON.parse(Be)) == null ? void 0 : pt.email) ?? null
            } catch {
                return null
            }
            return (Be == null ? void 0 : Be.email) ?? null
        }, [g]),
        Nt = p.useMemo(() => Pk(g == null ? void 0 : g.stats.claude_utilization), [g == null ? void 0 : g.stats.claude_utilization]),
        Xn = H4(g == null ? void 0 : g.stats, g == null ? void 0 : g.account.subscription_info) ?? (Nt != null && Nt.is_active && Nt.resets_at ? fd(Nt.resets_at) : U4(Nt)),
        Fr: DetailColumns = [{
            key: "when",
            header: "时间",
            render: Be => <span className={"text-[12.5px] text-[var(--ink-2)]"}>{new Date(Be.created_at).toLocaleString()}</span>
        }, {
            key: "model",
            header: "模型",
            render: Be => <span className={"font-mono text-[12px]"}>{Be.request_model ?? "-"}</span>
        }, {
            key: "status",
            header: "状态",
            render: Be => {
                if (Be.response_status === 499 || Be.stream_terminal_state === 'client_cancelled') return <ConsoleBadge tone="warn">调用方断开</ConsoleBadge>;
                if (['failed', 'upstream_error', 'adapter_error', 'incomplete'].includes(Be.stream_terminal_state ?? '')) return <ConsoleBadge tone="err">流失败{Be.response_status ? ` (${Be.response_status})` : ''}</ConsoleBadge>;
                const pt = Be.response_status ?? 0,
                    Et = pt >= 500 ? "err" : pt >= 400 ? "warn" : "mute";
                return <ConsoleBadge tone={Et}>{pt || "-"}</ConsoleBadge>
            }
        }, {
            key: "reason",
            header: "原因",
            render: Be => <div className="space-y-1 text-[12.5px]">
                <RequestLogError message={Be.reason || Be.error_message || Be.block_reason || `HTTP ${Be.response_status ?? '-'}：历史记录未保存详细原因`} copyText={copyClientToken} />
                {Be.failure_history_source === 'usage_records' && <span className="block text-[12px] text-[var(--ink-3)]">历史用量记录（原始请求日志未保留）</span>}
                {Be.block_source && <span className="text-[12px] text-[var(--ink-3)]">{({ gw: '网关', up: '上游', client: '调用方' } as Record<string, string>)[Be.block_source] ?? Be.block_source}</span>}
            </div>
        }],
        on = g ? g.account.name : "账号详情",
        br = (g == null ? void 0 : g.account.provider) === "openai",
        cr = Gi(g == null ? void 0 : g.account.inference_backend),
        gr = cr === "docker",
        Zt = br && (g == null ? void 0 : g.account.auth_kind) === "api_key",
        En = br && (g == null ? void 0 : g.account.auth_kind) === "oauth",
        Ar = (g == null ? void 0 : g.account.auth_kind) === "oauth",
        vr = (g == null ? void 0 : g.account.oauth_credential_kind) === "long_lived_access",
        kr = (g == null ? void 0 : g.account.oauth_credential_kind) === "session_access",
        mn = g != null && g.stats.openai_codex_usage ? "暂未提供" : "暂无用量数据";
    const history = g?.failure_history_deferred ? failureHistory : g;
    const historyRows = history?.recent_errors ?? [];
    const historyPending = !!g?.failure_history_deferred && !failureHistory && !failureHistoryError;
    const proxyKey = g ? `${g.account.id}:${cr}:${g.account.outbound_proxy_id ?? ''}` : '';
    const proxyPending = proxyLoadedKey !== proxyKey && !proxyError;
    if (preview) return <ConsoleDrawer open={s} title={preview.account.name} onClose={i} width={680}>
        {D && <LoadError title="账号详情加载失败" message={D} onRetry={() => void mt()} retrying={j} />}
        <AccountDetailPreview snapshot={preview} />
    </ConsoleDrawer>;
    return t ? <ConsoleDrawer open={s} title={on} onClose={i} width={680}>{<p className={"mb-4 text-[13px] text-[var(--ink-3)]"}>{"只读查看；修改由账号归属人操作。"}</p>}{!g && !D && <AccountDetailsSkeleton />}{!g && D && <LoadError title={"账号详情加载失败"} message={D} onRetry={() => void mt()} retrying={j} />}{g && D && <p role={"alert"}>{D}</p>}{g && <div className={"space-y-5"}>{<AccountReportStatus report={g} />}{<section className={"grid grid-cols-3 gap-4"}>{<Components.Oh label={"状态"} value={uT(g.account.status)} />}{<Components.Oh label={"今日请求"} value={g.stats.daily_req.toLocaleString()} />}{<Components.Oh label={"今日费用"} value={`$${g.stats.daily_cost.toFixed(2)}`} />}</section>}{g.cost_windows && <Components.fT cw={g.cost_windows} />}{<section aria-label={"该账号已消耗金额"}>{<h3 className={"mb-2 text-[13px]"}>{"该账号已消耗金额"}</h3>}{<AccountUsageSummary usage={y == null ? void 0 : y.accounts[e!]} generatedAt={y == null ? void 0 : y.generated_at} loading={y.loading} error={y.error} message={y.message} scopeLabel={"当前账号"} onRefresh={() => b(Be => Be + 1)} />}</section>}</div>}</ConsoleDrawer> : <ConsoleDrawer open={s} title={on} onClose={i} width={680}>{!g && !D && <AccountDetailsSkeleton />}{!j && !g && D && <LoadError title={"账号详情加载失败"} message={D} onRetry={() => void mt()} />}{g && <div className={"space-y-5"}>{<AccountReportStatus report={g} />}{<section className={"flex items-start gap-3"}>{<AccountAvatar name={g.account.name} type={g.account.account_type} size={44} />}{<div className={"flex-1 min-w-0"}>{<div className={"flex items-center gap-2 flex-wrap"}>{<span className={"text-[17px] font-semibold text-[var(--ink)] truncate"}>{g.account.name}</span>}{<ConsoleBadge tone={IZ(g.account.status)}>{uT(g.account.status)}</ConsoleBadge>}{(g.account.provider !== "openai" && g.account.auth_kind !== "api_key" ? hd(g.account.subscription_info) : ux(g.account.account_type)) && <ConsoleBadge tone={"mute"}>{g.account.provider !== "openai" && g.account.auth_kind !== "api_key" ? hd(g.account.subscription_info) : ux(g.account.account_type)}</ConsoleBadge>}{<ConsoleBadge tone={$Z(g.account.health_status)}>{FZ(g.account.health_status)}</ConsoleBadge>}{<ConsoleBadge tone={gr ? "info" : "mute"}>{Cd(cr)}</ConsoleBadge>}{vr && <ConsoleBadge tone={"accent"}>{"OAT"}</ConsoleBadge>}{kr && <ConsoleBadge tone={"accent"}>{"SI 会话 Token"}</ConsoleBadge>}{g.account.status === "active" && g.stats.cooldown && <ConsoleBadge tone={"warn"}>{"冷却中"}</ConsoleBadge>}</div>}{<div className={"text-[12.5px] text-[var(--ink-3)] mt-1"}>{g.account.subscription_info ? hd(g.account.subscription_info) : g.account.account_type ?? "-"}{" · 最后使用 "}{fo(g.account.last_used_at)}{mr && <Fragment>{" · "}{mr}</Fragment>}{!br && g.stats.claude_utilization_updated_at && <Fragment>{" · 用量 "}{fo(g.stats.claude_utilization_updated_at)}{"更新"}</Fragment>}{En && g.stats.openai_codex_usage_updated_at && <Fragment>{" · 用量 "}{fo(g.stats.openai_codex_usage_updated_at)}{"更新"}</Fragment>}{gr && <Fragment>{" · Proxy gen "}{g.account.proxy_generation ?? "-"}{" · Token rev "}{g.account.token_revision ?? "-"}</Fragment>}</div>}{g.account.health_status === "token_error" && <div className={"text-[12.5px] text-[var(--err)]"}>{"Token 无效、过期或刷新结果不明，请重新授权或替换 Token。"}</div>}{g.account.status === "disabled" && g.account.disabled_at && <div className={"text-[12.5px] text-[var(--ink-3)] mt-1"}>{"停用于 "}{Zp(g.account.disabled_at)}</div>}</div>}</section>}{kr && g.account.si_token_info && <section className={"border border-[var(--rule)] bg-[var(--mute-bg)] p-3 text-[12.5px] rounded-2xl shadow-[var(--shadow-xs)]"}>{<p className={"mb-2 text-[var(--ink-3)]"}>{"SI Token 声明信息（未作为已核验的账号资料）"}</p>}{<dl className={"grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2"}>{Object.entries({
                        "账号 UUID": g.account.si_token_info.account_uuid,
                        "组织 UUID": g.account.si_token_info.organization_uuid,
                        "工作区 UUID": g.account.si_token_info.workspace_uuid,
                        "会话 ID": g.account.si_token_info.session_id,
                        环境类型: g.account.si_token_info.environment_kind,
                        凭据角色: g.account.si_token_info.role,
                        签发时间: g.account.si_token_info.issued_at ? new Date(g.account.si_token_info.issued_at).toLocaleString() : null,
                        到期时间: new Date(g.account.si_token_info.expires_at).toLocaleString()
                    }).map(([Be, pt]) => <div key={Be}>{<dt className={"text-[var(--ink-3)]"}>{Be}</dt>}{<dd className={"font-mono break-all text-[var(--ink)]"}>{pt || "-"}</dd>}</div>)}</dl>}{<p className={"mt-2 text-[var(--ink-3)]"}>{"邮箱和套餐以账号资料接口为准；SI 不包含这些资料时需要另行提供。官方用量可通过“刷新用量”获取。"}</p>}</section>}{<section className={Zt ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 lg:grid-cols-3 gap-3"}>{!br && <div className={"lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3"}>{<Components.Dh label={"5 小时"} percentage={vu((Xt = g.stats.claude_utilization) == null ? void 0 : Xt.five_hour)} color={ml.five_hour} resetIn={g.stats.official_quota_status?.five_hour === "disabled" ? "已取消 5 小时限制" : fd((Qt = (Cr = g.stats.claude_utilization) == null ? void 0 : Cr.five_hour) == null ? void 0 : Qt.resets_at)} />}{<Components.Dh label={"7 天"} percentage={vu((se = g.stats.claude_utilization) == null ? void 0 : se.seven_day)} color={ml.seven_day} resetIn={fd((yt = (st = g.stats.claude_utilization) == null ? void 0 : st.seven_day) == null ? void 0 : yt.resets_at)} />}{<Components.Dh label={"Fable 5"} percentage={vu(Nt)} color={ml.fable} resetIn={Xn} />}{<Components.Dh label={"Sonnet"} percentage={vu((pr = g.stats.claude_utilization) == null ? void 0 : pr.seven_day_sonnet)} color={ml.sonnet} resetIn={fd((Tr = (os = g.stats.claude_utilization) == null ? void 0 : os.seven_day_sonnet) == null ? void 0 : Tr.resets_at)} />}</div>}{En && <div className={"lg:col-span-2 grid grid-cols-2 gap-3"}>{<Components.Dh label={"5 小时"} percentage={((Ur = (Qn = g.stats.openai_codex_usage) == null ? void 0 : Qn.five_hour) == null ? void 0 : Ur.used_percent) ?? null} color={ml.five_hour} resetIn={dT((zr = g.stats.openai_codex_usage) == null ? void 0 : zr.five_hour)} emptyLabel={mn} />}{<Components.Dh label={"7 天"} percentage={((er = (Jt = g.stats.openai_codex_usage) == null ? void 0 : Jt.seven_day) == null ? void 0 : er.used_percent) ?? null} color={ml.seven_day} resetIn={dT((Rt = g.stats.openai_codex_usage) == null ? void 0 : Rt.seven_day)} emptyLabel={mn} />}</div>}{<div className={"bg-[var(--mute-bg)] rounded-lg p-3 space-y-2"}>{<div className={"text-[12px] font-semibold text-[var(--ink-3)] mb-1"}>{"实时状态"}</div>}{<Components.qm label={"并发"} value={`${g.stats.concurrent}${g.account.max_concurrent>0?` / ${g.account.max_concurrent}`:""}`} />}{<Components.qm label={"RPM"} value={`${g.stats.rpm}${g.account.max_rpm>0?` / ${g.account.max_rpm}`:""}`} />}{<Components.qm label={"TPM"} value={`${g.stats.tpm.toLocaleString()}${g.account.max_tpm>0?` / ${g.account.max_tpm.toLocaleString()}`:""}`} />}{!br && <Components.qm label={"会话"} value={`${Qe?.slots.length ?? g.stats.active_sessions}${g.account.max_sessions>0?` / ${g.account.max_sessions}`:""}`} />}{g.account.status === "active" && g.stats.cooldown && <Components.qm label={"冷却剩余"} value={Lk(g.stats.cooldown_remaining_seconds)} />}{g.account.status === "active" && g.stats.cooldown && g.stats.cooldown_reason && <div className={"rounded bg-[var(--warn)]/10 text-[var(--warn)] px-2 py-1.5 text-[12.5px] leading-5"}>{<div className={"font-medium"}>{"冷却原因"}</div>}{<div className={"mt-0.5 break-words"}>{g.stats.cooldown_reason}</div>}</div>}{g.account.proxy_block_reason && <div className={"rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[12.5px] leading-5"}>{<div className={"font-medium"}>{"绑定代理不可用"}</div>}{<div className={"mt-0.5 break-words"}>{g.account.proxy_block_reason}</div>}</div>}{!g.stats.cooldown && !g.account.proxy_block_reason && g.account.last_error && !(g.account.outbound_proxy_id && g.account.last_error.startsWith("Bound outbound proxy")) && <div className={"rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[12.5px] leading-5"}>{<div className={"font-medium"}>{"最近错误"}</div>}{<div className={"mt-0.5 whitespace-pre-wrap break-words select-text"}>{g.account.last_error}</div>}</div>}</div>}</section>}{<section>{<div className={"flex border-b border-[var(--rule)] flex-wrap"}>{!br && <AccountDetailsTab active={L === "slots"} onClick={() => H("slots")}>{"Session Slots"}{<span className={`ml-1.5 text-[12px] px-1.5 py-0.5 rounded ${L==="slots"?"bg-[var(--ink)] text-[var(--bg)]":"bg-[var(--mute-bg)] text-[var(--ink-3)]"}`}>{(Qe == null ? void 0 : Qe.slots.length) ?? 0}{m && `/${(Qe==null?void 0:Qe.max_sessions)??g.account.max_sessions??0}`}</span>}</AccountDetailsTab>}{!br && <AccountDetailsTab active={L === "models"} onClick={() => H("models")}>{"模型"}</AccountDetailsTab>}{!br && <AccountDetailsTab active={L === "disguise"} onClick={() => H("disguise")}>{"CC 伪装"}</AccountDetailsTab>}{<AccountDetailsTab active={L === "policy"} onClick={() => H("policy")}>{m ? "策略" : "出口代理"}{at && <span className={"ml-1 text-[var(--warn)]"}>{"•"}</span>}</AccountDetailsTab>}{<AccountDetailsTab active={L === "groups"} onClick={() => H("groups")}>{"分组"}{Bt && <span className={"ml-1 text-[var(--warn)]"}>{"•"}</span>}</AccountDetailsTab>}{<AccountDetailsTab active={L === "errors"} onClick={() => H("errors")}>{"错误"}</AccountDetailsTab>}{!br && o && <AccountDetailsTab active={L === "runtime"} onClick={() => H("runtime")}>{"运行模式"}{Yr && <span className={"ml-1 text-[var(--warn)]"}>{"•"}</span>}</AccountDetailsTab>}</div>}{<div className={"pt-4"}>{s && !br && L === "models" && <AccountModelsPanel key={g.account.id} accountId={g.account.id} active={g.account.status === "active"} />}{!br && L === "slots" && <>{slotsError && <LoadError compact={!!Qe} message={slotsError} onRetry={() => setSlotsRevision(value => value + 1)} />}{!Qe && !slotsError ? <DataPanelSkeleton label="正在加载会话槽位" columns={4} rows={4} /> : Qe && <Components.qZ slots={Qe.slots} max={Qe.max_sessions} history={Qe.history ?? []} policyVisible={m} />}</>}{!br && L === "disguise" && <>{disguiseError && <LoadError message={disguiseError} onRetry={() => setDisguiseRevision(value => value + 1)} />}{!disguiseError && <Components.KZ data={ve} templates={Ut} onClear={() => void rt()} onBind={Be => void jt(Be)} busy={E} notice={(N == null ? void 0 : N.scope) === "disguise" ? N : null} onNoticeClose={() => S(null)} onRetry={() => setDisguiseRevision(value => value + 1)} />}</>}{L === "policy" && <div className={"flex flex-col gap-6"}>{yl(d) && <AccountPolicyBinding accountId={g.account.id} templateId={g.account.policy_template_id} disabled={E || t} onChange={async () => { await mt(); a(); }} />}{m && <fieldset disabled={!x} className={"contents"}>{!x && <p className={"text-[13px] text-[var(--ink-3)]"}>{"当前权限只能查看账号策略，不能修改；出口代理仍可调整。"}</p>}{<Components.hx value={Y} onChange={V} provider={g.account.provider ?? "anthropic"} backend={cr} vendorLimited={h} />}</fieldset>}{<div className={"border-t border-[var(--rule)] pt-4"}>{<div className={"text-[12.5px] text-[var(--ink-2)] pb-3"}>{"出口代理"}</div>}{proxyError && <LoadError compact message={proxyError} onRetry={() => setProxyRevision(value => value + 1)} retrying={proxyLoading} />}{proxyPending ? <DataPanelSkeleton label="正在加载代理选项" formFields={1} rows={0} /> : <FieldLabel label={"绑定出口代理(可选)"} hint={Tt.length === 0 ? "暂无可用代理 - 先去 系统 → 代理 添加" : void 0}>{<ConsoleSelect value={Re} onChange={Be => We(Be.target.value)} disabled={Tt.length === 0 || proxyLoading || !!proxyError}>{<option value={""}>{"不走代理"}</option>}{Tt.map(Be => <option value={Be.id} key={Be.id}>{Be.name}{Be.bound_account_limit && Be.bound_account_limit > 0 ? ` · ${Be.bound_account_count??0}/${Be.bound_account_limit}` : ""}</option>)}</ConsoleSelect>}</FieldLabel>}{g.account.outbound_proxy_name && <div className={"text-[12.5px] text-[var(--ink-3)] pt-1"}>{"当前生效:"}{<span className={"font-mono"}>{g.account.outbound_proxy_name}</span>}</div>}{g.account.proxy_block_reason && <div className={"rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[12.5px] leading-5 mt-2"}>{"当前绑定代理阻止账号入池："}{g.account.proxy_block_reason}</div>}</div>}{!h && <div className={"border-t border-[var(--rule)] pt-4"}>{<div className={"text-[12.5px] text-[var(--ink-2)] pb-3"}>{br ? "账号选项 (模型 / 覆盖 / 故障处理)" : "账号选项 (校验 / 清洗 / 覆盖 / 事件)"}</div>}{<Components.Pf authKind={g.account.auth_kind ?? "oauth"} provider={g.account.provider ?? "anthropic"} value={re} onChange={ue} />}</div>}{<Components.id notice={(N == null ? void 0 : N.scope) === "policy" ? N : null} onClose={() => S(null)} />}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"primary"} size={"sm"} onClick={() => void zt()} disabled={!at || E || proxyPending || proxyLoading || !!proxyError || !h && !!Ed(re.clean.systemRewriteRules)}>{E ? "保存中…" : "保存"}</ConsoleButton>}{at && <ConsoleButton variant={"ghost"} size={"sm"} onClick={() => {
                                    V(W), ue(ye), We(_e)
                                }} disabled={E}>{"撤销更改"}</ConsoleButton>}</div>}</div>}{L === "groups" && <div>{<FieldLabel label={"所属分组"} hint={"不勾选即共享池；可勾选多个以同时归入多组"}>{<div className={"border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]"}>{r.length === 0 ? <div className={"text-[12.5px] text-[var(--ink-3)] px-1 py-1"}>{"暂无可选分组。"}</div> : r.map(Be => <label className={"flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded"} key={Be.id}>{<ConsoleCheckbox checked={I.includes(Be.id)} onChange={() => Hr(Be.id)} disabled={E} />}{<span className={"text-[13px] text-[var(--ink)]"}>{Be.name}</span>}</label>)}</div>}</FieldLabel>}{<Components.id notice={(N == null ? void 0 : N.scope) === "groups" ? N : null} onClose={() => S(null)} />}{<div className={"mt-2 flex items-center gap-2"}>{<ConsoleButton variant={"primary"} size={"sm"} disabled={E || !Bt} onClick={() => void ht()}>{E ? "保存中…" : "保存分组"}</ConsoleButton>}{Bt && <ConsoleButton variant={"ghost"} size={"sm"} disabled={E} onClick={() => $(Yt)}>{"撤销更改"}</ConsoleButton>}</div>}</div>}{L === "errors" && <div className={"space-y-5"}>{<div>{<div className={"text-[12.5px] font-medium text-[var(--ink-2)] mb-1.5"}>{"池选择跳过（实时）"}</div>}{<p className={"text-[12px] text-[var(--ink-3)] mb-2 leading-relaxed"}>{"选账号时被此账号跳过的原因（concurrent/RPM/TPM/每日限额已达上限）。这些是 "}{<b>{"池层面的软跳过"}</b>}{"，请求本身没有失败 —— 池会继续选下一个账号。连续相同原因会合并计数。"}</p>}{(((pn = g.skip_log) == null ? void 0 : pn.length) ?? 0) === 0 ? <div className={"text-[12.5px] text-[var(--ink-3)] border border-[var(--rule)] rounded px-3 py-2"}>{"暂无跳过记录。"}</div> : <div className={"border border-[var(--rule)] rounded divide-y divide-[var(--rule)]"}>{g.skip_log.map((Be, pt) => <div className={"px-3 py-1.5 flex items-center justify-between gap-3 text-[12.5px]"} key={pt}>{<span className={"text-[var(--ink-3)] shrink-0 tabular-nums"}>{new Date(Be.at).toLocaleString("zh-CN", {
                                            hour12: !1
                                        })}</span>}{<span className={"flex-1 truncate text-[var(--ink-2)]"} title={Be.reason}>{Be.reason}</span>}{Be.count > 1 && <span className={"shrink-0 text-[12px] px-1.5 py-[1px] rounded bg-[var(--mute-bg)] text-[var(--ink-2)]"}>{"×"}{Be.count}</span>}</div>)}</div>}</div>}{<section aria-label="请求失败历史">{<div className="flex items-center justify-between gap-3 mb-1.5">{<div className="text-[12.5px] font-medium text-[var(--ink-2)]">{"请求失败（历史）"}</div>}{!t && (yl(d) || h) && g.account.can_manage !== false && <ConsoleButton variant="danger" size="sm" onClick={() => void clearFailureHistory()} disabled={E || failureHistoryLoading || !historyRows.length}>{clearingFailureHistory ? "清空中…" : "清空失败历史"}</ConsoleButton>}</div>}{<p className={"text-[12px] text-[var(--ink-3)] mb-2 leading-relaxed"}>{"实际绑定到此账号的失败、网关拦截、调用方断开或流式中途失败记录。优先读取请求日志；原始日志未保留时，兼容展示历史失败用量并标明来源。清空只影响本栏展示，完整请求日志和计费用量保留。"}</p>}{history?.recent_errors_has_more && <p className="text-[12px] text-[var(--ink-3)] mb-2">{"当前展示最近 100 条；清空会处理本账号全部未清空的失败历史。"}</p>}{<Components.id notice={N?.scope === "failure-history" ? N : null} onClose={() => S(null)} />}{<DetailTable rows={historyRows} columns={Fr} emptyLabel={"暂无失败请求。"} loading={historyPending || failureHistoryLoading && !failureHistory} error={failureHistoryError} onRetry={() => setFailureHistoryRevision(value => value + 1)} />}</section>}</div>}{!br && o && L === "runtime" && <div className={"flex flex-col gap-6"}>{<div>{<div className={"text-[12.5px] text-[var(--ink-2)] pb-3"}>{"推理运行模式"}</div>}{<div className={"flex items-center gap-2 mb-3"}>{<span className={"text-[13px] text-[var(--ink-3)]"}>{"当前:"}</span>}{<ConsoleBadge tone={gr ? "info" : "mute"}>{Cd(cr)}</ConsoleBadge>}</div>}{gr ? <Fragment>{<p className={"text-[12.5px] text-[var(--ink-3)] leading-relaxed mb-3"}>{"该账号运行在 Docker 内置运行时,由 claude-inject 容器承载。切回 Native 会移除容器,并清空机器码与 docker 出口代理。"}</p>}{(N == null ? void 0 : N.scope) === "runtime-backend" && <div className={"mb-3"}>{<Components.id notice={N} onClose={() => S(null)} />}</div>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => void Ne("native")} disabled={E}>{E ? "处理中…" : "切回 Native 原生"}</ConsoleButton>}</Fragment> : <Fragment>{<p className={"text-[12.5px] text-[var(--ink-3)] leading-relaxed mb-3"}>{"切换到 Docker 内置运行时后,网关会为该账号启动 claude-inject 容器。切换会清空当前出口代理(需重新选择 docker 代理),max_sessions 将作为容器会话数上限。仅 Anthropic OAuth 账号支持。"}</p>}{(N == null ? void 0 : N.scope) === "runtime-backend" && <div className={"mb-3"}>{<Components.id notice={N} onClose={() => S(null)} />}</div>}{<ConsoleButton variant={"primary"} size={"sm"} onClick={() => void Ne("docker")} disabled={E}>{E ? "处理中…" : "切换到 Docker 内置运行时"}</ConsoleButton>}</Fragment>}</div>}{gr && <div className={"border-t border-[var(--rule)] pt-4"}>{<div className={"text-[12.5px] text-[var(--ink-2)] pb-3"}>{"Docker 机器码"}</div>}{<FieldLabel label={"绑定机器码(可选)"} hint={"6 位 0-9/A-Z。留空则用系统设置里的全局机器码;此处填写则覆盖全局。"}>{<ConsoleInput value={De} maxLength={6} placeholder={"例如 A3K9QZ"} onChange={Be => Z(Be.target.value.trim().toUpperCase())} />}</FieldLabel>}{<Components.id notice={(N == null ? void 0 : N.scope) === "machine-code" ? N : null} onClose={() => S(null)} />}{<div className={"mt-3 flex items-center gap-2"}>{<ConsoleButton variant={"primary"} size={"sm"} onClick={() => void Wt()} disabled={!Yr || E}>{E ? "保存中…" : "保存机器码"}</ConsoleButton>}{Yr && <ConsoleButton variant={"ghost"} size={"sm"} onClick={() => Z(le)} disabled={E}>{"撤销更改"}</ConsoleButton>}</div>}</div>}{gr && <Components.EZ accountId={g.account.id} />}</div>}</div>}</section>}{<section className={"pt-4 border-t border-[var(--rule)] grid grid-cols-3 gap-4"}>{<Components.Oh label={"今日请求"} value={g.stats.daily_req.toLocaleString()} />}{<Components.Oh label={"今日 Token"} value={g.stats.daily_tok.toLocaleString()} />}{<Components.Oh label={"今日费用"} value={`$${g.stats.daily_cost.toFixed(2)}`} />}</section>}{g.cost_windows && <Components.fT cw={g.cost_windows} />}{<section aria-label={"该账号已消耗金额"}>{<h3 className={"mb-2 text-[13px] text-[var(--ink-2)]"}>{"该账号已消耗金额"}</h3>}{<AccountUsageSummary usage={y == null ? void 0 : y.accounts[e!]} generatedAt={y == null ? void 0 : y.generated_at} loading={y.loading} error={y.error} message={y.message} scopeLabel={"当前账号"} onRefresh={() => b(Be => Be + 1)} />}</section>}{<Components.id notice={(N == null ? void 0 : N.scope) === "account-actions" ? N : null} onClose={() => S(null)} />}{<section className={"flex flex-wrap gap-2 pt-4 border-t border-[var(--rule)]"}>{<ConsoleButton variant={"default"} onClick={() => void q()} disabled={E}>{g.account.status === "active" ? "停用" : "启用"}</ConsoleButton>}{!Zt && !vr && !kr && <ConsoleButton variant={"default"} onClick={() => R(!0)} disabled={E}>{"刷新 Token"}</ConsoleButton>}{kr && <ConsoleButton variant={"default"} onClick={() => void pe(!0)} disabled={E} title={"尝试向上游续期；失败时保留原凭据和账号状态"}>{E ? "续期中…" : "尝试续期 SI"}</ConsoleButton>}{vr && <ConsoleButton variant={"default"} disabled={!0} title={"OAT 没有 Refresh Token；请重新授权或导入新的凭据"}>{"不可刷新"}</ConsoleButton>}{Ar && <ConsoleButton variant={"default"} onClick={() => P(!0)} disabled={E}>{"重新授权"}</ConsoleButton>}{Ar && !br && <ConsoleButton variant={"default"} onClick={() => void wt()} disabled={E}>{"识别套餐"}</ConsoleButton>}{!br && <ConsoleButton variant={"default"} onClick={() => void kt()} disabled={E}>{"刷新用量"}</ConsoleButton>}{En && <ConsoleButton variant={"default"} onClick={() => void kt()} disabled={E}>{"刷新用量"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"ghost"} onClick={() => void it()} disabled={E} aria-busy={clearingError}>{clearingError ? "清除中…" : "清除错误"}</ConsoleButton>}{<div className={"ml-auto"} />}{<ConsoleButton variant={"ghost"} onClick={Cn} disabled={E}>{"归档"}</ConsoleButton>}{yl(d) && g.account.status === "disabled" && <ConsoleButton variant={"ghost"} onClick={() => void purgeDisabledAccount()} disabled={E}>{"删除"}</ConsoleButton>}</section>}{kr && <p className={"text-[12.5px] text-[var(--ink-3)]"}>{g.account.si_auto_refresh_available ? "已保存 SK 转 SI 的续期授权；启用的账号会在到期前自动换取新 SI，订阅额度不会重置。" : "当前仅导入 SI，没有配套的 OAuth 续期授权。上游不支持直接续期时，需要导入新 SI 或使用 SK → SI 重新授权。"}</p>}{kr && g.account.si_auto_refresh_error && <p className={"text-[12.5px] text-[var(--err)]"}>{"自动续期："}{g.account.si_auto_refresh_error}</p>}</div>}{s && A && A.id === e && <Components.JF accounts={[A]} mode={"single"} busy={E} onClose={() => z(null)} onConfirm={xt} />}{<Components.WF open={G && g !== null} mode={"single"} accountName={g == null ? void 0 : g.account.name} busy={E} onClose={() => R(!1)} onConfirm={({
                force: Be
            }) => void pe(Be)} />}{g && <Components.r6 open={K} accountId={g.account.id} accountName={g.account.name} provider={g.account.provider === "openai" ? "openai" : "anthropic"} credentialKind={g.account.oauth_credential_kind ?? null} inferenceBackend={g.account.inference_backend === "docker" ? "docker" : "native"} onClose={() => P(!1)} onSuccess={Be => void ke(Be)} />}</ConsoleDrawer>
}
function AccountDetailsTab({
    active: e,
    onClick: t,
    children: r
}: DetailTabProps) {
    return <button onClick={t} className={`px-3 py-2 text-[13px] font-medium border-b-2 transition-colors ${e?"border-[var(--ink)] text-[var(--ink)]":"border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]"}`}>{r}</button>
}
function AccountDetails(props: AccountDetailsProps) {
    const actor = Or(state => state.user);
    const identityRevision = useConsoleIdentityRevision();
    const scope = JSON.stringify([accountDetailScope(actor, identityRevision), props.accountId, props.readOnly]);
    return <ScopedAccountDetails key={scope} {...props} />;
}
return { AccountDetails, AccountDetailsTab };
}

/** Drawer placeholder following the loaded layout: identity header, quota dials, tabs, totals, cost windows. */
function AccountDetailsSkeleton() {
    const line = (width: string, className = "text-[13px]") => <div className={className}><SkeletonText width={width} /></div>;
    return <SkeletonRegion label={"正在加载账号详情"} className={"space-y-5"}>
        <section className={"flex items-start gap-3"}><Skeleton className={"w-11 h-11 rounded-[8px] shrink-0"} /><div className={"flex-1 min-w-0"}><div className={"flex items-center gap-2 flex-wrap"}><span className={"text-[17px] font-semibold"}><SkeletonText width={"8em"} /></span><Skeleton className={"h-6 w-11 rounded-full"} /><Skeleton className={"h-6 w-14 rounded-full"} /><Skeleton className={"h-6 w-10 rounded-full"} /></div>{line("16em", "text-[12.5px] mt-1")}{line("11em", "text-[12.5px] mt-1")}</div></section>
        <section className={"grid grid-cols-1 lg:grid-cols-3 gap-3"}><div className={"lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3"}>{[0, 1, 2, 3].map(index => <div key={index} className={"p-3 bg-[var(--mute-bg)] rounded-lg"}><div className={"mx-auto w-[84px] h-[84px] rounded-full border-[7px] border-[var(--rule)]"} /></div>)}</div><div className={"space-y-2.5 border border-[var(--rule)] rounded-lg p-3"}>{["4em", "5em", "3.5em", "4.5em", "4em"].map((width, index) => <div key={index} className={"flex items-center justify-between text-[13px]"}><SkeletonText width={width} /><SkeletonText width={"3em"} /></div>)}</div></section>
        <section><div className={"flex flex-wrap border-b border-[var(--rule)]"}>{[0, 1, 2, 3, 4, 5, 6].map(index => <span key={index} className={"px-3 py-2 text-[13px]"}><SkeletonText width={"3em"} /></span>)}</div><div className={"pt-3 space-y-2.5"}>{["70%", "55%", "62%", "40%"].map(width => <div key={width}>{line(width)}</div>)}</div></section>
        <section className={"pt-4 border-t border-[var(--rule)] grid grid-cols-3 gap-4"}>{["今日请求", "今日费用", "状态"].map(label => <div key={label} className={"text-center"}><div className={"text-[12.5px]"}><SkeletonText width={"4em"} /></div><div className={"mt-1 text-[22px] font-semibold"}><SkeletonText width={"3em"} /></div></div>)}</section>
        <section className={"space-y-2"}>{[0, 1, 2].map(index => <div key={index} className={"flex items-center justify-between text-[13px]"}><SkeletonText width={"5em"} /><SkeletonText width={"10em"} /></div>)}</section>
    </SkeletonRegion>;
}
