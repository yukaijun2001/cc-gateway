import * as p from 'react';
import * as n from 'react/jsx-runtime';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { subscriptionsResources, personalResources } from '../api/extended-resources.ts';
import { WalletSummary } from './billing/wallet.tsx';
import type { Wallet } from './billing/billing-types.ts';
import type { Plan, PlanSubscription, PendingPlanOrder } from './plan-types.ts';
import { DataPanelSkeleton, LoadError, SkeletonRegion, SkeletonText } from '../components/skeleton.tsx';
import {useConsoleHydration,useConsoleRefresh} from '../api/use-console-read.ts';

export function PlansPage() {
    var _, b;
    const [e, t] = p.useState<Plan[]>([]), [r, s] = p.useState<PlanSubscription[]>([]), [i, a] = p.useState<Wallet>(emptyPlanWallet), [o, u] = p.useState(!0), d = useNavigate();
    const [loaded, setLoaded] = p.useState(false), [loadError, setLoadError] = p.useState("");
    const load = p.useCallback(async () => {
        u(true); setLoadError("");
        try {
            const [y, j, k] = await Promise.all([subscriptionsResources.plans(), subscriptionsResources.current(), personalResources.dashboardWeek()]);
            t(Array.isArray(y) ? y : []); s(Array.isArray(j) ? j : j ? [j] : []); a(k.wallet ?? emptyPlanWallet); setLoaded(true);
        } catch (cause) { setLoadError(cause instanceof Error ? cause.message : "套餐加载失败"); }
        finally { u(false); }
    }, []);
    p.useEffect(() => { void load(); }, [load]);
    useConsoleHydration(['/plans', '/subscription', '/me/dashboard?window=7d'], ([plans, subscriptions, dashboard]) => {
        t(Array.isArray(plans) ? plans as Plan[] : []); s(Array.isArray(subscriptions) ? subscriptions as PlanSubscription[] : subscriptions ? [subscriptions as PlanSubscription] : []);
        a((dashboard as {wallet?: Wallet}).wallet ?? emptyPlanWallet); setLoaded(true); u(false);
    });
    useConsoleRefresh(load);
    const h = (y: PlanSubscription) => {
        const j = e.find(k => k.name === y.plan_name && k.type === y.plan_type);
        j && d(`/checkout/${j.id}`)
    };
    if (!loaded) return <div className="max-w-[1280px] mx-auto space-y-8"><header><h1 className="text-[26px] font-semibold tracking-tight text-[var(--ink)]">套餐方案</h1><p className="text-[14px] text-[var(--ink-3)] mt-1">选择适合的套餐, 立即开始使用</p></header>{loadError ? <LoadError message={loadError} onRetry={() => void load()} retrying={o} /> : <DataPanelSkeleton label="加载套餐方案" cards={4} formFields={4} rows={0} />}</div>;
    const m = e.filter(y => y.type === "quota"),
        x = e.filter(y => y.type === "pool"),
        g = (_ = x.find(y => y.recommended)) == null ? void 0 : _.id,
        B = (b = m.find(y => y.recommended)) == null ? void 0 : b.id;
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-8",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-semibold tracking-tight text-[var(--ink)]",
                children: "套餐方案"
            }), n.jsx("p", {
                className: "text-[14px] text-[var(--ink-3)] mt-1",
                children: "选择适合的套餐, 立即开始使用"
            })]
        }), loadError && <LoadError message={loadError} onRetry={() => void load()} retrying={o} compact />, n.jsx(PendingOrdersNotice, {}), n.jsx(WalletSummary, {
            wallet: i,
            onRecharge: () => {
                const y = r.find(k => k.plan_type === "quota" && k.status === "active");
                if (y) {
                    h(y);
                    return
                }
                const j = document.getElementById("quota-plans");
                j == null || j.scrollIntoView({
                    behavior: "smooth"
                })
            },
            onSubscribe: () => {
                const y = r.find(k => k.plan_type === "pool" && k.status === "active");
                if (y) {
                    h(y);
                    return
                }
                const j = document.getElementById("pool-plans");
                j == null || j.scrollIntoView({
                    behavior: "smooth"
                })
            }
        }), x.length > 0 && n.jsxs("section", {
            id: "pool-plans",
            className: "space-y-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between border-b border-[var(--rule)] pb-2",
                children: [n.jsxs("div", {
                    children: [n.jsx(PlanLabel, {
                        children: "订阅"
                    }), n.jsx("h2", {
                        className: "text-[18px] font-semibold tracking-tight text-[var(--ink)] mt-0.5",
                        children: "共享账号 · 4 窗口额度"
                    })]
                }), n.jsxs("span", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: [x.length, " 个套餐"]
                })]
            }), n.jsx("div", {
                className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
                children: x.map(y => n.jsx(PoolPlanCard, {
                    plan: y,
                    recommended: y.id === g,
                    onBuy: () => d(`/checkout/${y.id}`)
                }, y.id))
            })]
        }), m.length > 0 && n.jsxs("section", {
            id: "quota-plans",
            className: "space-y-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between border-b border-[var(--rule)] pb-2",
                children: [n.jsxs("div", {
                    children: [n.jsx(PlanLabel, {
                        children: "按量"
                    }), n.jsx("h2", {
                        className: "text-[18px] font-semibold tracking-tight text-[var(--ink)] mt-0.5",
                        children: "充额度 · 按使用扣费"
                    })]
                }), n.jsxs("span", {
                    className: "text-[12.5px] text-[var(--ink-3)]",
                    children: [m.length, " 个套餐"]
                })]
            }), n.jsx("div", {
                className: "flex gap-4 overflow-x-auto pb-2",
                children: m.map(y => n.jsx(QuotaPlanCard, {
                    plan: y,
                    recommended: y.id === B,
                    onBuy: () => d(`/checkout/${y.id}`)
                }, y.id))
            })]
        }), e.length === 0 && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-16 text-center",
            children: n.jsx("div", {
                className: "text-[14px] text-[var(--ink-3)]",
                children: "暂无可用套餐"
            })
        })]
    })
}

