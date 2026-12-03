import type {BulkRefreshRun,BackendSwitchRun} from './dialogs.tsx';
import * as p from 'react';
import { Fragment } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError as Ia, consoleApi } from '../../api/client.ts';
import { useAccountReportUpdates, useConsoleIdentityRevision } from '../../api/use-account-report-updates.ts';
import type { AccountReportMetadata } from '../../api/account-report-types.ts';
import { AccountReportStatus } from './account-report-status.tsx';
import { accountDetailScope } from './account-detail-preview.tsx';
import { clearAccountPoolSessionCache, readAccountPoolSessionCache, writeAccountPoolSessionCache } from './account-pool-session-cache.ts';
import { groupResources } from '../../api/resources.ts';
import { oauthAccountsResources, vendorsResources } from '../../api/extended-resources.ts';
import { useAuth as Or, hideAccountPolicy as yd, requestJson as Q } from '../../store/preserved-console.ts';
import { isPlatformAdministrator as yl, isVendor as si, canViewAccountPolicy as m4, canEditAccountPolicy as p4, isVendorAdministrator as Eu, canViewAccountPool as fy, canViewPoolAccounts as K9, isAccountPolicyHidden as jk, isAccountPolicyHiddenError as UB } from '../../permissions/console-access.ts';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleTable, ConsoleInput, ConsoleSelect, ConsoleToolbar, ConsoleBadge, FieldLabel } from '../../components/console-controls.tsx';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { GroupBadge } from '../../components/group-badge.tsx';
import { LoadError, SkeletonRegion, SkeletonText } from '../../components/skeleton.tsx';
import { AccountCardSkeleton } from './account-components.tsx';
import { accountListQuery } from './account-list-query.ts';
import type { AccountModelUsageSeed } from '../../components/console-widgets.tsx';
import type { GroupRecord } from '../../api/groups.ts';
import type { AccountSort } from './account-types.ts';
import type { AccountRecord, AccountUsageWindows, ScopedSummary, ScopedLoading, AccountPoolSummary, EffectiveCapacity, AccountListSummary, AccountOwner, ArchiveAccount, BulkRun, AccountsPageDependencies, AccountListResponse } from './page-types.ts';
const AccountTable = ConsoleTable<AccountRecord>;

// Last good group catalog per identity scope, so returning to the page (whose
// account rows are restored synchronously from session cache) can resolve
// group names on first paint instead of flashing id prefixes like "6836ac".
const groupCatalogCache = new Map<string, GroupRecord[]>();

