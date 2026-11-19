import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import * as n from 'react/jsx-runtime';
import type { ChangeEvent, MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/preserved-console.ts';
import { accountCapabilities } from '../accounts/account-helpers.ts';
import { isVendor } from '../../permissions/console-access.ts';
import { ApiError } from '../../api/client.ts';
import type { JsonObject } from '../../api/resource-transport.ts';
import { outboundProxiesResources, proxyErrorsResources, vendorsResources, settingsResources } from '../../api/extended-resources.ts';
import type { AccountOwner } from '../accounts/page-types.ts';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { ConsoleBadge, FieldLabel, ConsoleInput, ConsoleSelect, ConsoleToolbar, ConsoleTable, SegmentedControl } from '../../components/console-controls.tsx';
import { DataPanelSkeleton, LoadError, SkeletonForm, SkeletonRegion, SkeletonText } from '../../components/skeleton.tsx';
import type { ProxyToastValue, ProxyToastProps, ProxyPanelProps, ProxyRecord, ProxyProblem, ProxyTestRun, ProxyImportError, ProxyTestConfiguration, ProxyErrorSettings, ProxyErrorSummary, ProxyErrorSummaryRow, DeleteProxiesDialogProps, ProxyRunProgressProps } from './proxy-types.ts';

export function createProxyPages({confirm}: {confirm(message: string, options: {danger: boolean}): Promise<boolean>}) {
function OutboundProxiesPage() {
    const [e, t] = p.useState<ProxyToastValue | null>(null), r = useAuth(s => {
        var i;
        return ((i = s.user) == null ? void 0 : i.role) === "admin"
    });
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsx(ProxyToast, {
            toast: e,
            onClose: () => t(null)
        }), n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "font-semibold tracking-tight text-[26px] text-[var(--ink)]",
                children: "出站代理"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--ink-3)] mt-1",
                children: "共享代理池；账号通过 outbound_proxy_id 绑定。"
            })]
        }), n.jsx(ProxyPoolPanel, {
            onToast: t
        }), r && n.jsx(ProxyErrorsPanel, {
            onToast: t
        })]
    })
}