export function PendingOrdersNotice() {
    const [e, t] = p.useState<PendingPlanOrder[]>([]), r = useNavigate();
    const [loaded, setLoaded] = p.useState(false);
    const [loading, setLoading] = p.useState(true), [error, setError] = p.useState("");
    const load = p.useCallback(async () => {
        setLoading(true); setError("");
        try { const result = await subscriptionsResources.pending(); t(result.pending ?? []); setLoaded(true); }
        catch (cause) { setError(cause instanceof Error ? cause.message : "待支付订单加载失败"); }
        finally { setLoading(false); }
    }, []);
    useConsoleHydration(['/subscription/pending'], ([value]) => { t((value as {pending?: PendingPlanOrder[]}).pending ?? []); setLoaded(true); setLoading(false); });
    useConsoleRefresh(load);
    return p.useEffect(() => {
        void load();
    }, [load]), error ? <LoadError message={error} onRetry={() => void load()} retrying={loading} compact /> : loading && !loaded ? <SkeletonRegion label="加载待支付订单" className="rounded border border-[var(--rule)] px-4 py-3"><SkeletonText width="45%" /></SkeletonRegion> : e.length === 0 ? null : n.jsxs("div", {
        className: "border border-[var(--warn)] bg-[var(--surface)] rounded px-4 py-3 flex items-center gap-3 flex-wrap",
        children: [n.jsx(PlanBadge, {
            tone: "warn",
            children: "待支付"
        }), n.jsxs("div", {
            className: "flex-1 min-w-0",
            children: [n.jsxs("div", {
                className: "text-[13px] text-[var(--ink)]",
                children: ["你有 ", n.jsx("span", {
                    className: "tabular-nums",
                    children: e.length
                }), " 个待支付订单"]
            }), n.jsxs("div", {
                className: "text-[12.5px] text-[var(--ink-3)] mt-0.5 truncate",
                children: [e.slice(0, 3).map(s => `${s.plan_name} ¥${Number(s.amount).toFixed(2)}`).join(" · "), e.length > 3 && " …"]
            })]
        }), n.jsx("button", {
            onClick: () => {
                const s = e[0]!;
                r(`/checkout/${s.plan_id}?resume=${s.out_trade_no}`)
            },
            className: "px-3 py-1.5 text-[13px] border border-[var(--warn)] text-[var(--warn)] hover:bg-[var(--rule-2)] rounded-sm whitespace-nowrap",
            children: "继续支付 →"
        })]
    })
}