export function createAccountsPage(dependencies: AccountsPageDependencies) {
  const { Components, At, Mk, Xp, See, kee, Qr, xy, La, i6, a6, l6, Bee, Eee, fV, W4, uV, pV, vV, Ed, aV, jV, Gi, Cd, xee, Nee, _V, gee, Bf, lV, VF, hd, ux, eS, tS, rS, o6, J4, JB, Zp, fo, R0, Mh, wee, Lk, jee, q4, hV, oV, cV, bee, Cee, Zk, yee, _ee, dj, hj, uf, uj, i3 } = dependencies;
function AccountsPage() {
    var Yd, Xd, Qd, Sc, kc;
    const identityRevision = useConsoleIdentityRevision();
    const authLoading = Or(state => state.loading);
    const e = Or(U => U.user),
        t = yl(e),
        r = si(e),
        s = m4(e),
        i = s && p4(e),
        a = Eu(e),
        o = Mk(e),
        u = o.canEditOwner || a,
        d = !t && fy(e) && !o.groupSelectionRequired,
        [h, m] = p.useState<AccountRecord[]>([]),
        b = accountDetailScope(e, identityRevision),
        [groupState, setGroupState] = p.useState<{ scope: string; items: GroupRecord[]; loaded: boolean }>(() => ({ scope: b, items: groupCatalogCache.get(b) ?? [], loaded: groupCatalogCache.has(b) })),
        x = groupState.scope === b ? groupState.items : groupCatalogCache.get(b) ?? [],
        groupsLoaded = groupState.scope === b ? groupState.loaded : groupCatalogCache.has(b),
        g = (items: GroupRecord[]) => { groupCatalogCache.set(b, items); setGroupState({ scope: b, items, loaded: true }); },
        [B, _] = p.useState<AccountOwner[]>([]),
        [y, j] = p.useState<ScopedSummary | null>(null),
        [k, D] = p.useState<ScopedLoading | null>(null),
        O = (y == null ? void 0 : y.scope) === b ? y!.value : null,
        N = (k == null ? void 0 : k.scope) === b && k!.loading,
        S = (k == null ? void 0 : k.scope) === b ? k!.error : null,
        [E, M] = p.useState<AccountPoolSummary | null>(null),
        A = E ? E.can_view_pool_accounts === !0 : K9(e),
        [z, G] = p.useState<EffectiveCapacity | null>(null),
        [R, K] = p.useState(!1),
        [P, I] = p.useState<AccountListSummary | null>(null),
        [$, Y] = p.useState({
            page: 1,
            page_size: Xp,
            total_rows: 0,
            total_pages: 1,
            from: 0,
            to: 0
        }),
        [V, W] = p.useState("upstream"),
        [X, L] = p.useState(""),
        [H, re] = p.useState(""),
        [ue, ye] = p.useState(""),
        [Me, setSearchQuery] = p.useState(X.trim()),
        [Re, We] = p.useState(""),
        [_e, Te] = p.useState(""),
        [De, Z] = p.useState("all"),
        [le, Ue] = p.useState("all"),
        [Ze, $e] = p.useState("all"),
        [Qe, Ct] = p.useState(See),
        [ve, dt] = p.useState(kee),
        [Ut, ct] = p.useState<AccountSort>({
            key: "today_cost",
            direction: "desc"
        }),
        [mt, q] = p.useState(1),
        [pe, ke] = p.useState(Xp),
        [wt, kt] = p.useState(() => new Set<string>),
        [it, Cn] = p.useState<string | null>(null),
        [xt, Hr] = p.useState(!1),
        [ht, zt] = p.useState<AccountRecord | null>(null);
    const [modelUsageSeed, setModelUsageSeed] = p.useState<(AccountModelUsageSeed & { scope: string }) | null>(null);
    const [reportMetadata, setReportMetadata] = p.useState<AccountReportMetadata | null>(null);
    const [listDataScope, setListDataScope] = p.useState('');
    const [listVerified, setListVerified] = p.useState(false);
    const managementReady = listVerified && listDataScope === b;
    const [clearingAllFailures, setClearingAllFailures] = p.useState(false);
    const canClearAllFailures = t || r;
    async function clearAllFailureHistory() {
        if (!canClearAllFailures || !managementReady || clearingAllFailures) return;
        if (!await At.confirm(`清空${t ? '所有' : '你名下所有'}账号的「请求失败（历史）」展示？完整请求日志、计费和用量将保留；后续新失败仍会显示。`, {
            danger: true, title: '清空全部失败历史', okLabel: '确认清空'
        })) return;
        setClearingAllFailures(true);
        try {
            const result = await oauthAccountsResources.clearAllFailureHistory();
            if (!result.ok) throw new Error('服务端未确认清空成功，请重试');
            await At.alert(`已清空 ${result.accounts_cleared} 个账号共 ${result.cleared} 条失败历史展示，完整请求日志和计费用量已保留。`, { title: '清空完成' });
        } catch (cause) {
            await At.alert(`清空失败历史失败：${cause instanceof Error ? cause.message : String(cause)}`, { title: '操作失败' });
        } finally { setClearingAllFailures(false); }
    }
    const lastList = p.useRef<{ scope: string; query: string; value: AccountListResponse; revision: number; capturedAt: number } | null>(null);
    const restoringOwner = p.useRef<{ scope: string; owner: string } | null>(null);
    const listRequest = p.useRef<AbortController | null>(null);
    p.useEffect(() => zt(null), [e == null ? void 0 : e.id]);
    p.useEffect(() => {
        if (X.trim() === Me) return;
        const timer = window.setTimeout(() => { setSearchQuery(X.trim()); q(1); }, 250);
        return () => window.clearTimeout(timer);
    }, [X, Me]);
    const [Wt, Ne] = p.useState(!1), [rt, jt] = p.useState(!1), [Yt, Bt] = p.useState(!1), [at, Yr] = p.useState({
        ...Qr
    }), [Tt, mr] = p.useState(!1), [Nt, Xn] = p.useState(xy), [Fr, on] = p.useState(!0), [br, cr] = p.useState("append"), [gr, Zt] = p.useState(""), [En, Ar] = p.useState(La), [vr, kr] = p.useState("oauth"), [mn, Xt] = p.useState("native"), [Cr, Qt] = p.useState("anthropic"), [se, st] = p.useState(!1), [yt, pr] = p.useState<string[]>([]), [os, Tr] = p.useState(""), [Qn, Ur] = p.useState(!1), [zr, Jt] = p.useState(""), [er, Rt] = p.useState(!1), [pn, Be] = p.useState<ArchiveAccount[] | null>(null), [pt, Et] = p.useState(!1), [gt, ne] = p.useState<BulkRefreshRun | null>(null), [je, Je] = p.useState<BackendSwitchRun | null>(null), [tr, sr] = p.useState(!1), [xr, lr] = p.useState(!1), [Zn, Ps] = p.useState(!1), [di, wn] = p.useState<string | null>(null), [listLoaded, setListLoaded] = p.useState(false);
    p.useEffect(() => {
        !d && typeof window < "u" && window.localStorage.setItem(i6, Qe)
    }, [d, Qe]), p.useEffect(() => {
        !d && typeof window < "u" && window.localStorage.setItem(a6, JSON.stringify({
            version: 2,
            columns: ve
        }))
    }, [d, ve]);
    const Zr = d && De === "fable_available" ? "all" : De,
        Pr = p.useMemo(() => d && (!Ut || !l6.includes(Ut.key)) ? {
            key: "name",
            direction: "asc"
        } : Ut, [d, Ut]),
        Nr = p.useMemo(() => {
            if (d) return "";
            return accountListQuery({ page: mt, pageSize: pe, search: Me, createdFrom: H, createdTo: ue, group: Re, owner: u ? _e : "", status: Zr, recoveryWindow: le, fableRecoveryWindow: Ze, sort: Pr });
        }, [u, Me, H, ue, Pr, Zr, Ze, Re, d, _e, mt, pe, le]),
        xn = p.useRef(0),
        Ms = p.useRef<Record<string, AccountUsageWindows>>({}),
        ps = p.useRef(!1),
        Si = p.useRef(0),
        Zi = p.useCallback(async (U: AccountRecord[], be: { showError?: boolean } = {}) => {
            if (ps.current) return;
            const qe = ++xn.current,
                lt = U.map(Vt => Vt.id);
            if (lt.length === 0 || d) {
                lr(!1);
                return
            }
            lr(!0);
            try {
                const Vt = await oauthAccountsResources.listUsageWindowsIdsValue(encodeURIComponent(lt.join(",")));
                if (qe !== xn.current) return;
                Ms.current = {
                    ...Ms.current,
                    ...Vt.usage_windows ?? {}
                }, m(Bs => Bs.map(rn => {
                    var Ka;
                    const Ca = (Ka = Vt.usage_windows) == null ? void 0 : Ka[rn.id];
                    return Ca ? {
                        ...rn,
                        usage_windows: Ca
                    } : rn
                }))
            } catch (Vt) {
                qe === xn.current && be.showError && wn(Vt instanceof Error ? Vt.message : "Failed to load account usage windows")
            } finally {
                qe === xn.current && lr(!1)
            }
        }, [d]),
        xs = p.useCallback(async () => {
            const U = Date.now();
            if (!(d || !Bee({
                    pending: ps.current,
                    lastStartedAt: Si.current,
                    now: U
                }))) {
                ps.current = !0, Si.current = U, ++xn.current, lr(!1), Ps(!0), wn(null);
                try {
                    const be = await oauthAccountsResources.listUsageWindowsAll();
                    Ms.current = be.usage_windows ?? {}, m(qe => qe.map(lt => {
                        const Vt = Ms.current[lt.id];
                        return Vt ? {
                            ...lt,
                            usage_windows: Vt
                        } : lt
                    }))
                } catch (be) {
                    wn(be instanceof Error ? be.message : "Failed to load all account usage windows")
                } finally {
                    ps.current = !1, Ps(!1)
                }
            }
        }, [d]),
        Ls = p.useRef(0),
        _a = p.useCallback(async (options: { silent?: boolean } = {}) => {
            const U = ++Ls.current;
            if (!d) {
                D({
                    scope: b,
                    loading: !options.silent,
                    error: null
                });
                try {
                    const be = await oauthAccountsResources.listTodaySummary();
                    if (U !== Ls.current) return;
                    j({
                        scope: b,
                        value: be
                    }), D({
                        scope: b,
                        loading: !1,
                        error: null
                    })
                } catch (be) {
                    if (U !== Ls.current) return;
                    D({
                        scope: b,
                        loading: !1,
                        error: be instanceof Error ? be.message : "额度统计加载失败"
                    })
                }
            }
        }, [d, b]),
        ea = p.useRef(0),
        ki = p.useCallback(async () => {
            if (d) return;
            const U = ++ea.current;
            await Promise.all([
                (async () => {
                    // A failed catalog read used to be swallowed, leaving every
                    // chip on the id prefix until the next manual refresh.
                    for (let attempt = 0; attempt < 3; attempt++) {
                        try {
                            const value = await groupResources.list();
                            if (U === ea.current) g(value.items ?? []);
                            return;
                        } catch {
                            if (U !== ea.current) return;
                            await new Promise(resolve => window.setTimeout(resolve, 1500 * (attempt + 1)));
                            if (U !== ea.current) return;
                        }
                    }
                })(),
                _a(),
                u ? vendorsResources.list().then(value => {
                    if (U !== ea.current) return;
                    _(a && e ? [{ id: e.id, username: `${e.username}（我）`, email: e.email, status: e.status as string | undefined,
                        vendor_role: e.vendor_role ?? "admin", parent_vendor_name: null }, ...value.items ?? []] : value.items ?? []);
                }).catch(() => undefined) : Promise.resolve(),
                r ? oauthAccountsResources.listPoolSummary().then(value => { if (U === ea.current) M(value); }).catch(() => undefined) : Promise.resolve()
            ]);
        }, [u, d, r, a, b, e?.username, e?.email, e?.status, _a]),
        gs = p.useRef(0),
        ta = p.useCallback(async () => {
            if (d) return;
            const U = ++gs.current;
            try {
                const be = await oauthAccountsResources.listEffectiveCapacity();
                if (U !== gs.current) return;
                G(be), K(!1)
            } catch {
                if (U !== gs.current) return;
                K(!0)
            }
        }, [d, b]);
    p.useEffect(() => {
        if (d) return;
        ta();
        const U = window.setInterval(() => {
            document.visibilityState === "visible" && ta()
        }, Eee);
        return () => window.clearInterval(U)
    }, [d, ta]);
    const Vs = p.useRef(0),
        Gt = p.useCallback(async (U: { silent?: boolean } = {}) => {
            const be = ++Vs.current;
            const requestRevision = consoleApi.getCacheRevision();
            listRequest.current?.abort();
            const controller = new AbortController();
            listRequest.current = controller;
            ++xn.current, lr(!1), U.silent || sr(!0), wn(null);
            try {
                const qe = await oauthAccountsResources.list(Nr, controller.signal);
                if (controller.signal.aborted || be !== Vs.current) return;
                setListDataScope(b); setListVerified(requestRevision === consoleApi.getCacheRevision());
                lastList.current = { scope: b, query: Nr, value: qe, revision: requestRevision, capturedAt: Date.now() };
                setReportMetadata({ report_generated_at: qe.report_generated_at, report_stale: qe.report_stale, report_refreshing: qe.report_refreshing });
                setModelUsageSeed(qe.model_usage ? { scope: b, key: `${u ? _e : ""}:${(qe.accounts ?? []).map(account => account.id).join(",")}`, value: qe.model_usage } : null);
                if (jk(qe) && yd(), m((qe.accounts ?? []).map(lt => {
                        const Vt = Ms.current[lt.id];
                        return Vt ? {
                            ...lt,
                            usage_windows: Vt
                        } : lt
                    })), I(qe.summary ?? null), setListLoaded(!0), qe.pagination) {
                    const lt = qe.pagination.page;
                    Y(qe.pagination), q(Vt => Vt === lt ? Vt : lt)
                }
            } catch (qe) {
                if (!controller.signal.aborted && be === Vs.current && qe instanceof Ia && [401, 403, 404].includes(qe.status)) {
                    Ls.current += 1; ea.current += 1; gs.current += 1;
                    clearAccountPoolSessionCache(); m([]); I(null); setListDataScope(''); setListVerified(false); setListLoaded(false); setModelUsageSeed(null); setReportMetadata(null); lastList.current = null;
                    j(null); D(null); M(null); G(null); kt(new Set()); Hr(false); Cn(null);
                }
                !controller.signal.aborted && be === Vs.current && wn(qe instanceof Error ? qe.message : "Failed to load accounts")
            } finally {
                !controller.signal.aborted && be === Vs.current && sr(!1)
                if (listRequest.current === controller) listRequest.current = null;
            }
        }, [Nr, b, u, _e]);
    p.useLayoutEffect(() => {
        const restoring = restoringOwner.current;
        restoringOwner.current = null;
        if (restoring?.scope === b && restoring.owner === _e) return () => listRequest.current?.abort();
        m([]); I(null); setListLoaded(false); setListDataScope(''); setListVerified(false); setModelUsageSeed(null); setReportMetadata(null); Ms.current = {}; kt(new Set()); lastList.current = null;
        return () => { listRequest.current?.abort(); };
    }, [b, _e]);
    p.useLayoutEffect(() => {
        ea.current += 1; Ls.current += 1; gs.current += 1;
        setGroupState({ scope: b, items: groupCatalogCache.get(b) ?? [], loaded: groupCatalogCache.has(b) }); _([]); M(null); G(null); K(false); j(null); D(null);
        return () => { ea.current += 1; Ls.current += 1; gs.current += 1; };
    }, [b]);
    const canRestore = !authLoading && consoleApi.isPrincipalVerified(e?.id);
    const sessionBinding = consoleApi.getSessionBinding();
    const persistentScope = canRestore && sessionBinding ? JSON.stringify([sessionBinding, accountDetailScope(e, 0)]) : '';
    p.useLayoutEffect(() => {
        if (!persistentScope || d) return;
        const saved = readAccountPoolSessionCache(persistentScope);
        if (!saved) return;
        const query = new URLSearchParams(saved.query);
        if (query.get('page_mode') !== '1') return;
        const page = Number(query.get('page')), size = Number(query.get('page_size'));
        if (!Number.isInteger(page) || page < 1 || !uj.includes(size)) return;
        q(page); ke(size); L(query.get('query') ?? ''); setSearchQuery(query.get('query') ?? '');
        re(query.get('created_from') ?? ''); ye(query.get('created_to') ?? ''); We(query.get('group') ?? '');
        if (u) {
            const owner = query.get('owner') ?? '';
            if (owner !== _e) restoringOwner.current = { scope: b, owner };
            Te(owner);
        }
        Z(query.get('status') ?? 'all'); Ue(query.get('recovery_window') ?? 'all'); $e(query.get('fable_recovery_window') ?? 'all');
        ct({ key: query.get('sort') ?? 'today_cost', direction: query.get('direction') === 'asc' ? 'asc' : 'desc' });
        m(saved.list.accounts ?? []); I(saved.list.summary ?? null); setListLoaded(true); setListDataScope(b); setListVerified(false);
        setReportMetadata({ report_generated_at: saved.list.report_generated_at, report_stale: true, report_refreshing: true });
        if (saved.list.pagination) Y(saved.list.pagination);
        setModelUsageSeed(saved.list.model_usage ? { scope: b, key: `${u ? query.get('owner') ?? '' : ''}:${(saved.list.accounts ?? []).map(row => row.id).join(',')}`, value: saved.list.model_usage } : null);
        if (saved.today) j({ scope: b, value: { ...saved.today, report_stale: true, report_refreshing: true } });
    }, [b, persistentScope]);
    p.useEffect(() => {
        const saved = lastList.current;
        if (!persistentScope || !listVerified || listDataScope !== b || !saved || saved.scope !== b || saved.query !== Nr || saved.revision !== consoleApi.getCacheRevision()) return;
        writeAccountPoolSessionCache(persistentScope, Nr, saved.value, O ?? undefined, saved.capturedAt);
    }, [persistentScope, listVerified, listDataScope, b, Nr, O, modelUsageSeed, reportMetadata]);
    p.useEffect(() => {
        void Gt();
        return () => { listRequest.current?.abort(); };
    }, [Gt]), p.useEffect(() => {
        ki()
    }, [ki]), p.useEffect(() => {}, [Gt]), p.useEffect(() => {
        if (!gt || !["queued", "running"].includes(gt.status)) return;
        let U = !1;
        const be = async () => {
            try {
                const lt = await oauthAccountsResources.getBulkRefreshById(gt.id);
                if (U) return;
                ne(lt), ["queued", "running"].includes(lt.status) || await Gt({
                    silent: !0
                })
            } catch (lt) {
                U || wn(lt instanceof Error ? lt.message : "Failed to load bulk refresh progress")
            }
        };
        be();
        const qe = window.setInterval(() => void be(), 1500);
        return () => {
            U = !0, window.clearInterval(qe)
        }
    }, [gt == null ? void 0 : gt.id, gt == null ? void 0 : gt.status, Gt]), p.useEffect(() => {
        if (!je || !["queued", "running"].includes(je.status)) return;
        let U = !1;
        const be = async () => {
            try {
                const lt = await oauthAccountsResources.getBulkInferenceBackendById(je.id);
                if (U) return;
                Je(lt), ["queued", "running"].includes(lt.status) || await Gt({
                    silent: !0
                })
            } catch (lt) {
                U || wn(lt instanceof Error ? lt.message : "Failed to load backend switch progress")
            }
        };
        be();
        const qe = window.setInterval(() => void be(), 1500);
        return () => {
            U = !0, window.clearInterval(qe)
        }
    }, [je == null ? void 0 : je.id, je == null ? void 0 : je.status, Gt]), p.useEffect(() => {
        kt(U => {
            if (U.size === 0) return U;
            const be = new Set(h.map(lt => lt.id)),
                qe = new Set([...U].filter(lt => be.has(lt)));
            return qe.size === U.size ? U : qe
        })
    }, [h]);
    const Dn = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.rpm) ?? 0)
        }, 0), [h]),
        Ni = !d && P ? P.rpm : Dn,
        hi = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.daily_cost) ?? 0)
        }, 0), [h]),
        Mi = fV(O == null ? void 0 : O.total_cost, (P == null ? void 0 : P.daily_cost) ?? hi),
        ar = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.concurrent) ?? 0)
        }, 0), [h]),
        ce = !d && P ? P.concurrent : ar,
        Ot = !d && P ? P.available_accounts : h.filter(U => {
            var be;
            return U.status === "active" && !((be = U.stats) != null && be.cooldown)
        }).length,
        Ft = !d && P ? P.cooldown_accounts : h.filter(U => {
            var be;
            return (be = U.stats) == null ? void 0 : be.cooldown
        }).length,
        Ht = !d && P ? P.total_rows : h.length,
        In = V === "upstream" ? O == null ? void 0 : O.cache_hit_rate_upstream : O == null ? void 0 : O.cache_hit_rate_client,
        ya = typeof In == "number" ? `${(In*100).toFixed(1)}%` : "—",
        Rs = V === "upstream" ? "今日 · 上游" : "今日 · 计费",
        jn = p.useMemo(() => {
            const U = (rn: number | null) => typeof rn == "number" && Number.isFinite(rn) ? `${rn.toFixed(2)} 个` : "--";
            if (!z) return {
                fable: R ? "--" : "—",
                nonFable: R ? "--" : "—",
                hint: R ? "读取失败" : "剩余额度折合",
                tone: R ? "err" : void 0,
                title: void 0
            };
            const be = z.quota_detail_failures > 0,
                qe = z.missing_quota_accounts,
                lt = [];
            z.effective_fable_accounts === null ? lt.push("额度读取全部失败") : be ? lt.push(`部分数据 · ${z.quota_detail_failures} 失败`) : lt.push("剩余额度折合"), qe > 0 && lt.push(`${qe} 无额度数据`);
            const Vt = new Date(z.collected_at),
                Bs = [`可用账号 ${z.eligible_accounts} · 参与统计 ${z.counted_accounts}`, `读取失败 ${z.quota_detail_failures} · 无额度数据(按满额计) ${qe}`, Number.isNaN(Vt.getTime()) ? null : `采集于 ${Vt.toLocaleString()}`, z.oldest_utilization_updated_at ? `最旧额度更新 ${new Date(z.oldest_utilization_updated_at).toLocaleString()}` : null].filter(rn => !!rn);
            return {
                fable: U(z.effective_fable_accounts),
                nonFable: U(z.effective_non_fable_accounts),
                hint: lt.join(" · "),
                tone: z.effective_fable_accounts === null || be ? "warn" : void 0,
                title: Bs.join(`
`)
            }
        }, [z, R]),
        fi = p.useMemo(() => d ? uV(h, {
            query: X,
            statusFilter: Zr,
            recoveryWindow: le,
            fableRecoveryWindow: Ze
        }) : h, [h, X, Zr, le, Ze, d]),
        Li = p.useMemo(() => d ? pV(fi, Pr) : fi, [Pr, d, fi]),
        jl = p.useMemo(() => vV(Li, mt, pe), [Li, mt, pe]),
        Fn = d ? jl : {
            page: $.page,
            pageSize: $.page_size,
            totalRows: $.total_rows,
            totalPages: $.total_pages,
            from: $.from,
            to: $.to
        },
        Ri = d ? Li : h,
        [jo, cs] = p.useState(0),
        // Avoid starting a whole-pool model-usage request while the first page
        // is still unknown. An actually empty completed page may still request
        // its owner-scoped summary, as before.
        hr = W4(Ri.map(U => U.id), u ? _e : "", !d && (Ri.length > 0 || !tr && P !== null), jo, modelUsageSeed?.scope === b ? modelUsageSeed : undefined),
        ur = p.useMemo(() => managementReady ? h.filter(U => U.can_manage !== !1 && wt.has(U.id)) : [], [h, wt, managementReady]),
        ra = managementReady ? Ri.filter(U => U.can_manage !== !1) : [],
        jc = ra.length > 0 && ra.every(U => wt.has(U.id));

    useAccountReportUpdates(`${b}:${Nr}`, !!e?.id && !d, async () => {
        // Keep the visible cards while the worker's new report is fetched. A
        // notification must not interrupt a user-initiated page/filter read.
        if (listRequest.current) return;
        const identity = ea.current;
        await Promise.all([Gt({ silent: true }), _a({ silent: true }),
            r ? oauthAccountsResources.listPoolSummary().then(value => { if (identity === ea.current) M(value); }).catch(() => undefined) : Promise.resolve()]);
    });

    function vs() {
        q(1)
    }

    function Ei(U: string) {
        d || (Cn(U), Hr(!0))
    }

    function ee() {
        Hr(!1)
    }

    function Ae(U: string, be: boolean) {
        if (!managementReady) return;
        var qe;
        be && ((qe = h.find(lt => lt.id === U)) == null ? void 0 : qe.can_manage) === !1 || kt(lt => {
            const Vt = new Set(lt);
            return be ? Vt.add(U) : Vt.delete(U), Vt
        })
    }

    function Xe(U: boolean) {
        if (!managementReady) return;
        kt(be => {
            const qe = new Set(be);
            for (const lt of ra) U ? qe.add(lt.id) : qe.delete(lt.id);
            return qe
        })
    }

    function Ve(U: string, be: boolean) {
        dj.includes(U) || dt(qe => {
            const lt = be ? [...qe, U] : qe.filter(Vt => Vt !== U);
            return hj(lt)
        })
    }

    function nn(U: string) {
        vs(), ct(be => !be || be.key !== U ? {
            key: U,
            direction: "desc"
        } : {
            key: U,
            direction: be.direction === "desc" ? "asc" : "desc"
        })
    }

    function en(U: string) {
        const be = Number(U);
        ke(uj.includes(be) ? be : Xp), vs()
    }

    function qt(U: string, be: ReactNode) {
        const qe = (Pr == null ? void 0 : Pr.key) === U;
        return <button type={"button"} onClick={lt => {
                lt.stopPropagation(), nn(U)
            }} className={`inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[12px] ${qe?"text-[var(--ink)]":"text-[var(--ink-3)] hover:text-[var(--ink)]"}`}>{be}{<span className={"text-[12px]"}>{qe ? (Pr == null ? void 0 : Pr.direction) === "desc" ? "↓" : "↑" : "↕"}</span>}</button>
    }
    async function $n() {
        if (!managementReady) return;
        if (!(er || Ed(Nt))) {
            Rt(!0), Zt("");
            try {
                await oauthAccountsResources.createBulkSystemRewrite({
                        account_ids: ur.map(U => U.id),
                        mode: br,
                        enabled: Fr,
                        rules: Nt
                    }), mr(!1), kt(new Set), await Gt()
            } catch (U) {
                Zt(U instanceof Error ? U.message : "保存失败")
            } finally {
                Rt(!1)
            }
        }
    }

    function mi() {
        if (!managementReady) return;
        if (ur.length === 0) return;
        if (aV(ur)) {
            At.alert("OAuth 账号和 API Key 账号的默认策略不同。请按账号类型分开选择后再统一覆盖策略。", {
                title: "不能混合覆盖"
            });
            return
        }
        if (jV(ur)) {
            At.alert("Native 与 Docker 账号的会话和代理策略不同。请按推理后端分开选择后再统一覆盖策略。", {
                title: "不能混合覆盖"
            });
            return
        }
        const U = ur[0]!,
            be = U.auth_kind === "api_key" ? "api_key" : "oauth";
        kr(be), Xt(Gi(U.inference_backend)), Qt(U.provider), Yr(xee(U)), Ar(Nee(be, U.options)), st(!1);
        const qe = Array.isArray(U.group_ids) && U.group_ids.length > 0 ? U.group_ids : U.group_id ? [U.group_id] : [];
        pr(qe), Tr(""), Bt(!0)
    }
    async function qa() {
        if (!managementReady) return;
        if (!(ur.length === 0 || er)) {
            if (se) {
                const U = _V(e, yt);
                if (U) {
                    Tr(U);
                    return
                }
            }
            Rt(!0), Tr("");
            try {
                const U = gee(at, En, se, yt, {
                    vendorLimited: r
                });
                await oauthAccountsResources.createBulkUpdate({
                        account_ids: ur.map(be => be.id),
                        updates: U
                    }), Bt(!1), kt(new Set), await Gt()
            } catch (U) {
                UB(U as { code?: unknown } | null) && (yd(), Bt(!1)), wn(U instanceof Error ? U.message : "Failed to bulk update accounts")
            } finally {
                Rt(!1)
            }
        }
    }
    async function tn() {
        if (!managementReady) return;
        if (!(!o.canEditOwner || ur.length === 0 || er || zr === Bf)) {
            Rt(!0), wn(null);
            try {
                await oauthAccountsResources.createBulkAssignOwner({
                        account_ids: ur.map(U => U.id),
                        owner_user_id: zr || null
                    }), Ur(!1), kt(new Set), await Gt()
            } catch (U) {
                wn(U instanceof Error ? U.message : "Failed to assign account owner")
            } finally {
                Rt(!1)
            }
        }
    }

    function na() {
        if (!managementReady) return;
        !o.canEditOwner || ur.length === 0 || (Jt(lV(ur)), Ur(!0))
    }

    function Jd() {
        if (!managementReady) return;
        ur.length === 0 || er || Be(ur.map(({
            id: U,
            name: be,
            status: qe
        }) => ({
            id: U,
            name: be,
            status: qe
        })))
    }
    async function Tu(U: boolean) {
        if (!managementReady) return;
        if (!(!(pn != null && pn.length) || er)) {
            Rt(!0);
            try {
                await VF(Q, {
                    mode: "bulk",
                    ids: pn.map(be => be.id)
                }, U), Be(null), kt(new Set), await Gt()
            } finally {
                Rt(!1)
            }
        }
    }
    async function Wf() {
        if (!managementReady) return;
        if (!(ur.length === 0 || er)) {
            if (ur.some(U => (U.auth_kind ?? "oauth") === "api_key")) {
                await At.alert("批量 Refresh 仅支持 OAuth 账号。请取消选择 API Key 账号后重试。", {
                    title: "不能 Refresh API Key"
                });
                return
            }
            if (ur.some(U => U.oauth_credential_kind === "long_lived_access" || U.oauth_credential_kind === "session_access")) {
                await At.alert("OAT / SI 不支持批量刷新。SI 可在账号详情单独尝试续期；OAT 请重新授权或导入新的凭证。", {
                    title: "不能刷新访问凭证"
                });
                return
            }
            Et(!0)
        }
    }
    async function Jf({
        force: U,
        includeDisabled: be
    }: { force: boolean; includeDisabled: boolean }) {
        if (!managementReady) return;
        if (!(ur.length === 0 || er)) {
            Rt(!0), wn(null);
            try {
                const qe = await oauthAccountsResources.createBulkRefresh({
                        account_ids: ur.map(Vt => Vt.id),
                        include_disabled: be,
                        force: U
                    });
                Et(!1);
                const lt = await oauthAccountsResources.getBulkRefreshById(qe.run_id);
                ne(lt), kt(new Set)
            } catch (qe) {
                wn(qe instanceof Error ? qe.message : "Failed to start bulk refresh")
            } finally {
                Rt(!1)
            }
        }
    }
    async function So(U: string) {
        var Bs;
        if (!managementReady) return;
        if (ur.length === 0 || er || je !== null) return;
        if (ur.some(rn => rn.provider === "openai")) {
            await At.alert("所选账号包含 OpenAI 类型账号，请去除后再操作。", {
                title: "不支持 OpenAI 账号"
            });
            return
        }
        const be = ur.filter(rn => Gi(rn.inference_backend) === U ? !0 : U !== "docker" ? !1 : (rn.auth_kind ?? "oauth") === "api_key" ? !0 : !Number.isInteger(rn.max_sessions) || rn.max_sessions < 1 || rn.max_sessions > 100).length,
            qe = Cd(U),
            lt = U === "docker" ? `· 网关会为这些账号启动 claude-inject 容器
· 当前出口代理将被清空，需重新选择 docker 代理
· max_sessions 将作为容器会话数上限` : `· 这些账号的 claude-inject 容器将被移除
· 已绑定的机器码与 docker 出口代理将被清空`;
        if (await At.confirm(`将选中的 ${ur.length} 个账号切换到 ${qe} 运行时？

${lt}

服务端并发度为 10，容器实际收敛滞后一个 reconcile 周期。` + (be > 0 ? `
其中 ${be} 个不适用，将被跳过。` : ""), {
                title: `切换到 ${qe} 运行时`,
                okLabel: "开始切换",
                danger: U === "native"
            })) {
            Rt(!0), wn(null);
            try {
                const rn = await oauthAccountsResources.createBulkInferenceBackend({
                            account_ids: ur.map(Ka => Ka.id),
                            target_backend: U
                        }),
                    Ca = await oauthAccountsResources.getBulkInferenceBackendById(rn.run_id);
                Je(Ca), kt(new Set)
            } catch (rn) {
                const Ca = rn instanceof Ia && rn.status === 409 ? (Bs = (rn.detail as { active_run_id?: string } | null)) == null ? void 0 : Bs.active_run_id : void 0;
                if (Ca) try {
                    const Ka = await oauthAccountsResources.getBulkInferenceBackendById(Ca);
                    Je(Ka), Rt(!1);
                    return
                } catch {}
                wn(rn instanceof Error ? rn.message : "Failed to start backend switch")
            } finally {
                Rt(!1)
            }
        }
    }
    const Sl: ConsoleColumn<AccountRecord>[] = [{
            key: "select",
            header: <ConsoleCheckbox checked={jc} onChange={U => Xe(U.target.checked)} onClick={U => U.stopPropagation()} disabled={!managementReady} aria-label={"选择当前页"} />,
            className: "relative w-[38px]",
            render: U => <Fragment>{<Components.u3 provider={U.provider} />}{Gi(U.inference_backend) === "docker" && <Components.d3 />}{<ConsoleCheckbox checked={U.can_manage !== !1 && wt.has(U.id)} disabled={!managementReady || U.can_manage === !1} onChange={be => Ae(U.id, be.target.checked)} onClick={be => be.stopPropagation()} aria-label={`选择 ${U.name}`} />}</Fragment>
        }, {
            key: "name",
            header: qt("name", "账号"),
            render: U => <div className={"flex items-center gap-2 min-w-0"}>{<Components.XB name={U.name} type={U.account_type} />}{<div className={"flex flex-col min-w-0"}>{<span className={"font-medium text-[14px] text-[var(--ink)] truncate"}>{U.name}</span>}{<span className={"text-[12px] text-[var(--ink-3)] truncate"}>{U.email || `${U.account_type??"-"}${U.weight!=null?` · w${U.weight}`:""}`}</span>}</div>}</div>
        }, {
            key: "group",
            header: "分组",
            className: "whitespace-nowrap",
            style: {
                minWidth: "120px"
            },
            render: U => {
                const be = Array.isArray(U.group_ids) && U.group_ids.length > 0 ? U.group_ids : U.group_id ? [U.group_id] : [];
                return be.length === 0 ? <GroupBadge id={null} name={null} /> : <span className={"inline-flex flex-wrap gap-1"}>{be.map((qe, lt) => {
                        const Vt = x.find(Bs => Bs.id === qe);
                        return <GroupBadge id={qe} name={(Vt == null ? void 0 : Vt.name) ?? null} color={(Vt == null ? void 0 : Vt.color) ?? null} pending={!groupsLoaded} key={lt} />
                    })}</span>
            }
        }, ...u ? [{
            key: "owner",
            header: "归属",
            className: "whitespace-nowrap",
            render: (U: AccountRecord) => {
                const be = U.owner_user_id ? B.find(qe => qe.id === U.owner_user_id) : null;
                return U.owner_user_id ? <span className={"text-[12.5px] text-[var(--ink-2)]"}>{(be == null ? void 0 : be.username) ?? U.owner_user_id}</span> : <ConsoleBadge tone={"mute"}>{"平台"}</ConsoleBadge>
            }
        }] : [], {
            key: "status",
            header: qt("status", "状态"),
            render: U => {
                const be = U.provider !== "openai" && U.auth_kind !== "api_key" ? hd(U.subscription_info) : ux(U.account_type);
                return <div className={"flex items-center gap-1"}>{<ConsoleBadge tone={eS(U.status)}>{tS(U.status)}</ConsoleBadge>}{["token_error", "revoked", "identity_verification_required"].includes(U.health_status) && <ConsoleBadge tone={"err"}>{rS(U.health_status)}</ConsoleBadge>}{<ConsoleBadge tone={Gi(U.inference_backend) === "docker" ? "info" : "mute"}>{Cd(U.inference_backend)}</ConsoleBadge>}{be && <ConsoleBadge tone={"mute"}>{be}</ConsoleBadge>}{U.status === "active" && U.stats.cooldown && <ConsoleBadge tone={"warn"}>{"冷却"}</ConsoleBadge>}{o6(U)}</div>
            }
        }, {
            key: "rpm",
            header: qt("rpm", "RPM"),
            render: U => {
                const be = U.stats.rpm ?? 0,
                    qe = U.max_rpm ?? 0,
                    lt = qe > 0 && be >= qe ? "err" : qe > 0 && be / qe >= .8 ? "warn" : "ok";
                return <span className={"inline-flex items-center gap-1.5"}>{<span className={"w-1.5 h-1.5 rounded-full shrink-0"} style={{
                            background: `var(--${lt})`
                        }} />}{<span className={"tabular-nums text-[13px] text-[var(--ink)]"}>{be.toLocaleString()}</span>}{qe > 0 && <span className={"tabular-nums text-[12px] text-[var(--ink-3)]"}>{"/"}{qe}</span>}</span>
            }
        }, {
            key: "concurrent",
            header: qt("concurrent", "并发"),
            render: U => {
                const be = U.stats.concurrent ?? 0,
                    qe = U.max_concurrent ?? 0,
                    lt = qe > 0 && be >= qe ? "err" : qe > 0 && be / qe >= .8 ? "warn" : "ok";
                return <span className={"inline-flex items-center gap-1.5"}>{<span className={"w-1.5 h-1.5 rounded-full shrink-0"} style={{
                            background: `var(--${lt})`
                        }} />}{<span className={"tabular-nums text-[13px] text-[var(--ink)]"}>{be.toLocaleString()}</span>}{qe > 0 && <span className={"tabular-nums text-[12px] text-[var(--ink-3)]"}>{"/"}{qe}</span>}</span>
            }
        }, {
            key: "today_cost",
            header: qt("today_cost", "今日额度"),
            render: U => {
                const be = U.stats.daily_cost ?? 0,
                    qe = Number(U.max_daily_cost ?? 0),
                    lt = qe > 0 ? be / qe : 0,
                    Vt = qe > 0 && lt >= 1 ? "err" : qe > 0 && lt >= .8 ? "warn" : "ok";
                return <span className={"inline-flex flex-col gap-1"}>{<span className={"inline-flex items-center gap-1.5"}>{<span className={"w-1.5 h-1.5 rounded-full shrink-0"} style={{
                                background: `var(--${Vt})`
                            }} />}{<span className={"tabular-nums text-[13px] text-[var(--ink)]"}>{JB(be)}</span>}{qe > 0 && <span className={"tabular-nums text-[12px] text-[var(--ink-3)]"}>{"/"}{JB(qe)}</span>}</span>}{<Components.c6 row={U} compact={!0} />}</span>
            }
        }, {
            key: "req_24h",
            header: qt("req_24h", "24h 请求"),
            render: U => <span className={"tabular-nums text-[13px]"}>{U.req_24h.toLocaleString()}</span>
        }, {
            key: "opus_usage",
            header: "Opus 已用额度",
            render: U => <Components._f usage={hr == null ? void 0 : hr.accounts[U.id]} model={"opus"} generatedAt={hr == null ? void 0 : hr.generated_at} />
        }, {
            key: "fable_usage",
            header: "Fable 已用额度",
            render: U => <Components._f usage={hr == null ? void 0 : hr.accounts[U.id]} model={"fable"} generatedAt={hr == null ? void 0 : hr.generated_at} />
        }, {
            key: "success",
            header: qt("success", "24h 成功率"),
            render: U => {
                if (U.req_24h === 0) return <span className={"text-[var(--ink-3)]"}>{"-"}</span>;
                const be = U.ok_24h / U.req_24h * 100,
                    qe = be >= 95 ? "ok" : be >= 80 ? "warn" : "err";
                return <ConsoleBadge tone={qe}>{be.toFixed(1)}{"%"}</ConsoleBadge>
            }
        }, {
            key: "limited_24h",
            header: qt("limited_24h", "24h 限流"),
            render: U => U.limited_24h > 0 ? <ConsoleBadge tone={"warn"}>{U.limited_24h}</ConsoleBadge> : <span className={"font-mono text-[var(--ink-3)]"}>{"0"}</span>
        }, {
            key: "slots",
            header: qt("slots", "会话"),
            render: U => {
                var Vt, Bs;
                const be = ((Vt = U.stats.session_slots) == null ? void 0 : Vt.used) ?? U.stats.active_sessions ?? 0,
                    qe = ((Bs = U.stats.session_slots) == null ? void 0 : Bs.max) ?? U.max_sessions ?? 0,
                    lt = J4(be, qe, s);
                return lt ? <span className={"inline-flex items-center gap-1.5"}>{<span className={"w-1.5 h-1.5 rounded-full shrink-0"} style={{
                            background: `var(--${lt.tone})`
                        }} />}{<span className={"text-[12.5px] text-[var(--ink-2)] tabular-nums"}>{lt.text}</span>}</span> : <span className={"text-[12.5px] text-[var(--ink-3)]"}>{"-"}</span>
            }
        }, {
            key: "disguise",
            header: "伪装",
            render: U => {
                const be = U.stats.disguise;
                return !be || !be.learned ? <ConsoleBadge tone={"mute"}>{"未学"}</ConsoleBadge> : <span className={"inline-flex items-center gap-1.5"}>{<ConsoleBadge tone={"ok"}>{"已学"}</ConsoleBadge>}{<span className={"text-[12.5px] text-[var(--ink-3)] tabular-nums"}>{be.tools_count}{" tools"}</span>}</span>
            }
        }, {
            key: "created_at",
            header: qt("created_at", "添加时间"),
            className: "whitespace-nowrap",
            render: U => <span className={"text-[12.5px] text-[var(--ink-3)]"}>{Zp(U.created_at)}</span>
        }, {
            key: "last_used",
            header: qt("last_used", "最近使用"),
            render: U => <span className={"text-[12.5px] text-[var(--ink-3)]"}>{U.last_used_at ? fo(U.last_used_at) : "-"}</span>
        }, {
            key: "action",
            header: "",
            render: U => <div className={"flex items-center gap-1 whitespace-nowrap"}>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={be => {
                        be.stopPropagation(), Ei(U.id)
                    }}>{"详情"}</ConsoleButton>}{managementReady && R0(e, U) && <ConsoleButton variant={"default"} size={"sm"} onClick={be => {
                        be.stopPropagation(), zt(U)
                    }}>{"重新授权"}</ConsoleButton>}</div>
        }],
        Vf: ConsoleColumn<AccountRecord>[] = [{
            key: Mh[0]!,
            header: qt("name", "账号（脱敏）"),
            className: "relative align-top",
            style: {
                minWidth: "190px"
            },
            render: U => {
                const be = U.provider !== "openai" && U.auth_kind !== "api_key" ? hd(U.subscription_info) : ux(U.account_type),
                    qe = U.email && U.email !== U.name ? U.email : null;
                return <Fragment>{<Components.u3 provider={U.provider} />}{Gi(U.inference_backend) === "docker" && <Components.d3 />}{<div className={"flex items-start gap-2.5 min-w-0"}>{<Components.XB name={U.name} type={U.account_type} size={32} />}{<div className={"min-w-0 space-y-1"}>{<div className={"truncate text-[14px] font-semibold text-[var(--ink)]"} title={U.name}>{U.name}</div>}{qe && <div className={"truncate text-[12px] text-[var(--ink-3)]"} title={qe}>{qe}</div>}{<div className={"flex flex-wrap items-center gap-1"}>{be && <ConsoleBadge tone={"mute"}>{be}</ConsoleBadge>}{<ConsoleBadge tone={"info"}>{U.auth_kind === "api_key" ? "API KEY" : U.oauth_credential_kind === "session_access" ? "SI" : U.oauth_credential_kind === "long_lived_access" ? "OAT" : "OAUTH"}</ConsoleBadge>}{<ConsoleBadge tone={Gi(U.inference_backend) === "docker" ? "info" : "mute"}>{Cd(U.inference_backend)}</ConsoleBadge>}</div>}</div>}</div>}</Fragment>
            }
        }, {
            key: Mh[1]!,
            header: qt("status", "状态"),
            className: "align-top",
            style: {
                minWidth: "150px"
            },
            render: U => <div className={"space-y-1.5"}>{<div className={"flex flex-wrap items-center gap-1"}>{<ConsoleBadge tone={eS(U.status)}>{tS(U.status)}</ConsoleBadge>}{<ConsoleBadge tone={wee(U.health_status)}>{rS(U.health_status)}</ConsoleBadge>}{(U.stats.errors ?? 0) > 0 && <ConsoleBadge tone={"err"}>{"错误 "}{U.stats.errors}</ConsoleBadge>}</div>}{U.status === "active" && U.stats.cooldown ? <div className={"text-[12px] leading-4 text-[var(--warn)]"}>{"冷却中"}{U.stats.cooldown_remaining_seconds > 0 ? ` · ${Lk(U.stats.cooldown_remaining_seconds)}` : ""}</div> : <div className={"text-[12px] leading-4 text-[var(--ink-3)]"}>{U.status === "active" ? "当前可参与调度" : "当前不参与调度"}</div>}{U.recovery_state && !["none", "idle"].includes(U.recovery_state) && <div className={"text-[12px] leading-4 text-[var(--ink-3)]"}>{"恢复："}{U.recovery_state}{typeof U.recovery_attempts == "number" ? ` · ${U.recovery_attempts}${U.max_retries>0?`/${U.max_retries}`:""}` : ""}</div>}</div>
        }, {
            key: Mh[2]!,
            header: "操作 / 形态",
            className: "align-top",
            style: {
                minWidth: "220px"
            },
            render: U => {
                const be = U.recent_request;
                return be ? <div className={"flex flex-col gap-1 min-w-0"}>{<div className={"flex items-center gap-1 min-w-0"}>{<ConsoleBadge tone={be.is_root ? "info" : "mute"}>{be.is_root ? "root" : "child"}</ConsoleBadge>}{be.request_family && <span className={"truncate text-[12px] text-[var(--ink-2)]"} title={be.request_family}>{be.request_family}</span>}</div>}{<span className={"truncate text-[12.5px] text-[var(--ink-2)]"} title={be.shape_profile || be.request_family || ""}>{be.shape_profile || be.request_family || "-"}</span>}{be.operation_id && <span className={"truncate text-[12px] text-[var(--ink-3)]"} title={be.operation_id}>{be.operation_id}</span>}</div> : <span className={"text-[var(--ink-3)]"}>{"暂无请求"}</span>
            }
        }, {
            key: Mh[3]!,
            header: "方法 + 路径",
            className: "align-top",
            style: {
                minWidth: "280px"
            },
            render: U => {
                const be = U.recent_request;
                return be ? <div className={"flex items-center gap-2 min-w-0"}>{<span className={"text-[12px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)] shrink-0"}>{be.method || "-"}</span>}{be.streaming === !0 ? <span className={"text-[12px] px-1.5 py-0.5 rounded border border-[var(--ink-2)] text-[var(--ink)] shrink-0"} title={"流式响应"}>{"流"}</span> : be.streaming === !1 ? <span className={"text-[12px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] shrink-0"} title={"非流式"}>{"静"}</span> : null}{<span className={"truncate text-[var(--ink)]"} title={be.path || ""}>{jee(be.path)}</span>}</div> : <span className={"text-[var(--ink-3)]"}>{"-"}</span>
            }
        }, {
            key: Mh[4]!,
            header: qt("slots", "会话"),
            className: "align-top",
            style: {
                minWidth: "105px"
            },
            render: U => {
                var lt, Vt;
                const be = ((lt = U.stats.session_slots) == null ? void 0 : lt.used) ?? U.stats.active_sessions ?? 0,
                    qe = ((Vt = U.stats.session_slots) == null ? void 0 : Vt.max) ?? U.max_sessions ?? 0;
                return <div className={"space-y-0.5"}>{<Components.$v label={"占用"} value={qe > 0 ? `${be} / ${qe}` : be.toLocaleString()} />}{<Components.$v label={"活跃"} value={(U.stats.active_sessions ?? 0).toLocaleString()} />}</div>
            }
        }, {
            key: Mh[5]!,
            header: qt("last_used", "时间"),
            className: "align-top whitespace-nowrap",
            style: {
                minWidth: "145px"
            },
            render: U => <div className={"space-y-0.5"}>{<Components.$v label={"最近"} value={U.last_used_at ? fo(U.last_used_at) : "从未使用"} />}{<Components.$v label={"添加"} value={Zp(U.created_at)} />}</div>
        }],
        Yf = d ? Vf : Sl.filter(U => U.key === "owner" || ve.includes(U.key as string)),
        ba = d ? "list" : Qe,
        Vd = d ? yee : Zk;
    // Tiles show skeleton values until their source has answered once; refreshes keep the last values.
    const listPending = !d && !listLoaded && !di,
        statsPending = !d && !O && !S,
        capacityPending = !d && !z && !R,
        pendingValue = (width: string) => <SkeletonText width={width} />,
        // Before the first list response: skeleton while it loads, a dash if it failed (never a fake 0).
        listPlaceholder = (width: string) => listPending ? pendingValue(width) : "—";
    return <div className={"max-w-[1280px] mx-auto space-y-6"}>{<header className={"flex items-end justify-between gap-4 flex-wrap"}>{<div>{<div className={"flex items-center gap-2"}>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"账号池"}</h1>}{d && <ConsoleBadge tone={"info"}>{"只读"}</ConsoleBadge>}</div>}{<p className={"text-[14px] text-[var(--ink-3)] mt-1"}>{d ? "只读观察 · 仅展示前 20 条数据 · 手动刷新 · 敏感信息已脱敏" : "OAuth 账号调度与健康 · 服务端分页 · 当前页用量异步加载"}</p>}</div>}{!d && <div className={"flex items-stretch gap-2 flex-wrap"}>{(!r || A) && <Components.da label={r ? "总池 RPM" : H || ue ? "日期范围内 RPM" : "全局 RPM"} value={!d && !listLoaded ? listPlaceholder("2em") : ((Yd = r ? E == null ? void 0 : E.global.rpm : Ni) == null ? void 0 : Yd.toLocaleString()) ?? "—"} hint={"最近 60s"} />}{r && <Components.da label={H || ue ? "日期范围内自身 RPM" : "自身 RPM"} value={!d && !listLoaded ? listPlaceholder("2em") : Ni.toLocaleString()} hint={"最近 60s"} />}{<Components.da label={a ? "今日自身额度" : r ? "今日自身额度" : "今日总额度"} value={statsPending && !P ? pendingValue("4em") : q4(Mi)} hint={"今日累计 (计费价)"} />}{<Components.da label={a ? "最近7日自身额度" : r ? "最近7日自身额度" : "最近7日总额度"} value={statsPending ? pendingValue("5em") : typeof(O == null ? void 0 : O.total_cost_7d) == "number" ? `$${O!.total_cost_7d!.toFixed(2)}` : "—"} hint={"近 7 日累计 (计费价)"} />}{<Components.da label={a ? "最近30日自身额度" : r ? "最近30日自身额度" : "最近30日总额度"} value={statsPending ? pendingValue("5em") : typeof(O == null ? void 0 : O.total_cost_30d) == "number" ? `$${O!.total_cost_30d!.toFixed(2)}` : "—"} hint={"近 30 日累计 (计费价)"} />}{<Components.da label={"平均倍率"} value={statsPending ? pendingValue("2em") : hV(O == null ? void 0 : O.avg_multiplier)} hint={"加权 · 今日"} />}{<Components.da label={"缓存命中率"} value={statsPending ? pendingValue("3em") : ya} hint={Rs} onClick={() => W(U => U === "upstream" ? "client" : "upstream")} title={"点击切换上游口径 / 计费口径"} />}{(!r || A) && <Components.da label={r ? "总池实时并发" : H || ue ? "日期范围内并发" : "实时并发"} value={!d && !listLoaded ? listPlaceholder("2em") : ((Xd = r ? E == null ? void 0 : E.global.concurrent : ce) == null ? void 0 : Xd.toLocaleString()) ?? "—"} hint={"当前在飞"} />}{r && <Components.da label={H || ue ? "日期范围内自身并发" : "自身实时并发"} value={!d && !listLoaded ? listPlaceholder("2em") : ce.toLocaleString()} hint={"当前在飞"} />}{r && A && <Components.da label={"号池可用账号"} value={!d && !listLoaded ? listPlaceholder("2em") : ((Qd = E == null ? void 0 : E.pool.available_accounts) == null ? void 0 : Qd.toLocaleString()) ?? "—"} hint={"当前可调度"} />}{<Components.da label={r ? a ? "自身可用账号" : "自身可用账号" : H || ue ? "日期范围内可用账号" : "可用账号"} value={!d && !listLoaded ? listPlaceholder("3em") : r ? ((Sc = E == null ? void 0 : E.own.available_accounts) == null ? void 0 : Sc.toLocaleString()) ?? "—" : `${Ot}/${Ht}`} hint={r ? "当前可调度" : void 0} />}{<Components.da label={r ? "自身 Fable 等效满额" : "Fable 等效满额"} value={capacityPending ? pendingValue("4em") : jn.fable} hint={jn.hint} tone={jn.tone} title={jn.title} />}{<Components.da label={r ? "自身非 Fable 等效满额" : "非 Fable 等效满额"} value={capacityPending ? pendingValue("4em") : jn.nonFable} hint={jn.hint} tone={jn.tone} title={jn.title} />}{<Components.da label={r ? "自身冷却中" : "冷却中"} value={!d && !listLoaded ? listPlaceholder("1.5em") : String(Ft)} tone={Ft > 0 ? "warn" : void 0} />}</div>}</header>}{!d && <AccountReportStatus report={reportMetadata ?? O} />}{!d && S && <div role={S ? "alert" : "status"} className={"flex items-center gap-3 text-[13px] text-[var(--ink-3)]"}>{<span>{N ? "额度统计加载中…" : S ? `额度统计加载失败：${S}` : "额度统计正在显示缓存数据。"}{S && O && " 已保留上次成功的统计。"}{(O == null ? void 0 : O.report_generated_at) && ` 统计时间：${Zp(O!.report_generated_at)}`}</span>}{!N && <ConsoleButton variant={"default"} size={"sm"} onClick={() => void _a()}>{"重试额度统计"}</ConsoleButton>}</div>}{!d && <Components.dx usage={hr == null ? void 0 : hr.summary} generatedAt={hr == null ? void 0 : hr.generated_at} loading={hr.loading || listPending} error={hr.error} message={hr.message} scopeLabel={"当前归属范围内全部账号（不随分页、搜索或状态筛选变化）"} onRefresh={() => cs(U => U + 1)} />}{<ConsoleToolbar>{<FieldLabel label={"搜索"}>{<ConsoleInput value={X} onChange={U => {
                        L(U.target.value)
                    }} placeholder={"账号名 / 邮箱…"} />}</FieldLabel>}{!d && <FieldLabel label={"分组"}>{<ConsoleSelect value={Re} onChange={U => {
                        We(U.target.value), vs()
                    }}>{<option value={""}>{"全部分组"}</option>}{<option value={"__none__"}>{"共享池（无分组）"}</option>}{x.map(U => <option value={U.id} key={U.id}>{U.name}</option>)}</ConsoleSelect>}</FieldLabel>}{u && <FieldLabel label={"归属"} className={"min-w-[240px]"}>{<Components.$B aria-label={"搜索归属"} value={_e} onChange={U => {
                        Te(U), vs()
                    }} emptyLabel={"全部归属"} searchPlaceholder={"搜索供应商"} options={oV(B, !a)} />}</FieldLabel>}{!d && <Fragment>{<FieldLabel label={"添加日期起（北京时间）"}>{<ConsoleInput type={"date"} aria-label={"添加开始日期"} value={H} max={ue || void 0} onChange={U => {
                            re(U.target.value), vs()
                        }} />}</FieldLabel>}{<FieldLabel label={"添加日期止（含当天）"}>{<ConsoleInput type={"date"} aria-label={"添加结束日期"} value={ue} min={H || void 0} onChange={U => {
                            ye(U.target.value), vs()
                        }} />}</FieldLabel>}{(H || ue) && <ConsoleButton variant={"ghost"} onClick={() => {
                        re(""), ye(""), vs()
                    }}>{"清除日期"}</ConsoleButton>}</Fragment>}{<FieldLabel label={"状态"}>{<ConsoleSelect value={Zr} onChange={U => {
                        Z(U.target.value), vs()
                    }}>{<option value={"all"}>{"全部"}</option>}{<option value={"available"}>{"可用"}</option>}{!d && <option value={"fable_available"}>{"可用（Fable 5 可用）"}</option>}{<option value={"active"}>{"启用"}</option>}{<option value={"cooldown"}>{"冷却中"}</option>}{<option value={"disabled"}>{"已停用"}</option>}{<option value={"error"}>{"异常"}</option>}{<option value={"token_error"}>{"Token 异常"}</option>}{<option value={"revoked"}>{"授权已撤销"}</option>}{<option value={"identity_verification_required"}>{"需身份验证"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"排序"}>{<ConsoleSelect value={bee(Pr)} onChange={U => {
                        ct(Cee(U.target.value)), vs()
                    }}>{Vd.map(U => <option value={U.value} key={U.value}>{U.label}</option>)}</ConsoleSelect>}</FieldLabel>}{!d && <FieldLabel label={"每页"}>{<ConsoleSelect value={String(pe)} onChange={U => en(U.target.value)}>{uj.map(U => <option value={U} key={U}>{U}{" 条"}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"账号冷却恢复"}>{<ConsoleSelect value={le} onChange={U => {
                        Ue(U.target.value), vs()
                    }}>{i3.map(U => <option value={U.value} key={U.value}>{U.label}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"Fable 5 恢复"}>{<ConsoleSelect value={Ze} onChange={U => {
                        $e(U.target.value), vs()
                    }}>{i3.map(U => <option value={U.value} key={U.value}>{U.label}</option>)}</ConsoleSelect>}</FieldLabel>}{t && <Link to={"/admin/alerts?tab=rules"} className={"inline-flex items-center border border-[var(--rule)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--ink)] rounded transition-colors hover:bg-[var(--rule-2)]"}>{"告警规则"}</Link>}{<div className={"ml-auto flex flex-wrap items-center justify-end gap-2 min-w-0"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{d ? `当前 ${fi.length} 条` : !d && !listLoaded ? listPlaceholder("8em") : `${Fn.totalRows>0?`${Fn.from}-${Fn.to} / `:""}筛选 ${Fn.totalRows} / ${H||ue?"日期范围内":"全部"} ${Ht}`}</span>}{!d && <Fragment>{ur.length > 0 && <div className={"inline-flex items-center gap-2 border border-[var(--rule)] bg-[var(--surface)] px-2 py-1 rounded"}>{<span className={"text-[12.5px] text-[var(--ink-2)]"}>{"已选 "}{ur.length}</span>}{o.canSwitchBackend && <Fragment>{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => void So("docker")} disabled={er || je !== null}>{"切换 Docker 运行时"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => void So("native")} disabled={er || je !== null}>{"切换 Native 运行时"}</ConsoleButton>}</Fragment>}{o.canEditOwner && <ConsoleButton size={"sm"} variant={"ghost"} onClick={na} disabled={er}>{"切换供应商"}</ConsoleButton>}{!r && <ConsoleButton size={"sm"} variant={"ghost"} disabled={er || ur.some(U => U.provider !== "anthropic")} onClick={() => {
                                Zt(""), mr(!0)
                            }}>{"System 重写"}</ConsoleButton>}{i && <ConsoleButton size={"sm"} variant={"ghost"} onClick={() => mi()} disabled={er}>{"统一覆盖策略"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => void Wf()} disabled={er}>{"批量 Refresh"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} onClick={Jd} disabled={er}>{"归档"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => kt(new Set)} disabled={er}>{"清空"}</ConsoleButton>}</div>}{<div className={"inline-flex border border-[var(--rule)] rounded overflow-hidden"}>{<button onClick={() => Ct("grid")} className={`px-2 py-1 text-[12.5px] ${Qe==="grid"?"bg-[var(--ink)] text-[var(--bg)]":"text-[var(--ink-2)] hover:bg-[var(--mute-bg)]"}`}>{"卡片"}</button>}{<button onClick={() => Ct("list")} className={`px-2 py-1 text-[12.5px] ${Qe==="list"?"bg-[var(--ink)] text-[var(--bg)]":"text-[var(--ink-2)] hover:bg-[var(--mute-bg)]"}`}>{"列表"}</button>}</div>}{ba === "list" && <div className={"relative"}>{<ConsoleButton variant={"default"} size={"sm"} onClick={() => jt(U => !U)}>{"列"}</ConsoleButton>}{rt && <div className={"absolute right-0 top-[calc(100%+4px)] z-30 w-[220px] border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] rounded p-2"}>{<div className={"text-[12px] text-[var(--ink-3)] px-1 pb-1"}>{"显示列"}</div>}{<div className={"grid grid-cols-1 gap-1"}>{uf.filter(U => U !== "select" && U !== "action").map(U => <ConsoleCheckbox label={_ee[U]} checked={ve.includes(U)} disabled={dj.includes(U)} onChange={be => Ve(U, be.target.checked)} key={U} />)}</div>}</div>}</div>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => Ne(!0)} disabled={!managementReady}>{"新建账号"}</ConsoleButton>}</Fragment>}{!d && <Fragment>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void Zi(h, {
                            showError: !0
                        })} disabled={!managementReady || tr || xr || Zn || h.length === 0}>{xr ? "本页用量加载中…" : "刷新本页用量"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void xs()} disabled={!managementReady || tr || xr || Zn || ((P == null ? void 0 : P.total_rows) ?? 0) === 0}>{Zn ? "全部用量加载中…" : "刷新全部用量"}</ConsoleButton>}{canClearAllFailures && <ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void clearAllFailureHistory()} disabled={!managementReady || tr || clearingAllFailures}>{clearingAllFailures ? "清空中…" : "清空全部失败历史"}</ConsoleButton>}</Fragment>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => {
                        Gt(), ki()
                    }} disabled={tr}>{"刷新列表"}</ConsoleButton>}</div>}</ConsoleToolbar>}{di && fi.length > 0 && <div className={"border border-[var(--err)] text-[var(--err)] p-2 text-[13px] rounded"}>{di}</div>}{ba === "grid" ? fi.length === 0 ? tr || listPending ? <SkeletonRegion label={"正在加载账号"} className={"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"}>{Array.from({ length: Math.min(pe, 6) }, (_, index) => <AccountCardSkeleton key={index} />)}</SkeletonRegion> : di ? <LoadError title={"账号列表加载失败"} message={di} onRetry={() => void Gt()} /> : <div className={"border border-[var(--rule)] bg-[var(--surface)] p-6 text-[14px] text-[var(--ink-3)] text-center rounded-2xl shadow-[var(--shadow-xs)]"}>{"没有匹配的账号。"}</div> : <div className={"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"}>{Ri.map(U => <Components.Tee row={U} modelUsage={hr == null ? void 0 : hr.accounts[U.id]} modelUsageGeneratedAt={hr == null ? void 0 : hr.generated_at} modelUsageLoading={hr.loading && !(hr == null ? void 0 : hr.accounts[U.id])} usageLoading={xr && !U.usage_windows} groups={x} groupsPending={!groupsLoaded} onOpen={() => Ei(U.id)} onReauthorize={managementReady && R0(e, U) ? () => zt(U) : void 0} selectable={managementReady && o.canEditOwner && U.can_manage !== !1} selected={wt.has(U.id)} onSelect={be => Ae(U.id, be)} accountPolicyVisible={s && managementReady} key={U.id} />)}</div> : <div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<AccountTable rows={Ri} columns={Yf} onRowClick={d ? void 0 : U => Ei(U.id)} density={d ? "comfortable" : "default"} emptyLabel={"没有匹配的账号。"} loading={listPending || tr && !listLoaded} skeletonRows={Math.min(pe, 10)} error={di} onRetry={() => void Gt()} />}</div>}{!d && Fn.totalRows > pe && <div className={"flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-3)]"}>{<span>{"第 "}{Fn.page}{" / "}{Fn.totalPages}{" 页 · 本页 "}{Ri.length}{" 条 · "}{Fn.from}{"-"}{Fn.to}{" / "}{Fn.totalRows}</span>}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"ghost"} size={"sm"} disabled={tr || Fn.page <= 1} onClick={() => q(U => Math.max(1, U - 1))}>{"上一页"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} disabled={tr || Fn.page >= Fn.totalPages} onClick={() => q(U => Math.min(Fn.totalPages, U + 1))}>{"下一页"}</ConsoleButton>}</div>}</div>}{!d && <Fragment>{managementReady && ht && R0(e, ht) && <Components.r6 open={!0} accountId={ht.id} accountName={ht.name} provider={ht.provider === "openai" ? "openai" : "anthropic"} credentialKind={ht.oauth_credential_kind ?? null} inferenceBackend={Gi(ht.inference_backend)} onClose={() => zt(null)} onSuccess={() => {
                    zt(null), Gt()
                }} />}{pn && <Components.JF accounts={pn} mode={"bulk"} busy={er} onClose={() => Be(null)} onConfirm={Tu} />}{xt && it !== null && <Components.GZ accountId={it} readOnly={!managementReady || ((kc = h.find(U => U.id === it)) == null ? void 0 : kc.can_manage) === !1} initialSnapshot={listDataScope === b && e?.id && h.some(row => row.id === it) ? { account: h.find(row => row.id === it)!, modelUsage: hr.accounts[it], modelUsageGeneratedAt: hr.generated_at, report: reportMetadata, scopeKey: listDataScope, identityRevision, actorId: e.id } : null} groups={x} open={xt && it !== null} onClose={ee} onChange={() => void Gt()} canSwitchBackend={o.canSwitchBackend} groupSelectionRequired={o.groupSelectionRequired} />}{Wt && <Components.fee open={Wt} onClose={() => Ne(!1)} onSuccess={() => {
                    Ne(!1), Gt()
                }} groups={x} canSwitchBackend={o.canSwitchBackend} groupSelectionRequired={o.groupSelectionRequired} vendorLimitedPolicy={r} accountPolicyVisible={s} accountPolicyEditable={i} />}{<ConsoleModal open={Tt} title={"批量配置 System 重写"} size={"lg"} onClose={() => mr(!1)} footer={<ConsoleButton variant={"primary"} disabled={er || !ur.length || !!Ed(Nt)} onClick={() => void $n()}>{"保存到 "}{ur.length}{" 个账号"}</ConsoleButton>}>{<div className={"space-y-3"}>{<p className={"text-[13px]"}>{"仅更新 System 重写开关和规则，保留每个账号的其他配置。全部校验通过后一起保存。"}</p>}{<select aria-label={"批量规则更新方式"} value={br} onChange={U => cr(U.target.value)} className={"border border-[var(--rule)] rounded p-2 bg-[var(--bg)] text-[13px]"}>{<option value={"append"}>{"追加并去重（保留原有规则）"}</option>}{<option value={"replace"}>{"替换规则列表"}</option>}</select>}{<Components.$4 enabled={Fr} rules={Nt} onChange={(U, be) => {
                            on(U), Xn(be)
                        }} />}{gr && <p role={"alert"} className={"text-[var(--err)] text-[13px]"}>{gr}</p>}</div>}</ConsoleModal>}{<Components.Aee open={Yt && i} selectedRows={ur} authKind={vr} backend={mn} provider={Cr} policy={at} options={En} busy={er} onPolicyChange={Yr} onOptionsChange={Ar} onClose={() => Bt(!1)} onSave={() => void qa()} groups={x} groupOverride={se} groupIds={yt} groupSelectionRequired={o.groupSelectionRequired} groupError={os} vendorLimited={r} onGroupOverrideChange={U => {
                    Tr(""), st(U)
                }} onToggleGroup={U => {
                    Tr(""), pr(be => be.includes(U) ? be.filter(qe => qe !== U) : [...be, U])
                }} />}{<ConsoleModal open={Qn && o.canEditOwner} title={"切换供应商"} onClose={() => Ur(!1)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => Ur(!1)} disabled={er}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={() => void tn()} disabled={er || ur.length === 0 || zr === Bf}>{er ? "保存中…" : `切换 ${ur.length} 个账号`}</ConsoleButton>}</Fragment>}>{<FieldLabel label={"归属供应商"} hint={"选择“平台自有”会收回供应商归属。"}>{<Components.$B aria-label={"搜索归属供应商"} value={zr} onChange={Jt} emptyLabel={"平台自有"} searchPlaceholder={"搜索供应商"} options={cV(B, zr)} />}</FieldLabel>}</ConsoleModal>}{<Components.Oee run={gt} onClose={() => ne(null)} />}{<Components.WF open={pt} mode={"bulk"} accountCount={ur.length} disabledCount={ur.filter(U => U.status === "disabled").length} busy={er} onClose={() => Et(!1)} onConfirm={U => void Jf(U)} />}{<Components.mee run={je} onClose={() => Je(null)} />}</Fragment>}</div>
}
return AccountsPage;
}