function ProxyPoolPanel({
    onToast: e
}: ProxyPanelProps) {
    var gt;
    const t = useAuth(ne => ne.user),
        r = accountCapabilities(t),
        s = isVendor(t),
        i = (t == null ? void 0 : t.role) === "admin",
        a = useNavigate(),
        [o, u] = p.useState<ProxyRecord[]>([]),
        [d, h] = p.useState(1),
        [m, x] = p.useState(0),
        [g, B] = p.useState(!0),
        [loadError, setLoadError] = p.useState<string | null>(null),
        [poolLoaded, setPoolLoaded] = p.useState(false),
        [grantError, setGrantError] = p.useState<string | null>(null),
        [_, b] = p.useState(""),
        [y, j] = p.useState(""),
        [k, D] = p.useState(""),
        [O, N] = p.useState(""),
        [S, E] = p.useState(""),
        [M, A] = p.useState(!1),
        [z, G] = p.useState(""),
        [R, K] = p.useState(!1),
        [P, I] = p.useState<ProxyImportError[]>([]),
        [$, Y] = p.useState<Set<string>>(() => new Set),
        [V, W] = p.useState<ProxyTestConfiguration | null>(null),
        X = p.useRef(!1),
        [L, H] = p.useState(!1),
        [re, ue] = p.useState<ProxyProblem[]>([]),
        [ye, Me] = p.useState(0),
        [Re, We] = p.useState<Set<string>>(() => new Set),
        [_e, Te] = p.useState(!1),
        [De, Z] = p.useState<string[]>([]),
        [le, Ue] = p.useState<Set<string>>(() => new Set),
        [Ze, $e] = p.useState(!1),
        [Qe, Ct] = p.useState("0"),
        [ve, dt] = p.useState("0"),
        [Ut, ct] = p.useState(!1),
        [mt, q] = p.useState(!1),
        [pe, ke] = p.useState<ProxyRecord | null>(null),
        [wt, kt] = p.useState<AccountOwner[]>([]),
        [it, Cn] = p.useState<string[]>([]),
        [xt, Hr] = p.useState(!1),
        [ht, zt] = p.useState(!1),
        [Wt, Ne] = p.useState(!1),
        [rt, jt] = p.useState(!1),
        [Yt, Bt] = p.useState<string[]>([]),
        at = p.useRef(0),
        Yr = (ne: ProxyRecord) => !s || ne.is_owner === !0,
        Tt = o,
        mr = re,
        Nt = mr.length > 0 && mr.every(ne => Re.has(ne.proxy_id)),
        Xn = (ne: ProxyProblem[], je = 0) => {
            ue(ne), Me(je), We(new Set(ne.filter(Je => Je.state !== "slow").map(Je => Je.proxy_id))), H(ne.length > 0)
        },
        Fr = p.useCallback(async () => {
            var je;
            const ne = ++at.current;
            B(!0);
            setLoadError(null);
            try {
                const Je = new URLSearchParams({
                    page: String(d),
                    limit: String(PROXY_PAGE_SIZE)
                });
                y.trim() && Je.set("q", y.trim()), k && Je.set("status", k), O && Je.set("health_status", O), S && Je.set("scheme", S);
                const [tr, sr] = await Promise.all([outboundProxiesResources.listValue<{proxies?: ProxyRecord[]; total?: number}>(Je.toString()), r.canToggleGlobalProxySwitch ? settingsResources.list() : Promise.resolve([])]);
                if (ne !== at.current) return;
                const xr = ((je = sr.find(lr => lr.key === proxyBindingLimitSetting)) == null ? void 0 : je.value) ?? "0";
                u(tr.proxies ?? []), x(tr.total ?? 0), Ct(String(xr)), dt(String(xr)); setPoolLoaded(true)
            } catch (Je) {
                if (ne !== at.current) return;
                e == null || e({
                    message: Je instanceof Error ? Je.message : "加载失败",
                    tone: "err"
                }), setLoadError(Je instanceof Error ? Je.message : "加载代理失败")
            } finally {
                ne === at.current && B(!1)
            }
        }, [r.canToggleGlobalProxySwitch, O, e, d, S, y, k]);
    p.useEffect(() => {
        Fr()
    }, [Fr]);
    const cachedQuery = new URLSearchParams({page:String(d),limit:String(PROXY_PAGE_SIZE)});
    if (y.trim()) cachedQuery.set('q',y.trim());
    if (k) cachedQuery.set('status',k);
    if (O) cachedQuery.set('health_status',O);
    if (S) cachedQuery.set('scheme',S);
    useConsoleHydration([`/admin/outbound-proxies?${cachedQuery}`], ([value]) => { const result = value as {proxies?:ProxyRecord[];total?:number}; u(result.proxies ?? []); x(result.total ?? 0); setPoolLoaded(true); B(false); });
    const on = p.useCallback(async (ne: ProxyTestRun) => {
            try {
                Xn(await loadProxyRunProblems(ne.id), ne.disabled)
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "加载问题代理失败",
                    tone: "err"
                })
            }
        }, [e]),
        br = p.useCallback((ne: ProxyTestRun) => {
            e == null || e({
                message: proxyRunSummary(ne),
                tone: ne.failed + ne.slow + ne.disabled > 0 ? "err" : "ok"
            }), Fr();
            const je = X.current || ne.disable_failed;
            X.current = !1, je && ne.failed + ne.slow + ne.disabled > 0 && on(ne)
        }, [Fr, e, on]),
        cr = useProxyTestRun({
            onFinished: br
        }),
        gr = cr.active || cr.starting,
        Zt = gr && ((gt = cr.run) == null ? void 0 : gt.disable_failed) === !0;
    p.useEffect(() => {
        const ne = window.setTimeout(() => {
            j(_.trim()), h(1)
        }, 300);
        return () => window.clearTimeout(ne)
    }, [_]), p.useEffect(() => {
        Ue(new Set)
    }, [O, S, y, k]);
    const En = () => {
            b(""), j(""), D(""), N(""), E(""), h(1)
        },
        Ar = (ne: string[]) => {
            Ue(je => {
                if (!ne.some(tr => je.has(tr))) return je;
                const Je = new Set(je);
                for (const tr of ne) Je.delete(tr);
                return Je
            })
        },
        vr = (ne: string) => {
            Ue(je => {
                const Je = new Set(je);
                return Je.has(ne) ? Je.delete(ne) : Je.add(ne), Je
            })
        },
        kr = async (ne: ProxyRecord) => {
            const je = ne.status === "active" ? "disabled" : "active";
            if (!(je === "disabled" && ne.bound_account_count > 0 && !await confirm(`停用代理「${ne.name}」？
当前绑定的 ${ne.bound_account_count} 个账号会立即停止入池，直到代理重新启用。`, {
                    danger: !0
                }))) try {
                await outboundProxiesResources.updateById(ne.id, {
                        status: je
                    }), e == null || e({
                    message: je === "active" ? "已启用" : "已停用",
                    tone: "ok"
                }), await Fr()
            } catch (Je) {
                e == null || e({
                    message: Je instanceof Error ? Je.message : "更新失败",
                    tone: "err"
                })
            }
        }, mn = async (ne: ProxyRecord) => {
            Z([ne.id])
        }, Xt = async (ne: ProxyRecord) => {
            Ne(!1), jt(!1), ke(ne), q(!0), Hr(!0); setGrantError(null);
            try {
                const [je, Je] = await Promise.all([vendorsResources.list(), outboundProxiesResources.listByIdVendorGrants(ne.id)]);
                kt(je.items ?? []), Cn(Je.vendor_ids ?? []), Bt(Je.vendor_ids ?? []), jt(Je.assignment_locked)
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "加载供应商授权失败",
                    tone: "err"
                }), setGrantError(je instanceof Error ? je.message : "加载供应商授权失败")
            } finally {
                Hr(!1)
            }
        }, Cr = async () => {
            var ne;
            if (pe) {
                zt(!0);
                try {
                    const je = await outboundProxiesResources.setByIdVendorGrants(pe.id, {
                            vendor_ids: it,
                            proxy_assign_once: Wt
                        });
                    Cn(je.vendor_ids ?? []), e == null || e({
                        message: `已分配给 ${((ne=je.vendor_ids)==null?void 0:ne.length)??0} 个供应商`,
                        tone: "ok"
                    }), q(!1), ke(null)
                } catch (je) {
                    e == null || e({
                        message: je instanceof Error ? je.message : "保存供应商授权失败",
                        tone: "err"
                    })
                } finally {
                    zt(!1)
                }
            }
        }, Qt = () => {
            const ne = Tt.map(Je => Je.id),
                je = ne.length > 0 && ne.every(Je => le.has(Je));
            Ue(Je => {
                const tr = new Set(Je);
                for (const sr of ne) je ? tr.delete(sr) : tr.add(sr);
                return tr
            })
        }, se = async () => {
            Z(Array.from(le))
        }, st = async (ne: string) => {
            const je = [...De];
            if (je.length) {
                $e(!0), Te(!0);
                try {
                    const Je = await outboundProxiesResources.createDeleteBatch({
                            ids: je,
                            account_action: ne
                        });
                    e == null || e({
                        message: `已删除 ${Je.deleted} 个代理，归档 ${Je.archived_accounts} 个账号，重新分配 ${Je.reassigned_accounts} 个账号`,
                        tone: "ok"
                    });
                    const tr = new Set(je);
                    Ar(je);
                    const sr = re.filter(xr => !tr.has(xr.proxy_id));
                    ue(sr), We(xr => new Set([...xr].filter(lr => !tr.has(lr)))), sr.length || H(!1), Z([]), o.length > 0 && o.every(xr => tr.has(xr.id)) && d > 1 ? h(xr => xr - 1) : await Fr()
                } finally {
                    $e(!1), Te(!1)
                }
            }
        }, yt = (ne: string) => {
            We(je => {
                const Je = new Set(je);
                return Je.has(ne) ? Je.delete(ne) : Je.add(ne), Je
            })
        }, pr = () => {
            const ne = mr.map(je => je.proxy_id);
            We(Nt ? new Set : new Set(ne))
        }, os = async () => {
            const ne = new Set(mr.map(je => je.proxy_id));
            Z([...Re].filter(je => ne.has(je)))
        }, Tr = async (ne: ProxyRecord) => {
            Y(je => new Set(je).add(ne.id));
            try {
                const je = await outboundProxiesResources.createByIdTest(ne.id, {});
                if (je.ok) {
                    const Je = je.latency_ms === null ? "—" : `${je.latency_ms}ms`,
                        tr = je.observed_ip ? `，出口 ${je.observed_ip}` : "",
                        sr = je.cloudflare_ok ? `，Cloudflare ${je.cloudflare_colo??"已连通"}` : "",
                        xr = je.upstream_latency_ms != null ? `，上游延迟 ${je.upstream_latency_ms}ms` : "",
                        lr = je.upload_kbps != null ? `，上传 ${je.upload_kbps} KB/s` : "",
                        Zn = je.quality_error ? `（${je.quality_error}）` : "";
                    e == null || e({
                        message: `代理测试通过：${Je}${tr}${sr}${xr}${lr}${Zn}`,
                        tone: "ok"
                    })
                } else e == null || e({
                    message: `代理测试失败：${je.error??"未知错误"}`,
                    tone: "err"
                });
                await Fr()
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "测试失败",
                    tone: "err"
                })
            } finally {
                Y(je => {
                    const Je = new Set(je);
                    return Je.delete(ne.id), Je
                })
            }
        }, Qn = (ne: boolean) => {
            m !== 0 && W({
                mode: "connectivity",
                scope: le.size > 0 ? "selected" : "all",
                concurrency: 20,
                markSlow: !1,
                cleanup: ne
            })
        }, Ur = async () => {
            if (!V) return;
            const ne = V;
            W(null), X.current = ne.cleanup;
            try {
                await cr.start({
                    mode: ne.mode,
                    scope: ne.scope,
                    proxy_ids: ne.scope === "selected" ? Array.from(le) : void 0,
                    concurrency: ne.concurrency,
                    mark_slow_unhealthy: ne.mode === "quality" && ne.markSlow
                })
            } catch (je) {
                X.current = !1, e == null || e({
                    message: je instanceof Error ? je.message : "一键测试失败",
                    tone: "err"
                })
            }
        }, zr = async () => {
            try {
                await cr.stop()
            } catch (ne) {
                e == null || e({
                    message: ne instanceof Error ? ne.message : "停止测试失败",
                    tone: "err"
                })
            }
        }, Jt = async () => {
            if (!(m === 0 || !await confirm("将通过 Cloudflare 逐个测试全部启用代理；失败的代理会在 2 秒后进行二次确认测试，只有连续两次失败才会自动停用。测试在后台进行，可随时停止，是否继续？", {
                    danger: !0
                }))) try {
                await cr.start({}, "disable-failed")
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "测试并禁用失败代理失败",
                    tone: "err"
                })
            }
        }, er = async () => {
            const ne = z.trim();
            if (ne) {
                K(!0), I([]);
                try {
                    const je = await outboundProxiesResources.createImport({
                            text: ne
                        });
                    I(je.errors ?? []), e == null || e({
                        message: `导入 ${je.imported} 条，失败 ${je.failed} 条`,
                        tone: je.failed ? "err" : "ok"
                    }), je.failed || (A(!1), G("")), await Fr()
                } catch (je) {
                    e == null || e({
                        message: je instanceof Error ? je.message : "导入失败",
                        tone: "err"
                    })
                } finally {
                    K(!1)
                }
            }
        }, Rt = async () => {
            if (!r.canToggleGlobalProxySwitch) return;
            const ne = Qe.trim(),
                je = ne === "" ? 0 : Number(ne);
            if (!Number.isFinite(je) || je < 0) {
                e == null || e({
                    message: "单代理绑定上限必须是大于等于 0 的整数",
                    tone: "err"
                });
                return
            }
            const Je = String(Math.min(1e5, Math.round(je)));
            ct(!0);
            try {
                await settingsResources.setValue(proxyBindingLimitSetting, {
                        value: Je
                    }), e == null || e({
                    message: Je === "0" ? "已取消单代理账号数限制" : `已限制为每个代理最多 ${Je} 个账号`,
                    tone: "ok"
                }), Ct(Je), dt(Je), await Fr()
            } catch (tr) {
                e == null || e({
                    message: tr instanceof Error ? tr.message : "保存失败",
                    tone: "err"
                })
            } finally {
                ct(!1)
            }
        }, pn = Tt.map(ne => ne.id), Be = pn.length > 0 && pn.every(ne => le.has(ne)), pt = [{
            key: "select",
            header: n.jsx(ConsoleCheckbox, {
                checked: Be,
                disabled: Tt.length === 0,
                onChange: Qt,
                "aria-label": "全选当前页"
            }),
            className: "w-[36px]",
            render: (ne: ProxyRecord) => n.jsx(ConsoleCheckbox, {
                checked: le.has(ne.id),
                onChange: () => vr(ne.id),
                onClick: (je: MouseEvent<HTMLElement>) => je.stopPropagation(),
                "aria-label": `选择 ${ne.name}`
            })
        }, {
            key: "name",
            header: "名称",
            render: (ne: ProxyRecord) => n.jsx("span", {
                className: "font-medium text-[var(--ink)]",
                children: ne.name
            })
        }, {
            key: "scheme",
            header: "协议",
            render: (ne: ProxyRecord) => n.jsx(ConsoleBadge, {
                tone: "info",
                children: ne.scheme
            })
        }, {
            key: "access",
            header: "归属",
            render: (ne: ProxyRecord) => s && ne.is_owner === !1 ? n.jsx(ConsoleBadge, {
                tone: "info",
                children: "已分配"
            }) : n.jsx(ConsoleBadge, {
                tone: "mute",
                children: s ? "自有" : "可管理"
            })
        }, {
            key: "endpoint",
            header: "出口",
            render: (ne: ProxyRecord) => ne.address_hidden ? n.jsx("span", {
                className: "text-[12.5px] text-[var(--ink-3)]",
                children: "已隐藏"
            }) : n.jsxs("span", {
                className: "text-[12.5px] text-[var(--ink-2)]",
                children: [ne.host, ":", ne.port]
            })
        }, {
            key: "status",
            header: "状态",
            render: (ne: ProxyRecord) => {
                const je = ne.status === "active";
                return ne.cooldown_until && new Date(ne.cooldown_until).getTime() > Date.now() ? n.jsx(ConsoleBadge, {
                    tone: "warn",
                    children: "冷却中"
                }) : n.jsxs("div", {
                    className: "flex items-center gap-1.5",
                    children: [n.jsx(ConsoleBadge, {
                        tone: je ? "ok" : "mute",
                        children: je ? "启用" : "停用"
                    }), !je && ne.health_status === "healthy" && n.jsx(ConsoleBadge, {
                        tone: "warn",
                        children: "测试可用但未启用"
                    })]
                })
            }
        }, {
            key: "health",
            header: "健康",
            render: (ne: ProxyRecord) => $.has(ne.id) ? n.jsx(ConsoleBadge, {
                tone: "info",
                children: "测试中"
            }) : n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(ConsoleBadge, {
                    tone: proxyHealthTone(ne.health_status),
                    children: proxyHealthLabel(ne.health_status)
                }), ne.last_health_latency_ms !== null && n.jsxs("span", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: [ne.last_health_latency_ms, "ms"]
                }), ne.last_quality_checked_at && n.jsxs("span", {
                    className: `font-mono text-[12px] ${ne.last_quality_error?"text-[var(--warn)]":"text-[var(--ink-3)]"}`,
                    title: `测速 ${formatProxyTime(ne.last_quality_checked_at)}${ne.last_quality_error?`：${ne.last_quality_error}`:""}`,
                    children: [ne.last_quality_upload_kbps != null ? `↑${Math.round(ne.last_quality_upload_kbps)}KB/s` : "测速", ne.last_quality_error ? " ⚠" : ""]
                })]
            })
        }, {
            key: "counts",
            header: "成功 / 失败",
            render: (ne: ProxyRecord) => n.jsxs("span", {
                className: "text-[12.5px] tabular-nums text-[var(--ink-2)]",
                children: [ne.success_count, " / ", ne.fail_count]
            })
        }, {
            key: "bound",
            header: "绑定",
            render: (ne: ProxyRecord) => n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "text-[12.5px] tabular-nums text-[var(--ink-2)]",
                    children: proxyBindingLabel(ne)
                }), ne.at_bound_account_limit && n.jsx(ConsoleBadge, {
                    tone: "warn",
                    children: "已满"
                })]
            })
        }, {
            key: "last_used",
            header: "最近使用",
            render: (ne: ProxyRecord) => n.jsx("span", {
                className: "text-[12.5px] text-[var(--ink-3)]",
                children: formatProxyTime(ne.last_used_at)
            })
        }, {
            key: "actions",
            header: "",
            render: (ne: ProxyRecord) => n.jsxs("div", {
                className: "flex items-center gap-1 justify-end",
                children: [n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "ghost",
                    disabled: gr || Zt || Ze || _e || $.has(ne.id),
                    onClick: (je: MouseEvent<HTMLElement>) => {
                        je.stopPropagation(), Tr(ne)
                    },
                    children: $.has(ne.id) ? "测试中" : "测试"
                }), i && n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "ghost",
                    title: "查看该代理的详细错误日志",
                    onClick: (je: MouseEvent<HTMLElement>) => {
                        je.stopPropagation(), a(proxyErrorPath(ne.id), {
                            state: {
                                name: ne.name,
                                endpoint: ne.address_hidden ? null : `${ne.host}:${ne.port}`
                            }
                        })
                    },
                    children: "错误日志"
                }), Yr(ne) ? n.jsxs(n.Fragment, {
                    children: [n.jsx(ConsoleButton, {
                        size: "sm",
                        variant: "ghost",
                        disabled: gr || Zt || Ze,
                        onClick: (je: MouseEvent<HTMLElement>) => {
                            je.stopPropagation(), kr(ne)
                        },
                        children: ne.status === "active" ? "停用" : "启用"
                    }), i && n.jsx(ConsoleButton, {
                        size: "sm",
                        variant: "ghost",
                        disabled: gr || Zt || Ze,
                        onClick: (je: MouseEvent<HTMLElement>) => {
                            je.stopPropagation(), Xt(ne)
                        },
                        children: "分配供应商"
                    })]
                }) : n.jsx("span", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: "仅可绑定、测试、删除"
                }), n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "danger",
                    disabled: gr || Zt || Ze,
                    onClick: (je: MouseEvent<HTMLElement>) => {
                        je.stopPropagation(), mn(ne)
                    },
                    children: "删除"
                })]
            })
        }], Et = Math.max(1, Math.ceil(m / PROXY_PAGE_SIZE));
    return n.jsxs("div", {
        className: "space-y-3",
        children: [loadError && o.length > 0 && n.jsx(LoadError, { compact: true, message: loadError, onRetry: () => void Fr(), retrying: g }), n.jsxs("div", {
            className: "flex items-center justify-between",
            children: [n.jsxs("div", {
                className: "flex items-center gap-3 text-[12.5px] text-[var(--ink-3)]",
                children: [n.jsx("span", {
                    children: g && !poolLoaded ? n.jsx(SkeletonText, { width: "15em" }) : `共 ${m} 个出站代理（本页 ${o.length}）`
                }), le.size > 0 && n.jsxs("span", {
                    className: "flex items-center gap-2 text-[var(--ink-2)]",
                    children: [n.jsxs("span", {
                        className: "tabular-nums",
                        children: ["已选 ", le.size, " 个"]
                    }), n.jsx("button", {
                        className: "text-[var(--ink-3)] underline hover:text-[var(--ink)]",
                        onClick: () => Ue(new Set),
                        children: "清空选择"
                    })]
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(ConsoleButton, {
                    variant: "danger",
                    disabled: Ze || gr || Zt || le.size === 0,
                    onClick: se,
                    children: Ze ? "删除中…" : `一键删除${le.size>0?` (${le.size})`:""}`
                }), n.jsx(ConsoleButton, {
                    variant: "default",
                    disabled: gr || Zt || Ze || _e || m === 0,
                    onClick: () => {
                        Qn(!1)
                    },
                    children: gr ? "测试中…" : "一键测试"
                }), n.jsx(ConsoleButton, {
                    variant: "default",
                    disabled: gr || Zt || Ze || _e || m === 0,
                    onClick: () => {
                        Qn(!0)
                    },
                    children: gr ? "测试中…" : "测试并清理失败"
                }), r.canToggleGlobalProxySwitch && n.jsx(ConsoleButton, {
                    variant: "danger",
                    disabled: gr || Zt || Ze || m === 0,
                    onClick: Jt,
                    children: Zt ? "测试并禁用中…" : "一键测试所有并禁用失败代理"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    disabled: gr || Zt || Ze,
                    onClick: () => {
                        G(""), I([]), A(!0)
                    },
                    children: "导入代理"
                })]
            })]
        }), n.jsxs(ConsoleToolbar, {
            children: [n.jsx(FieldLabel, {
                label: "搜索",
                className: "min-w-[220px] flex-1",
                children: n.jsx(ConsoleInput, {
                    value: _,
                    onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => b(ne.target.value),
                    placeholder: "名称 / IP / 用户名",
                    "aria-label": "搜索代理"
                })
            }), n.jsx(FieldLabel, {
                label: "状态",
                className: "w-[120px]",
                children: n.jsxs(ConsoleSelect, {
                    value: k,
                    onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => {
                        D(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "active",
                        children: "启用"
                    }), n.jsx("option", {
                        value: "disabled",
                        children: "停用"
                    })]
                })
            }), n.jsx(FieldLabel, {
                label: "健康",
                className: "w-[120px]",
                children: n.jsxs(ConsoleSelect, {
                    value: O,
                    onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => {
                        N(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "healthy",
                        children: "可用"
                    }), n.jsx("option", {
                        value: "unhealthy",
                        children: "异常"
                    }), n.jsx("option", {
                        value: "untested",
                        children: "未测"
                    })]
                })
            }), n.jsx(FieldLabel, {
                label: "协议",
                className: "w-[120px]",
                children: n.jsxs(ConsoleSelect, {
                    value: S,
                    onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => {
                        E(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "http",
                        children: "HTTP"
                    }), n.jsx("option", {
                        value: "https",
                        children: "HTTPS"
                    }), n.jsx("option", {
                        value: "socks4",
                        children: "SOCKS4"
                    }), n.jsx("option", {
                        value: "socks4a",
                        children: "SOCKS4A"
                    }), n.jsx("option", {
                        value: "socks5",
                        children: "SOCKS5"
                    }), n.jsx("option", {
                        value: "socks5h",
                        children: "SOCKS5H"
                    })]
                })
            }), n.jsx("div", {
                className: "ml-auto self-end",
                children: n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "ghost",
                    disabled: !_ && !k && !O && !S,
                    onClick: En,
                    children: "重置筛选"
                })
            })]
        }), r.canToggleGlobalProxySwitch && (g && !poolLoaded ? n.jsx(SkeletonRegion, { label: "正在加载代理绑定限制", children: n.jsx(SkeletonForm, { fields: 1, columns: 1 }) }) : !poolLoaded && loadError ? null : n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]",
            children: n.jsxs("div", {
                className: "flex flex-wrap items-end gap-3",
                children: [n.jsx(FieldLabel, {
                    label: "单代理最多绑定账号数",
                    hint: "0 表示不限；自动/手动选择代理时会过滤已满代理。",
                    children: n.jsx("input", {
                        type: "number",
                        min: 0,
                        max: 1e5,
                        step: 1,
                        value: Qe,
                        onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => Ct(ne.target.value),
                        className: "w-40 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]"
                    })
                }), n.jsx(ConsoleButton, {
                    variant: "default",
                    disabled: Ut || Qe.trim() === ve,
                    onClick: Rt,
                    children: Ut ? "保存中…" : "保存限制"
                })]
            })
        })), cr.run && n.jsx(ProxyRunProgress, {
            run: cr.run,
            stopping: cr.stopping,
            onStop: () => {
                zr()
            },
            onDismiss: cr.dismiss,
            onShowProblems: () => {
                cr.run && on(cr.run)
            }
        }), n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(ConsoleTable, {
                rows: o,
                columns: pt,
                loading: g && !poolLoaded,
                error: loadError,
                onRetry: () => void Fr(),
                emptyLabel: "暂无出站代理。"
            })
        }), Et > 1 && n.jsxs("div", {
            className: "flex items-center justify-center gap-3",
            children: [n.jsx(ConsoleButton, {
                size: "sm",
                variant: "default",
                disabled: d <= 1 || g,
                onClick: () => h(ne => Math.max(1, ne - 1)),
                children: "上一页"
            }), n.jsxs("span", {
                className: "text-[13px] text-[var(--ink-3)] tabular-nums",
                children: [d, " / ", Et]
            }), n.jsx(ConsoleButton, {
                size: "sm",
                variant: "default",
                disabled: d >= Et || g,
                onClick: () => h(ne => Math.min(Et, ne + 1)),
                children: "下一页"
            })]
        }), n.jsx(ConsoleModal, {
            open: M,
            title: "导入出站代理",
            onClose: () => A(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    onClick: () => A(!1),
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    disabled: R || !z.trim(),
                    onClick: er,
                    children: R ? "导入中…" : "导入"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(FieldLabel, {
                    label: "代理列表",
                    hint: "每行一个。支持 ip:port、ip:port:username:password、或 socks5h / http / https URL（socks5 不再支持）。导入前会测试延迟和上传速度，未通过的不会导入。",
                    children: n.jsx("textarea", {
                        rows: 10,
                        value: z,
                        onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => G(ne.target.value),
                        className: "w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]",
                        placeholder: `66.17.66.129:443:user:pass
socks5h://user:pass@1.2.3.4:1080
http://user:pass@4.5.6.7:8080`
                    })
                }), P.length > 0 && n.jsxs("div", {
                    className: "border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[12.5px] text-[var(--warn)] space-y-1",
                    children: [n.jsx("div", {
                        className: "font-medium",
                        children: "导入错误："
                    }), P.map(ne => n.jsxs("div", {
                        className: "font-mono",
                        children: ["第 ", ne.line, " 行：", ne.error, "（", ne.input, "）"]
                    }, `${ne.line}-${ne.input}`))]
                })]
            })
        }), n.jsxs(ConsoleModal, {
            open: mt,
            title: `分配供应商 · ${(pe==null?void 0:pe.name)??""}`,
            onClose: () => {
                ht || (q(!1), ke(null))
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    disabled: ht,
                    onClick: () => {
                        q(!1), ke(null)
                    },
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    disabled: xt || ht || !!grantError,
                    onClick: Cr,
                    children: ht ? "保存中…" : "保存分配"
                })]
            }),
            children: [n.jsx(FieldLabel, {
                label: `供应商 · 已选 ${it.length}`,
                hint: "同一代理可分配给多个供应商。取消勾选只移除共享使用授权，不会删除代理或影响代理原所有者。",
                children: xt ? n.jsx(DataPanelSkeleton, { label: "正在加载供应商授权", columns: 2, rows: 4 }) : grantError ? n.jsx(LoadError, { message: grantError, onRetry: () => pe && void Xt(pe) }) : wt.length === 0 ? n.jsx("div", {
                    className: "py-4 text-[13px] text-[var(--ink-3)]",
                    children: "暂无可分配供应商。"
                }) : n.jsx("div", {
                    className: "max-h-[50vh] space-y-2 overflow-y-auto pr-1",
                    children: wt.map(ne => n.jsx(ConsoleCheckbox, {
                        label: `${ne.username}${ne.status==="suspended"?" · 已暂停":""}`,
                        checked: it.includes(ne.id!),
                        disabled: ht || rt && !Yt.includes(ne.id!),
                        onChange: (je: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => Cn(Je => je.target.checked ? [...Je, ne.id!] : Je.filter(tr => tr !== ne.id))
                    }, ne.id))
                })
            }), rt ? n.jsx("p", {
                className: "mt-3 text-[13px] text-[var(--ink-3)]",
                children: "该代理已完成一次性分配，只能调整现有授权，不能新增供应商。"
            }) : n.jsx(ConsoleCheckbox, {
                label: "本次分配后，不再出现在管理员可分配列表",
                checked: Wt,
                disabled: xt || ht,
                onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => Ne(ne.target.checked)
            })]
        }), n.jsx(ConsoleModal, {
            open: V !== null,
            title: V != null && V.cleanup ? "测试并清理失败" : "一键测试",
            onClose: () => W(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    onClick: () => W(null),
                    children: "取消"
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    disabled: cr.starting,
                    onClick: () => {
                        Ur()
                    },
                    children: cr.starting ? "启动中…" : "开始测试"
                })]
            }),
            children: V && n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsx(FieldLabel, {
                    label: "测试内容",
                    hint: V.mode === "quality" ? "先测 Cloudflare 连通性，再经代理测上游延迟（≤3 秒）和 512KB 上传速度（≥80 KB/s）。每个约 3–25 秒，会占用上传带宽，建议低并发或串行。" : "只测 Cloudflare 连通性，每个最多 5 秒。",
                    children: n.jsxs(ConsoleSelect, {
                        value: V.mode,
                        onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => {
                            const je = ne.target.value;
                            W({
                                ...V,
                                mode: je,
                                concurrency: je === "quality" ? 4 : 20
                            })
                        },
                        children: [n.jsx("option", {
                            value: "connectivity",
                            children: "连通性（快）"
                        }), n.jsx("option", {
                            value: "quality",
                            children: "连通性 + 延迟和上传测速"
                        })]
                    })
                }), n.jsx(FieldLabel, {
                    label: "测试范围",
                    children: n.jsxs(ConsoleSelect, {
                        value: V.scope,
                        onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => W({
                            ...V,
                            scope: ne.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "all",
                            children: "全部代理"
                        }), n.jsx("option", {
                            value: "active",
                            children: "仅启用的代理"
                        }), n.jsx("option", {
                            value: "bound",
                            children: "仅已绑定账号的启用代理"
                        }), le.size > 0 && n.jsxs("option", {
                            value: "selected",
                            children: ["仅已选的 ", le.size, " 个代理"]
                        })]
                    })
                }), n.jsx(FieldLabel, {
                    label: "并发",
                    hint: "测试在后台逐个进行，可随时停止；关闭页面不影响，回来后可继续查看进度。",
                    children: n.jsx(ConsoleSelect, {
                        value: String(V.concurrency),
                        onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => W({
                            ...V,
                            concurrency: Number(ne.target.value)
                        }),
                        children: (V.mode === "quality" ? [1, 2, 4, 8] : [1, 5, 10, 20, 50]).map(ne => n.jsx("option", {
                            value: ne,
                            children: ne === 1 ? "串行（1 个）" : `${ne} 个同时`
                        }, ne))
                    })
                }), V.mode === "quality" && n.jsx(ConsoleCheckbox, {
                    label: "测速未通过的代理标记为异常（绑定账号暂停调度约 10 分钟，之后自动复测）",
                    checked: V.markSlow,
                    onChange: (ne: ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>) => W({
                        ...V,
                        markSlow: ne.target.checked
                    })
                }), V.mode === "quality" && V.markSlow && n.jsx("p", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: "若测速未通过比例超过 30%（疑似本机上行或测速站点受限），会自动停止标记，只记录结果。"
                })]
            })
        }), n.jsx(ConsoleModal, {
            open: L,
            title: ye > 0 ? "失败代理（已禁用）" : "失败代理",
            size: "lg",
            onClose: () => {
                _e || H(!1)
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(ConsoleButton, {
                    variant: "ghost",
                    disabled: _e,
                    onClick: () => H(!1),
                    children: "关闭"
                }), n.jsx(ConsoleButton, {
                    variant: "danger",
                    disabled: _e || Re.size === 0,
                    onClick: os,
                    children: _e ? "删除中…" : `删除选中 (${Re.size})`
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between gap-3 text-[13px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["本次测试有问题的代理 ", re.length, " 个（Cloudflare 连通失败 ", re.filter(ne => ne.state === "failed").length, "，测速未通过 ", re.filter(ne => ne.state === "slow").length, "）", ye > 0 ? `，已禁用 ${ye} 个` : "", "；可删除 ", mr.length, " 个。"]
                    }), mr.length > 0 && n.jsx("button", {
                        className: "shrink-0 underline hover:text-[var(--ink)]",
                        onClick: pr,
                        children: Nt ? "取消全选" : "全选可删除项"
                    })]
                }), n.jsx("div", {
                    className: "max-h-[60vh] overflow-y-auto space-y-2 pr-1",
                    children: re.map(ne => n.jsxs("div", {
                        className: "flex items-start gap-3 border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                        children: [n.jsx(ConsoleCheckbox, {
                            checked: Re.has(ne.proxy_id),
                            disabled: _e,
                            onChange: () => yt(ne.proxy_id),
                            "aria-label": `选择失败代理 ${ne.name??ne.proxy_id}`
                        }), n.jsxs("div", {
                            className: "min-w-0 flex-1",
                            children: [n.jsxs("div", {
                                className: "flex items-start justify-between gap-3",
                                children: [n.jsxs("div", {
                                    className: "min-w-0",
                                    children: [n.jsx("div", {
                                        className: "text-[13px] font-medium text-[var(--ink)]",
                                        children: ne.name ?? ne.proxy_id
                                    }), ne.display_url && n.jsx("div", {
                                        className: "mt-1 break-all font-mono text-[12px] text-[var(--ink-3)]",
                                        children: ne.display_url
                                    })]
                                }), n.jsxs("div", {
                                    className: "flex shrink-0 items-center gap-2",
                                    children: [ne.upload_kbps != null && n.jsxs("span", {
                                        className: "text-[12.5px] text-[var(--ink-3)]",
                                        children: ["↑", ne.upload_kbps, "KB/s"]
                                    }), n.jsx(ConsoleBadge, {
                                        tone: ne.state === "slow" ? "warn" : "err",
                                        children: proxyProblemLabels[ne.state]
                                    })]
                                })]
                            }), n.jsx("div", {
                                className: `mt-2 break-words text-[12.5px] ${ne.state==="slow"?"text-[var(--warn)]":"text-[var(--err)]"}`,
                                children: ne.error ?? "未知错误"
                            })]
                        })]
                    }, ne.proxy_id))
                })]
            })
        }), n.jsx(DeleteProxiesDialog, {
            open: De.length > 0,
            count: De.length,
            busy: Ze,
            onClose: () => Z([]),
            onConfirm: st
        })]
    })
}