export function QuotaPlanCard({
    plan: e,
    recommended: t,
    onBuy: r
}: {plan: Plan; recommended?: boolean; onBuy(): void}) {
    return n.jsxs("div", {
        className: `border bg-[var(--surface)] rounded p-5 flex flex-col min-w-[200px] flex-shrink-0 ${t?"border-[var(--accent)]":"border-[var(--rule)]"}`,
        children: [n.jsx("div", {
            className: "flex items-center justify-between gap-2",
            children: n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [n.jsx(PlanLabel, {
                    children: "quota · 按量"
                }), t && n.jsx(PlanBadge, {
                    tone: "accent",
                    children: "推荐"
                })]
            })
        }), n.jsx("div", {
            className: "mt-2 font-semibold tracking-tight text-[22px] text-[var(--ink)]",
            children: e.name
        }), n.jsxs("div", {
            className: "mt-4 flex items-baseline gap-1",
            children: [n.jsx("span", {
                className: "text-[13px] text-[var(--ink-3)]",
                children: "¥"
            }), n.jsx("span", {
                className: "font-semibold tracking-tight text-[36px] text-[var(--ink)] tabular-nums leading-none",
                children: parseFloat(e.price).toFixed(0)
            })]
        }), e.quota_amount && parseFloat(e.quota_amount) > 0 && n.jsxs("div", {
            className: "mt-3 flex items-baseline justify-between pt-3 border-t border-[var(--rule)]",
            children: [n.jsx("span", {
                className: "text-[12.5px] text-[var(--ink-3)]",
                children: "可用额度"
            }), n.jsxs("span", {
                className: "text-[14px] tabular-nums text-[var(--ink)]",
                children: ["$", parseFloat(e.quota_amount).toFixed(2)]
            })]
        }), e.description && n.jsx("p", {
            className: "mt-3 text-[13px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), n.jsx("div", {
            className: "flex-1"
        }), n.jsx("button", {
            onClick: r,
            className: `mt-4 w-full py-2 text-[13px] rounded-sm border ${t?"border-[var(--accent)] bg-[var(--accent)] text-[var(--surface)] hover:opacity-90":"border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)]"}`,
            children: "购买 →"
        })]
    })
}