function ProxyErrorsPanel({
    onToast: e
}: ProxyPanelProps) {
    const [settingsError, setSettingsError] = p.useState<string | null>(null);
    const [summaryError, setSummaryError] = p.useState<string | null>(null);
    const [t, r] = p.useState<ProxyErrorSettings | null>(null), [s, i] = p.useState("basic"), [a, o] = p.useState("7"), [u, d] = p.useState(!1), [h, m] = p.useState("24h"), [x, g] = p.useState(""), [B, _] = p.useState(""), [b, y] = p.useState<ProxyErrorSummary | null>(null), [j, k] = p.useState(!1), D = useNavigate(), O = p.useCallback(async () => {
        try {
            setSettingsError(null);
            const G = await proxyErrorsResources.listSettings();
            r(G), i(G.level), o(String(G.retention_days))
        } catch (G) {
            e == null || e({
                message: G instanceof Error ? G.message : "加载代理错误日志设置失败",
                tone: "err"
            }); setSettingsError(G instanceof Error ? G.message : "加载设置失败")
        }
    }, [e]), N = p.useCallback(() => {
        const G = new URLSearchParams({
            window: h
        });
        return x && G.set("category", x), B && G.set("source", B), G
    }, [h, x, B]), S = p.useCallback(async () => {
        k(!0); setSummaryError(null);
        try {
            y(await proxyErrorsResources.listSummaryValue(N()))
        } catch (G) {
            e == null || e({
                message: G instanceof Error ? G.message : "加载代理错误汇总失败",
                tone: "err"
            }); setSummaryError(G instanceof Error ? G.message : "加载代理错误汇总失败")
        } finally {
            k(!1)
        }
    }, [N, e]);
    p.useEffect(() => {
        O()
    }, [O]), p.useEffect(() => {
        S()
    }, [S]);
    const E = t !== null && a.trim() !== String(t.retention_days),
        M = t !== null && (s !== t.level || E),
        A = async () => {
            var R;
            const G = Number(a.trim());
            if (!Number.isInteger(G) || G < 1 || G > 90) {
                e == null || e({
                    message: "保留天数必须是 1-90 的整数",
                    tone: "err"
                });
                return
            }
            d(!0);
            try {
                const K = await proxyErrorsResources.setSettings({
                        level: s,
                        retention_days: G
                    });
                r(K), i(K.level), o(String(K.retention_days));
                const P = ((R = proxyLogLevels.find(I => I.value === K.level)) == null ? void 0 : R.label) ?? K.level;
                e == null || e({
                    message: K.gateway_reload_notified === !1 ? `已保存为${P}；网关通知失败，约 10 秒内自动生效` : `代理错误日志已切换为${P}`,
                    tone: "ok"
                })
            } catch (K) {
                e == null || e({
                    message: K instanceof Error ? K.message : "保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        }, z = [{
            key: "proxy",
            header: "代理",
            render: (G: ProxyErrorSummaryRow) => n.jsxs("div", {
                className: "min-w-[180px]",
                children: [n.jsx("div", {
                    className: "font-mono text-[12.5px] text-[var(--ink)] break-all",
                    children: proxySummaryLabel(G)
                }), !G.proxy_exists && n.jsx("div", {
                    className: "mt-0.5",
                    children: n.jsx(ConsoleBadge, {
                        tone: "mute",
                        children: "已删除"
                    })
                })]
            })
        }, {
            key: "total",
            header: "错误数",
            render: (G: ProxyErrorSummaryRow) => n.jsx("span", {
                className: "tabular-nums text-[var(--err)] font-semibold",
                children: G.total
            })
        }, {
            key: "accounts",
            header: "涉及账号",
            render: (G: ProxyErrorSummaryRow) => n.jsx("span", {
                className: "tabular-nums",
                children: G.account_count
            })
        }, {
            key: "categories",
            header: "错误类别",
            render: (G: ProxyErrorSummaryRow) => n.jsx("div", {
                className: "flex flex-wrap gap-1 max-w-[280px]",
                children: sortProxyErrorCounts(G.categories).map(([R, K]) => n.jsxs(ConsoleBadge, {
                    tone: proxyErrorTone(R),
                    children: [proxyErrorCategories[R] ?? R, " ", K]
                }, R))
            })
        }, {
            key: "sources",
            header: "来源",
            render: (G: ProxyErrorSummaryRow) => n.jsx("div", {
                className: "text-[12.5px] text-[var(--ink-2)] space-y-0.5",
                children: sortProxyErrorCounts(G.sources).map(([R, K]) => n.jsxs("div", {
                    children: [proxyErrorSources[R] ?? R, " · ", K]
                }, R))
            })
        }, {
            key: "last",
            header: "最近一次",
            render: (G: ProxyErrorSummaryRow) => n.jsxs("div", {
                className: "max-w-[320px]",
                children: [n.jsx("div", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: formatProxyErrorTime(G.last_at)
                }), G.last_reason && n.jsx("div", {
                    className: "text-[12.5px] text-[var(--ink-2)] break-all line-clamp-2",
                    children: G.last_reason
                })]
            })
        }];
    return n.jsxs("section", {
        className: "space-y-3",
        children: [summaryError && b && n.jsx(LoadError, { compact: true, message: summaryError, onRetry: () => void S(), retrying: j }), n.jsxs("header", {
            children: [n.jsx("h2", {
                className: "font-semibold tracking-tight text-[20px] text-[var(--ink)]",
                children: "代理错误日志"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--ink-3)] mt-1",
                children: "普通记录只累计每个代理的失败次数和最后一条错误；详细记录会额外保存每次代理失败的明细，用于按代理聚合排查。"
            })]
        }), !t ? settingsError ? n.jsx(LoadError, { message: settingsError, onRetry: () => void O() }) : n.jsx(SkeletonRegion, { label: "正在加载代理错误设置", children: n.jsx(SkeletonForm, { fields: 2 }) }) : n.jsxs("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-end gap-4",
                children: [n.jsx(FieldLabel, {
                    label: "记录级别",
                    children: n.jsx(SegmentedControl, {
                        options: proxyLogLevels,
                        value: s,
                        onChange: i
                    })
                }), n.jsx(FieldLabel, {
                    label: "明细保留天数",
                    hint: "1-90 天，每天 03:45 清理过期明细。",
                    children: n.jsx("input", {
                        type: "number",
                        min: 1,
                        max: 90,
                        step: 1,
                        value: a,
                        onChange: (G: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => o(G.target.value),
                        className: "w-28 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]"
                    })
                }), n.jsx(ConsoleButton, {
                    variant: "primary",
                    disabled: !M || u,
                    onClick: A,
                    children: u ? "保存中…" : "保存"
                }), (t == null ? void 0 : t.updated_at) && n.jsxs("span", {
                    className: "text-[12.5px] text-[var(--ink-3)] self-center",
                    children: ["更新于 ", formatProxyErrorTime(t!.updated_at)]
                })]
            }), (t == null ? void 0 : t.level) === "basic" && n.jsx("p", {
                className: "mt-2 text-[12.5px] text-[var(--ink-3)]",
                children: "当前为普通记录，不会产生新明细；下方仅展示切换前保留的历史明细。"
            })]
        }), n.jsxs(ConsoleToolbar, {
            children: [n.jsx(SegmentedControl, {
                options: proxyErrorWindows,
                value: h,
                onChange: m
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(ConsoleSelect, {
                    value: x,
                    onChange: (G: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => g(G.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部类别"
                    }), Object.entries(proxyErrorCategories).map(([G, R]) => n.jsx("option", {
                        value: G,
                        children: R
                    }, G))]
                })
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(ConsoleSelect, {
                    value: B,
                    onChange: (G: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => _(G.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部来源"
                    }), Object.entries(proxyErrorSources).map(([G, R]) => n.jsx("option", {
                        value: G,
                        children: R
                    }, G))]
                })
            }), n.jsx("div", {
                className: "ml-auto",
                children: n.jsx(ConsoleButton, {
                    size: "sm",
                    disabled: j,
                    onClick: () => void S(),
                    children: j ? "加载中…" : "刷新"
                })
            })]
        }), b && b.total > 0 && n.jsxs("div", {
            className: "flex flex-wrap items-center gap-1.5 text-[12.5px] text-[var(--ink-2)]",
            children: [n.jsxs("span", {
                children: ["窗口内共 ", n.jsx("span", {
                    className: "font-semibold text-[var(--ink)]",
                    children: b.total
                }), " 次："]
            }), sortProxyErrorCounts(b.categories).map(([G, R]) => n.jsxs(ConsoleBadge, {
                tone: G === "auth_failed" ? "err" : "mute",
                children: [proxyErrorCategories[G] ?? G, " ", R]
            }, G))]
        }), n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(ConsoleTable, {
                rows: ((b == null ? void 0 : b.proxies) ?? []).map(G => ({
                    ...G,
                    id: G.proxy_id
                })),
                columns: z,
                loading: j || !b && !summaryError,
                error: summaryError,
                onRetry: () => void S(),
                onRowClick: (G: ProxyErrorSummaryRow) => D(proxyErrorPath(G.proxy_id), {
                    state: {
                        name: G.proxy_name,
                        endpoint: `${G.proxy_host}:${G.proxy_port}`
                    }
                }),
                emptyLabel: "该时间窗口内没有代理错误明细。"
            })
        })]
    })
}

function ProxyToast({
    toast: e,
    onClose: t
}: ProxyToastProps) {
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

function DeleteProxiesDialog({
    open: e,
    count: t,
    busy: r,
    onClose: s,
    onConfirm: i
}: DeleteProxiesDialogProps) {
    const [a, o] = p.useState("archive"), [u, d] = p.useState<string | null>(null), h = p.useId();
    p.useEffect(() => {
        e && (o("archive"), d(null))
    }, [e]);
    const m = async () => {
        d(null);
        try {
            await i(a)
        } catch (x) {
            d(x instanceof Error ? x.message : "删除失败，请重试")
        }
    };
    return n.jsxs(ConsoleModal, {
        open: e,
        title: `删除 ${t} 个代理`,
        onClose: () => {
            r || s()
        },
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(ConsoleButton, {
                variant: "ghost",
                disabled: r,
                onClick: s,
                children: "取消"
            }), n.jsx(ConsoleButton, {
                variant: "danger",
                disabled: r || t === 0,
                onClick: () => {
                    m()
                },
                children: r ? "处理中…" : "确认删除"
            })]
        }),
        children: [n.jsxs("fieldset", {
            className: "space-y-3",
            disabled: r,
            children: [n.jsx("legend", {
                className: "mb-3 text-sm",
                children: "这些代理绑定的账号如何处理？"
            }), n.jsxs("label", {
                className: "flex items-start gap-2 border border-border p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                children: [n.jsx("input", {
                    type: "radio",
                    name: h,
                    value: "archive",
                    checked: a === "archive",
                    onChange: () => o("archive")
                }), n.jsxs("span", {
                    children: [n.jsx("strong", {
                        children: "归档绑定账号"
                    }), n.jsx("span", {
                        className: "block text-sm text-muted-foreground",
                        children: "账号停止使用，保留历史记录。"
                    })]
                })]
            }), n.jsxs("label", {
                className: "flex items-start gap-2 border border-border p-3 rounded-2xl shadow-[var(--shadow-xs)]",
                children: [n.jsx("input", {
                    type: "radio",
                    name: h,
                    value: "reassign",
                    checked: a === "reassign",
                    onChange: () => o("reassign")
                }), n.jsxs("span", {
                    children: [n.jsx("strong", {
                        children: "自动分配新代理"
                    }), n.jsx("span", {
                        className: "block text-sm text-muted-foreground",
                        children: "按账号所属供应商、代理健康状态和绑定额度选择新代理，保留账号原有状态。"
                    })]
                })]
            }), n.jsx("p", {
                className: "text-sm text-muted-foreground",
                children: "新代理不足或正在被其他操作分配时，取消整批删除，账号保留原绑定。共享代理被删除后，其供应商授权也会移除。"
            })]
        }), u && n.jsx("div", {
            role: "alert",
            className: "mt-3 rounded border border-[var(--err)]/30 bg-[var(--err)]/5 p-3 text-sm text-[var(--err)]",
            children: u
        })]
    })
}