export function PoolPlanCard({
    plan: e,
    recommended: t,
    onBuy: r
}: {plan: Plan; recommended?: boolean; onBuy(): void}) {
    const s = planQuotaWindows.map(i => ({
        label: i.label,
        cadence: i.cadence,
        value: planQuotaValue(e[i.key])
    })).filter(i => i.value !== null && i.value > 0);
    return n.jsxs("div", {
        className: `border bg-[var(--surface)] rounded p-5 flex flex-col ${t?"border-[var(--accent)]":"border-[var(--rule)]"}`,
        children: [n.jsxs("div", {
            className: "flex items-center justify-between gap-2",
            children: [n.jsxs("div", {
                className: "flex items-center gap-1.5",
                children: [n.jsx(PlanLabel, {
                    children: "pool · 订阅"
                }), t && n.jsx(PlanBadge, {
                    tone: "accent",
                    children: "推荐"
                })]
            }), e.subtype && n.jsx(PlanBadge, {
                tone: "mute",
                children: planSubtypeLabels[e.subtype] ?? e.subtype
            })]
        }), n.jsx("div", {
            className: "mt-2 font-semibold tracking-tight text-[22px] text-[var(--ink)]",
            children: e.name
        }), n.jsxs("div", {
            className: "mt-4 flex items-baseline gap-1",
            children: [n.jsx("span", {
                className: "text-[13px] text-[var(--ink-3)]",
                children: "¥"
            }), n.jsx("span", {
                className: "font-semibold tracking-tight text-[36px] text-[var(--ink)] tabular-nums leading-none",
                children: parseFloat(e.price).toFixed(0)
            }), n.jsx("span", {
                className: "text-[13px] text-[var(--ink-3)]",
                children: planSubtypeCadences[e.subtype ?? ""] ?? ""
            })]
        }), e.description && n.jsx("p", {
            className: "mt-3 text-[13px] text-[var(--ink-2)] leading-relaxed",
            children: e.description
        }), s.length > 0 ? n.jsxs("div", {
            className: "mt-4 pt-3 border-t border-[var(--rule)] space-y-1",
            children: [n.jsx("div", {
                className: "text-[12px] text-[var(--ink-3)] mb-1.5",
                children: "用量上限"
            }), s.map(i => n.jsxs("div", {
                className: "text-[12.5px]",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between",
                    children: [n.jsx("span", {
                        className: "font-mono text-[var(--ink-3)]",
                        children: i.label
                    }), n.jsxs("span", {
                        className: "tabular-nums text-[var(--ink)]",
                        children: ["$", i.value!.toFixed(2)]
                    })]
                }), n.jsx("div", {
                    className: "text-[12px] text-[var(--ink-3)] mt-0.5",
                    children: i.cadence
                })]
            }, i.label))]
        }) : n.jsx("div", {
            className: "mt-4 pt-3 border-t border-[var(--rule)] text-[12.5px] text-[var(--ink-3)]",
            children: "未设置用量上限"
        }), e.features && e.features.length > 0 && n.jsx("div", {
            className: "mt-3 flex flex-wrap gap-1",
            children: e.features.map((i, a) => n.jsx("span", {
                className: "px-1.5 py-[1px] border border-[var(--rule)] text-[12px] text-[var(--ink-2)] rounded-sm",
                children: i
            }, a))
        }), n.jsxs("div", {
            className: "mt-3 pt-3 border-t border-[var(--rule)] flex items-baseline justify-between text-[12.5px]",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink-3)]",
                children: "有效期"
            }), n.jsx("span", {
                className: "tabular-nums text-[var(--ink)]",
                children: e.duration_days != null && e.duration_days > 0 ? `${e.duration_days} 天` : "永久"
            })]
        }), e.max_concurrent != null && e.max_concurrent > 1 && n.jsxs("div", {
            className: "flex items-baseline justify-between text-[12.5px]",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink-3)]",
                children: "并发数"
            }), n.jsx("span", {
                className: "tabular-nums text-[var(--ink)]",
                children: e.max_concurrent
            })]
        }), n.jsx("div", {
            className: "flex-1"
        }), n.jsx("button", {
            onClick: r,
            className: `mt-4 w-full py-2 text-[13px] rounded-sm border ${t?"border-[var(--accent)] bg-[var(--accent)] text-[var(--surface)] hover:opacity-90":"border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-weak)]"}`,
            children: "立即购买 →"
        })]
    })
}

export function PlanBadge({
    tone: e,
    children: t
}: {tone: string; children?: ReactNode}) {
    const r = ({
        ok: "var(--ok)",
        mute: "var(--ink-3)",
        warn: "var(--warn)",
        err: "var(--err)",
        accent: "var(--accent)"
    } as Record<string, string>)[e];
    return n.jsx("span", {
        className: "inline-flex items-center px-1.5 py-[1px] text-[12px] border rounded-sm",
        style: {
            color: r,
            borderColor: r
        },
        children: t
    })
}

export function planQuotaValue(e: unknown) {
    if (e == null || e === "") return null;
    const t = typeof e == "number" ? e : parseFloat(String(e));
    return Number.isFinite(t) ? t : null
}

export function PlanLabel({
    children: e
}: {children?: ReactNode}) {
    return n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)]",
        children: e
    })
}

export const planSubtypeLabels: Record<string, string> = {
        monthly: "月卡",
        daily: "日卡",
        per_use: "次卡"
    },
    planSubtypeCadences: Record<string, string> = {
        monthly: "/月",
        daily: "/天",
        per_use: "/次"
    },
    planQuotaWindows: {key: keyof Plan; label: string; cadence: string}[] = [{
        key: "limit_5h_usd",
        label: "5 小时",
        cadence: "每 5 小时滚动"
    }, {
        key: "limit_1d_usd",
        label: "24 小时",
        cadence: "每 24 小时滚动"
    }, {
        key: "limit_7d_usd",
        label: "7 天",
        cadence: "每 7 天滚动"
    }, {
        key: "limit_30d_usd",
        label: "30 天",
        cadence: "每 30 天滚动"
    }];

export const emptyPlanWallet: Wallet = {
    pool: null,
    quota: null,
    consumption_order: "pool_first"
};