const proxyErrorWindows = [{
        value: "1h",
        label: "1 小时"
    }, {
        value: "6h",
        label: "6 小时"
    }, {
        value: "24h",
        label: "24 小时"
    }, {
        value: "7d",
        label: "7 天"
    }],
    proxyErrorCategories: Record<string, string> = {
        auth_failed: "代理鉴权失败",
        connect_timeout: "连接代理超时",
        timeout: "超时",
        connection_refused: "连接被拒绝",
        connection_reset: "连接被重置",
        connection_closed: "连接提前关闭",
        dns_failed: "DNS 失败",
        tls_error: "TLS 错误",
        tunnel_rejected: "隧道被拒绝",
        sidecar_proxy: "Sidecar 代理失败",
        docker_proxy: "Docker 代理失败",
        http_error: "HTTP 异常",
        other: "其他"
    },
    proxyErrorSources: Record<string, string> = {
        gateway_request: "网关请求",
        docker_proxy: "Docker 推理",
        oauth_refresh: "网关 OAuth 刷新",
        ip_check: "出口 IP 探测",
        api_external: "控制面外呼",
        health_check: "健康检查"
    };

function proxyErrorTone(e: string) {
    return e === "auth_failed" ? "err" : "warn"
}

function formatProxyErrorTime(e?: string | number | null) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }) : "—"
}

function sortProxyErrorCounts(e: Record<string, number>) {
    return Object.entries(e).sort((t, r) => r[1] - t[1])
}

function proxyErrorPath(e: string) {
    return `/admin/proxy-errors/${encodeURIComponent(e)}`
}

const PROXY_PAGE_SIZE = 50,
    proxyProblemLabels: Record<string, string> = {
        failed: "Cloudflare 未通过",
        slow: "测速未通过",
        disabled: "已禁用",
        ok: "可用",
        cancelled: "已停止"
    },
    proxyBindingLimitSetting = "outbound_proxy_max_accounts_per_proxy";

function formatProxyTime(e?: string | number | null) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "—"
}

function proxyHealthLabel(e?: string | null) {
    return e === "healthy" ? "可用" : e === "unhealthy" ? "异常" : "未测"
}

function proxyHealthTone(e?: string | null) {
    return e === "healthy" ? "ok" : e === "unhealthy" ? "err" : "mute"
}

function proxyBindingLabel(e: ProxyRecord) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t} / ${r}` : `${t} / 不限`
}

const proxyLogLevels = [{
    value: "basic",
    label: "普通记录"
}, {
    value: "detailed",
    label: "详细记录"
}];

function proxySummaryLabel(e: ProxyErrorSummaryRow) {
    const t = `${e.proxy_host}:${e.proxy_port}`;
    return e.proxy_name ? `${e.proxy_name} · ${t}` : t
}

const PROXY_POLL_INTERVAL = 2e3;

function isProxyRunActive(e: ProxyTestRun | null | undefined) {
    return !!e && (e.status === "queued" || e.status === "running" || e.status === "cancelling")
}

function proxyRunSummary(e: ProxyTestRun) {
    const t = [`${e.ok} 可用`, `${e.failed} 连通失败`];
    return (e.mode === "quality" || e.slow > 0) && t.push(`${e.slow} 测速未通过`), (e.disable_failed || e.disabled > 0) && t.push(`${e.disabled} 已禁用`), `${e.status==="cancelled"?`代理测试已停止（${e.done}/${e.total}）`:e.status==="failed"?"代理测试中断":`代理测试完成（${e.total} 个）`}：${t.join("，")}`
}

async function loadProxyRunProblems(e: string) {
    return (await outboundProxiesResources.failedRunItems(e)).items ?? []
}

function useProxyTestRun({
    onFinished: e,
    resumeLatest: t = !0
}: {onFinished?(run: ProxyTestRun): void; resumeLatest?: boolean} = {}) {
    const [r, s] = p.useState<ProxyTestRun | null>(null), [i, a] = p.useState(!1), [o, u] = p.useState(!1), d = p.useRef(e);
    p.useEffect(() => {
        d.current = e
    }, [e]);
    const h = p.useRef<string | null>(null),
        m = p.useCallback((b: ProxyTestRun | null) => {
            s(b), b && isProxyRunActive(b) && (h.current = b.id)
        }, []);
    p.useEffect(() => {
        if (!t) return;
        let b = !1;
        return outboundProxiesResources.latestRun().then(y => {
            !b && isProxyRunActive(y.run) && m(y.run)
        }).catch(() => {}), () => {
            b = !0
        }
    }, [t, m]);
    const x = isProxyRunActive(r) ? r!.id : null;
    p.useEffect(() => {
        if (!x) return;
        let b = !1;
        const y = window.setInterval(() => {
            outboundProxiesResources.run(x).then(j => {
                var k;
                b || (s(j.run), !isProxyRunActive(j.run) && h.current === j.run.id && (h.current = null, u(!1), (k = d.current) == null || k.call(d, j.run)))
            }).catch(() => {})
        }, PROXY_POLL_INTERVAL);
        return () => {
            b = !0, window.clearInterval(y)
        }
    }, [x]);
    const g = p.useCallback(async (b: JsonObject, y: "selected" | "disable-failed" = "selected") => {
            var j, k;
            a(!0);
            try {
                const D = await outboundProxiesResources.startRun(y, b);
                return m(D.run), isProxyRunActive(D.run) || (j = d.current) == null || j.call(d, D.run), D.run
            } catch (D) {
                const O = D instanceof ApiError && D.status === 409 ? (k = D.detail as {run?: ProxyTestRun} | null) == null ? void 0 : k.run : void 0;
                throw O ? (m(O), new Error("已有进行中的代理测试任务，已显示其进度")) : D
            } finally {
                a(!1)
            }
        }, [m]),
        B = p.useCallback(async () => {
            var b;
            if (!(!r || !isProxyRunActive(r))) {
                u(!0);
                try {
                    const y = await outboundProxiesResources.cancelRun(r.id);
                    s(y.run), !isProxyRunActive(y.run) && h.current === y.run.id && (h.current = null, u(!1), (b = d.current) == null || b.call(d, y.run))
                } catch (y) {
                    throw u(!1), y
                }
            }
        }, [r]),
        _ = p.useCallback(() => {
            isProxyRunActive(r) || s(null)
        }, [r]);
    return {
        run: r,
        active: isProxyRunActive(r),
        starting: i,
        stopping: o,
        start: g,
        stop: B,
        dismiss: _
    }
}

function proxyRunBadge(e: ProxyTestRun) {
    switch (e.status) {
        case "queued":
            return {
                label: "排队中", tone: "info"
            };
        case "running":
            return {
                label: "测试中", tone: "info"
            };
        case "cancelling":
            return {
                label: "正在停止", tone: "warn"
            };
        case "cancelled":
            return {
                label: "已停止", tone: "mute"
            };
        case "failed":
            return {
                label: "已中断", tone: "err"
            };
        default:
            return {
                label: "已完成", tone: "ok"
            }
    }
}

function ProxyRunProgress({
    run: e,
    stopping: t,
    onStop: r,
    onDismiss: s,
    onShowProblems: i,
    compact: a = !1
}: ProxyRunProgressProps) {
    const o = isProxyRunActive(e),
        u = e.total > 0 ? Math.min(100, Math.round(e.done / e.total * 100)) : 100,
        d = proxyRunBadge(e),
        h = e.failed + e.slow + e.disabled,
        m = `${e.disable_failed?"测试并禁用失败代理":"批量测试"} · ${e.mode==="quality"?"连通性 + 测速":"连通性"}`;
    return n.jsxs("div", {
        className: `border border-[var(--rule)] bg-[var(--surface)] ${a?"p-2":"p-3"} space-y-2`,
        children: [n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-2",
            children: [n.jsxs("div", {
                className: "flex items-center gap-2 text-[13px] text-[var(--ink)]",
                children: [n.jsx(ConsoleBadge, {
                    tone: d.tone,
                    children: d.label
                }), n.jsx("span", {
                    className: "font-medium",
                    children: m
                }), n.jsxs("span", {
                    className: "text-[12.5px] tabular-nums text-[var(--ink-3)]",
                    children: [e.done, " / ", e.total, "（", u, "%）· 并发 ", e.concurrency === 1 ? "串行" : e.concurrency]
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [i && h > 0 && n.jsxs(ConsoleButton, {
                    size: "sm",
                    variant: "ghost",
                    onClick: i,
                    children: ["查看问题代理 (", h, ")"]
                }), o ? n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "danger",
                    disabled: t || e.status === "cancelling",
                    onClick: r,
                    children: t || e.status === "cancelling" ? "停止中…" : "停止测试"
                }) : s && n.jsx(ConsoleButton, {
                    size: "sm",
                    variant: "ghost",
                    onClick: s,
                    children: "关闭"
                })]
            })]
        }), n.jsx("div", {
            className: "h-1.5 w-full overflow-hidden rounded bg-[var(--rule-2)]",
            children: n.jsx("div", {
                className: "h-full bg-[var(--ink)] transition-[width] duration-500",
                style: {
                    width: `${u}%`
                }
            })
        }), n.jsxs("div", {
            className: "flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] tabular-nums text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: ["可用 ", n.jsx("b", {
                    className: "text-[var(--ok)]",
                    children: e.ok
                })]
            }), n.jsxs("span", {
                children: ["连通失败 ", n.jsx("b", {
                    className: "text-[var(--err)]",
                    children: e.failed
                })]
            }), (e.mode === "quality" || e.slow > 0) && n.jsxs("span", {
                children: ["测速未通过 ", n.jsx("b", {
                    className: "text-[var(--warn)]",
                    children: e.slow
                })]
            }), (e.disable_failed || e.disabled > 0) && n.jsxs("span", {
                children: ["已禁用 ", n.jsx("b", {
                    className: "text-[var(--err)]",
                    children: e.disabled
                })]
            }), o && e.running > 0 && n.jsxs("span", {
                children: ["进行中 ", e.running]
            }), e.status === "cancelling" && n.jsxs("span", {
                children: ["等待进行中的 ", e.running, " 个测试结束（每个最长约 25 秒）"]
            })]
        }), e.notice && n.jsx("div", {
            className: "text-[12.5px] text-[var(--warn)]",
            children: e.notice
        })]
    })
}

return {OutboundProxiesPage, ProxyPoolPanel, ProxyErrorsPanel, ProxyToast, DeleteProxiesDialog, proxyErrorWindows, proxyErrorTone, formatProxyErrorTime, sortProxyErrorCounts, proxyErrorPath, PROXY_PAGE_SIZE, formatProxyTime, proxyHealthLabel, proxyHealthTone, proxyBindingLabel, proxyLogLevels, proxySummaryLabel, PROXY_POLL_INTERVAL, isProxyRunActive, proxyRunSummary, loadProxyRunProblems, useProxyTestRun, proxyRunBadge, ProxyRunProgress, proxyErrorCategories, proxyErrorSources, proxyProblemLabels, proxyBindingLimitSetting};
}
