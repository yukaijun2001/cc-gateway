import * as p from 'react';
import * as n from 'react/jsx-runtime';
import type { ReactNode } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { subscriptionsResources } from '../api/extended-resources.ts';
import type { CheckoutPreview, CheckoutPlan, SubscriptionOrder } from './checkout-types.ts';

export function createCheckoutPage({alert}: {alert(message: string): Promise<unknown>}) {
return function CheckoutPage() {
    const {
        planId: e
    } = useParams(), [t] = useSearchParams(), r = t.get("resume") || void 0, s = useNavigate(), [i, a] = p.useState<CheckoutPreview | null>(null), [o, u] = p.useState<CheckoutPlan | null>(null), [d, h] = p.useState(!0), [m, x] = p.useState<string | null>(null), [g, B] = p.useState<string | null>(null);
    p.useEffect(() => {
        if (!e) {
            x("缺少套餐标识"), h(!1);
            return
        }
        let S = !1;
        return h(!0), x(null), Promise.all([subscriptionsResources.preview({
                plan_id: e
            }), subscriptionsResources.plans()]).then(([E, M]) => {
            if (S) return;
            a(E);
            const A = M.find(z => z.id === e) || null;
            u(A)
        }).catch(E => {
            S || x(E instanceof Error ? E.message : "加载失败")
        }).finally(() => {
            S || h(!1)
        }), () => {
            S = !0
        }
    }, [e]);
    const _ = p.useMemo(() => !i || !i.rate || i.rate <= 0 ? null : i.charge_cny / i.rate, [i]);
    async function b(S: string) {
        if (!(!e || g)) {
            B(S);
            try {
                const E = await subscriptionsResources.subscribe({
                        plan_id: e,
                        pay_type: S,
                        ...r ? {
                            out_trade_no: r
                        } : {}
                    });
                if (E != null && E.pay_url) window.location.href = E.pay_url;
                else throw new Error("支付网关未返回跳转链接")
            } catch (E) {
                B(null);
                const M = E instanceof Error ? E.message : "操作失败";
                await alert(M)
            }
        }
    }
    if (d) return n.jsx("div", {
        className: "mx-auto max-w-[960px] px-4 py-10 text-foreground",
        children: n.jsx("div", {
            className: `${checkoutCardClass} p-8 text-center text-muted-foreground`,
            children: "正在加载订单信息…"
        })
    });
    if (m || !i) return n.jsx("div", {
        className: "mx-auto max-w-[960px] px-4 py-10 text-foreground",
        children: n.jsxs("div", {
            className: `${checkoutCardClass} p-8 text-center`,
            children: [n.jsx("div", {
                className: "mb-2 text-[17px] font-semibold text-[var(--err)]",
                children: "无法准备该订单"
            }), n.jsx("div", {
                className: "mb-6 text-[14px] text-muted-foreground",
                children: m || "预览数据为空"
            }), n.jsx("button", {
                onClick: () => s("/plans"),
                className: "inline-flex items-center justify-center h-9 rounded-[10px] bg-[var(--primary)] px-5 text-[14px] font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] hover:opacity-90",
                children: "返回套餐"
            })]
        })
    });
    const y = checkoutKinds[i.kind]!,
        j = (o == null ? void 0 : o.currency) || i.plan.currency || "CNY",
        k = (o == null ? void 0 : o.name) || i.plan.name,
        D = (o == null ? void 0 : o.price) != null ? Number(o!.price) : i.plan.price,
        O = i.kind === "upgrade_pool" || i.kind === "downgrade_pool",
        N = i.kind === "downgrade_pool";
    return n.jsxs("div", {
        className: "mx-auto max-w-[960px] px-4 py-8 text-foreground",
        children: [n.jsxs("div", {
            className: "mb-6 flex items-center gap-3",
            children: [n.jsxs("button", {
                onClick: () => s("/plans"),
                className: "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[14px] text-muted-foreground hover:bg-muted hover:text-foreground",
                children: [n.jsx("span", {
                    "aria-hidden": !0,
                    children: "←"
                }), n.jsx("span", {
                    children: "返回套餐"
                })]
            }), n.jsx("span", {
                className: "text-[14px] text-muted-foreground",
                children: "/"
            }), n.jsx("h1", {
                className: "text-[15px] font-medium text-foreground",
                children: "确认订单"
            })]
        }), n.jsx("section", {
            className: `${checkoutCardClass} mb-4 p-6`,
            children: n.jsxs("div", {
                className: "flex flex-col gap-4 md:flex-row md:items-center md:justify-between",
                children: [n.jsxs("div", {
                    className: "min-w-0",
                    children: [n.jsxs("div", {
                        className: "mb-2 flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-medium ${y.tone}`,
                            children: y.text
                        }), n.jsx("span", {
                            className: "inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[13px] text-muted-foreground",
                            children: checkoutPlanTypes[i.plan.type]
                        })]
                    }), n.jsx("div", {
                        className: "truncate text-[20px] font-semibold text-foreground",
                        children: k
                    }), (o == null ? void 0 : o.description) && n.jsx("div", {
                        className: "mt-1 text-[14px] text-muted-foreground",
                        children: o!.description
                    })]
                }), n.jsxs("div", {
                    className: "flex flex-col items-start md:items-end",
                    children: [n.jsx("div", {
                        className: "text-[32px] font-bold leading-none text-foreground",
                        children: checkoutAmount(j, D)
                    }), n.jsxs("div", {
                        className: "mt-2 text-[13px] text-muted-foreground",
                        children: ["应付 ¥", checkoutNumber(i.charge_cny), _ !== null && n.jsxs(n.Fragment, {
                            children: [" · ", "≈ $", checkoutNumber(_), "（汇率 1 USD = ¥", checkoutNumber(i.rate), "）"]
                        })]
                    })]
                })]
            })
        }), n.jsxs("section", {
            className: `${checkoutCardClass} mb-4 p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[14px] font-medium text-muted-foreground",
                children: "本次操作"
            }), n.jsx("p", {
                className: "mb-5 text-[16px] leading-relaxed text-foreground",
                children: i.summary
            }), i.details && i.details.length > 0 && n.jsx("dl", {
                className: "overflow-hidden rounded-[10px] border border-border",
                children: i.details.map((S, E) => n.jsxs("div", {
                    className: `flex items-start justify-between gap-4 px-4 py-2.5 text-[14px] ${E%2===1?"bg-[var(--surface-2)]":"bg-[var(--surface)]"}`,
                    children: [n.jsx("dt", {
                        className: "text-muted-foreground",
                        children: S.label
                    }), n.jsx("dd", {
                        className: "text-right font-medium text-foreground",
                        children: S.value
                    })]
                }, `${S.label}-${E}`))
            }), n.jsxs("div", {
                className: "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3",
                children: [n.jsx(CheckoutMetric, {
                    label: "应付金额",
                    value: `¥${checkoutNumber(i.charge_cny)}`
                }), n.jsx(CheckoutMetric, {
                    label: "到账余额",
                    value: `+$${checkoutNumber(i.add_usd)}`,
                    tone: "var(--ok)"
                }), n.jsx(CheckoutMetric, {
                    label: "有效期至",
                    value: checkoutDate(i.new_expires_at)
                })]
            })]
        }), O && n.jsxs("section", {
            className: `${checkoutCardClass} mb-4 p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[14px] font-medium text-muted-foreground",
                children: "方案对比"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-3 md:grid-cols-2",
                children: [n.jsxs("div", {
                    className: "border border-border bg-muted p-5 rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsx("div", {
                        className: "mb-1 text-[13px] font-medium text-muted-foreground",
                        children: "如果只续期"
                    }), n.jsx("div", {
                        className: "mb-2 text-[15px] font-semibold text-foreground",
                        children: "沿用原套餐"
                    }), n.jsx("div", {
                        className: "text-[14px] leading-relaxed text-muted-foreground",
                        children: "价格与原套餐一致 · 余额按原价率累计，不触发折算。"
                    })]
                }), n.jsxs("div", {
                    className: N ? "rounded-[12px] border border-[color-mix(in_oklch,var(--warn)_40%,transparent)] bg-[color-mix(in_oklch,var(--warn)_5%,transparent)] p-5" : "rounded-[12px] border border-[color-mix(in_oklch,var(--accent)_40%,transparent)] bg-[var(--accent-weak)] p-5",
                    children: [n.jsx("div", {
                        className: `mb-1 text-[13px] font-medium ${N?"text-[var(--warn)]":"text-[var(--accent)]"}`,
                        children: N ? "降级到" : "升级 / 切换到"
                    }), n.jsx("div", {
                        className: "mb-2 truncate text-[15px] font-semibold text-foreground",
                        children: k
                    }), N ? n.jsxs("div", {
                        className: "space-y-1 text-[14px] leading-relaxed text-foreground",
                        children: [typeof i.bonus_days == "number" && i.bonus_days > 0 && n.jsxs("div", {
                            children: ["折赠天数：", n.jsxs("span", {
                                className: "font-semibold text-[var(--warn)]",
                                children: ["+", i.bonus_days, " 天"]
                            })]
                        }), typeof i.refund_usd == "number" && i.refund_usd > 0 && n.jsxs("div", {
                            children: ["余额折算：", n.jsxs("span", {
                                className: "font-semibold text-[var(--warn)]",
                                children: ["$", checkoutNumber(i.refund_usd)]
                            })]
                        }), typeof i.refund_cny == "number" && i.refund_cny > 0 && n.jsxs("div", {
                            children: ["等值返还：", n.jsxs("span", {
                                className: "font-semibold text-[var(--warn)]",
                                children: ["¥", checkoutNumber(i.refund_cny)]
                            })]
                        }), n.jsx("div", {
                            className: "pt-1 text-muted-foreground",
                            children: "降级不退现金，按新价折算为额外使用天数。"
                        })]
                    }) : n.jsxs("div", {
                        className: "space-y-1 text-[14px] leading-relaxed text-foreground",
                        children: [n.jsxs("div", {
                            children: ["本次补差：", n.jsxs("span", {
                                className: "font-semibold text-[var(--accent)]",
                                children: ["¥", checkoutNumber(i.charge_cny)]
                            })]
                        }), n.jsxs("div", {
                            children: ["到账余额：", n.jsxs("span", {
                                className: "font-semibold text-[var(--accent)]",
                                children: ["+$", checkoutNumber(i.add_usd)]
                            })]
                        }), n.jsx("div", {
                            className: "pt-1 text-muted-foreground",
                            children: "立即切换到新套餐，原余额按规则结转。"
                        })]
                    })]
                })]
            })]
        }), n.jsxs("section", {
            className: `${checkoutCardClass} p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[14px] font-medium text-muted-foreground",
                children: "选择支付方式"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-3 md:grid-cols-2",
                children: [n.jsx(CheckoutMethod, {
                    kind: "alipay",
                    disabled: !!g,
                    loading: g === "alipay",
                    onClick: () => b("alipay")
                }), n.jsx(CheckoutMethod, {
                    kind: "wxpay",
                    disabled: !!g,
                    loading: g === "wxpay",
                    onClick: () => b("wxpay")
                })]
            }), n.jsx("div", {
                className: "mt-4 text-[13px] leading-relaxed text-muted-foreground",
                children: "提交订单即表示同意按所选套餐计费。支付完成后将自动返回网关，余额通常在数秒内到账。"
            })]
        })]
    })
}
}

export function SubscriptionResultPage() {
    const [e] = useSearchParams(), t = useNavigate(), r: Record<string, string> = {};
    e.forEach((S, E) => {
        r[E] = S
    });
    const s = r.out_trade_no || "",
        i = r.trade_status || null,
        [a, o] = p.useState("loading"),
        [u, d] = p.useState<SubscriptionOrder | null>(null),
        [h, m] = p.useState<string | null>(null),
        [x, g] = p.useState(0),
        [B, _] = p.useState(RESULT_RETRY_SECONDS),
        [b, y] = p.useState(!1),
        j = p.useRef(!1);
    p.useEffect(() => {
        if (!s) {
            o("not_found"), m("无效的订单链接");
            return
        }
        if (j.current) return;
        j.current = !0;
        let S = !1;
        return (async () => {
            try {
                const E = await subscriptionsResources.activate(r);
                if (S) return;
                if (!E || E.order == null) {
                    o("not_found");
                    return
                }
                if (d(E.order), !E.ok) {
                    o("failed");
                    return
                }
                E.order.payment_status === "paid" ? o("success") : E.order.payment_status === "failed" ? o("failed") : o("pending")
            } catch (E) {
                if (S) return;
                const M = E instanceof Error ? E.message : "网络异常";
                m(M), o("not_found")
            }
        })(), () => {
            S = !0
        }
    }, [s]), p.useEffect(() => {
        if (a !== "pending" || b || !s) return;
        _(RESULT_RETRY_SECONDS);
        const S = setInterval(() => {
                _(M => M > 0 ? M - 1 : 0)
            }, 1e3),
            E = setTimeout(async () => {
                clearInterval(S);
                try {
                    const M = await subscriptionsResources.order(encodeURIComponent(s));
                    if (!M) return;
                    if (d(M), M.payment_status === "paid") {
                        o("success");
                        return
                    }
                    if (M.payment_status === "failed") {
                        o("failed");
                        return
                    }
                    g(A => {
                        const z = A + 1;
                        return z >= RESULT_MAX_ATTEMPTS ? y(!0) : _(RESULT_RETRY_SECONDS), z
                    })
                } catch {
                    g(M => {
                        const A = M + 1;
                        return A >= RESULT_MAX_ATTEMPTS && y(!0), A
                    })
                }
            }, RESULT_RETRY_SECONDS * 1e3);
        return () => {
            clearInterval(S), clearTimeout(E)
        }
    }, [a, x, b, s]);
    const k = async () => {
        if (s) {
            o("loading");
            try {
                const S = await subscriptionsResources.order(encodeURIComponent(s));
                d(S), S.payment_status === "paid" ? o("success") : S.payment_status === "failed" ? o("failed") : (y(!1), g(0), o("pending"))
            } catch (S) {
                const E = S instanceof Error ? S.message : "刷新失败";
                m(E), o("not_found")
            }
        }
    };
    if (a === "not_found") return n.jsx("div", {
        className: `${resultCardClass} max-w-[560px] mx-auto p-8 border border-border rounded-2xl shadow-[var(--shadow-xs)]`,
        children: n.jsxs("div", {
            className: "flex flex-col items-center text-center",
            children: [n.jsx(ResultWarning, {}), n.jsx("h1", {
                className: "mt-5 text-[22px] font-semibold text-foreground",
                children: "找不到该订单"
            }), n.jsx("p", {
                className: "mt-2 text-[14px] text-muted-foreground leading-relaxed",
                children: h || (s ? `订单号 ${s} 无效或不属于你` : "缺少订单号，无法查询支付结果")
            }), n.jsx("button", {
                onClick: () => t("/plans"),
                className: "mt-8 inline-flex items-center justify-center h-10 px-6 bg-[var(--primary)] text-[var(--primary-foreground)] text-[14px] font-semibold rounded-[10px] shadow-[var(--shadow-sm)] hover:opacity-90 transition-opacity",
                children: "返回套餐"
            })]
        })
    });
    if (a === "loading" || a === "pending") {
        const S = a === "pending",
            E = S ? b ? "支付处理中" : "再次核对中" : "正在确认支付结果",
            M = S ? b ? "支付稍有延迟，你可以手动刷新或稍后回来查看" : `${B} 秒后自动刷新（第 ${Math.min(x+1,RESULT_MAX_ATTEMPTS)} / ${RESULT_MAX_ATTEMPTS} 次）` : "请稍候，我们正在与支付平台核对";
        return n.jsx("div", {
            className: `${resultCardClass} max-w-[560px] mx-auto p-10 border border-border`,
            children: n.jsxs("div", {
                className: "flex flex-col items-center text-center",
                children: [n.jsx(ResultSpinner, {}), n.jsx("h1", {
                    className: "mt-6 text-[20px] font-semibold text-foreground",
                    children: E
                }), n.jsx("p", {
                    className: "mt-2 text-[14px] text-muted-foreground",
                    children: M
                }), S && u && n.jsxs("dl", {
                    className: "mt-6 w-full divide-y divide-border border-y border-border text-left",
                    children: [n.jsx(ResultDetail, {
                        label: "套餐",
                        children: n.jsxs("span", {
                            className: "inline-flex items-center gap-2",
                            children: [n.jsx("span", {
                                className: "font-medium",
                                children: u.plan_name ?? "—"
                            }), n.jsx(ResultPlanBadge, {
                                planType: u.plan_type,
                                subtype: u.subtype
                            })]
                        })
                    }), n.jsx(ResultDetail, {
                        label: "金额",
                        children: n.jsx("span", {
                            className: "tabular-nums",
                            children: resultAmount(u.amount, u.currency)
                        })
                    }), n.jsx(ResultDetail, {
                        label: "订单号",
                        children: n.jsx("span", {
                            className: "text-[13px] text-muted-foreground",
                            children: u.out_trade_no
                        })
                    })]
                }), S && b && n.jsxs("div", {
                    className: "mt-6 flex gap-3",
                    children: [n.jsx("button", {
                        onClick: k,
                        className: "inline-flex items-center justify-center h-9 px-5 bg-[var(--primary)] text-[var(--primary-foreground)] text-[14px] font-semibold rounded-[10px] shadow-[var(--shadow-sm)] hover:opacity-90 transition-opacity",
                        children: "手动刷新"
                    }), n.jsx("button", {
                        onClick: () => t("/billing"),
                        className: "px-5 py-2 text-[var(--accent)] text-[14px] font-medium rounded-full border border-[color-mix(in_oklab,var(--accent)_30%,transparent)] hover:bg-[var(--accent)]/5 transition-colors",
                        children: "稍后再来"
                    })]
                })]
            })
        })
    }
    if (a === "success" && u) {
        const E = u.plan_type === "pool" ? "本周期可用" : "账户额度";
        return n.jsxs("div", {
            className: `${resultCardClass} max-w-[560px] mx-auto p-8 border border-border rounded-2xl shadow-[var(--shadow-xs)]`,
            children: [n.jsxs("div", {
                className: "flex flex-col items-center text-center",
                children: [n.jsx(ResultSuccess, {}), n.jsx("h1", {
                    className: "mt-5 text-[22px] font-semibold text-foreground",
                    children: "支付成功"
                }), n.jsx("p", {
                    className: "mt-2 text-[14px] text-muted-foreground",
                    children: "订阅已激活，现在可以开始使用"
                })]
            }), n.jsxs("dl", {
                className: "mt-7 divide-y divide-border border-y border-border",
                children: [n.jsx(ResultDetail, {
                    label: "套餐",
                    children: n.jsxs("span", {
                        className: "inline-flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-medium",
                            children: u.plan_name ?? "—"
                        }), n.jsx(ResultPlanBadge, {
                            planType: u.plan_type,
                            subtype: u.subtype
                        })]
                    })
                }), n.jsx(ResultDetail, {
                    label: "金额",
                    children: n.jsx("span", {
                        className: "tabular-nums",
                        children: resultAmount(u.amount, u.currency)
                    })
                }), u.balance != null && n.jsx(ResultDetail, {
                    label: E,
                    children: n.jsxs("span", {
                        className: "tabular-nums text-[var(--accent)] font-semibold",
                        children: ["$", Number(u.balance).toFixed(2)]
                    })
                }), n.jsx(ResultDetail, {
                    label: "有效期至",
                    children: n.jsx("span", {
                        children: resultDate(u.expires_at)
                    })
                }), n.jsx(ResultDetail, {
                    label: "订单号",
                    children: n.jsx("span", {
                        className: "text-[13px] text-muted-foreground",
                        children: u.out_trade_no
                    })
                }), n.jsx(ResultDetail, {
                    label: "支付时间",
                    children: n.jsx("span", {
                        className: "tabular-nums",
                        children: resultTimestamp(u.paid_at)
                    })
                })]
            }), n.jsxs("div", {
                className: "mt-7 flex gap-3 justify-center",
                children: [n.jsx("button", {
                    onClick: () => t("/plans"),
                    className: "inline-flex items-center justify-center h-10 px-6 bg-[var(--primary)] text-[var(--primary-foreground)] text-[14px] font-semibold rounded-[10px] shadow-[var(--shadow-sm)] hover:opacity-90 transition-opacity",
                    children: "查看余额"
                }), n.jsx("button", {
                    onClick: () => t("/billing"),
                    className: "px-6 py-2.5 text-[var(--accent)] text-[14px] font-medium rounded-full border border-[color-mix(in_oklab,var(--accent)_30%,transparent)] hover:bg-[var(--accent)]/5 transition-colors",
                    children: "去账单"
                })]
            })]
        })
    }
    const D = i && i !== "TRADE_SUCCESS" ? resultTradeStatus(i) : (u == null ? void 0 : u.payment_status) === "failed" ? "支付失败，未能完成扣款" : "交易未成功",
        O = (u == null ? void 0 : u.plan_id) ?? null,
        N = (u == null ? void 0 : u.out_trade_no) ?? s;
    return n.jsxs("div", {
        className: `${resultCardClass} max-w-[560px] mx-auto p-8 border border-border rounded-2xl shadow-[var(--shadow-xs)]`,
        children: [n.jsxs("div", {
            className: "flex flex-col items-center text-center",
            children: [n.jsx(ResultFailure, {}), n.jsx("h1", {
                className: "mt-5 text-[22px] font-semibold text-foreground",
                children: "支付未完成"
            }), n.jsx("p", {
                className: "mt-2 text-[14px] text-muted-foreground leading-relaxed",
                children: D
            })]
        }), u && n.jsxs("dl", {
            className: "mt-7 divide-y divide-border border-y border-border",
            children: [n.jsx(ResultDetail, {
                label: "套餐",
                children: n.jsxs("span", {
                    className: "inline-flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-medium",
                        children: u.plan_name ?? "—"
                    }), n.jsx(ResultPlanBadge, {
                        planType: u.plan_type,
                        subtype: u.subtype
                    })]
                })
            }), n.jsx(ResultDetail, {
                label: "金额",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: resultAmount(u.amount, u.currency)
                })
            }), n.jsx(ResultDetail, {
                label: "订单号",
                children: n.jsx("span", {
                    className: "text-[13px] text-muted-foreground",
                    children: u.out_trade_no
                })
            })]
        }), n.jsxs("div", {
            className: "mt-7 flex gap-3 justify-center",
            children: [n.jsx("button", {
                onClick: () => {
                    t(O ? `/checkout/${O}?resume=${encodeURIComponent(N)}` : "/plans")
                },
                className: "inline-flex items-center justify-center h-10 px-6 bg-[var(--primary)] text-[var(--primary-foreground)] text-[14px] font-semibold rounded-[10px] shadow-[var(--shadow-sm)] hover:opacity-90 transition-opacity",
                children: "重新支付"
            }), n.jsx("button", {
                onClick: () => t("/plans"),
                className: "px-6 py-2.5 text-[var(--accent)] text-[14px] font-medium rounded-full border border-[color-mix(in_oklab,var(--accent)_30%,transparent)] hover:bg-[var(--accent)]/5 transition-colors",
                children: "返回套餐"
            })]
        })]
    })
}

export const checkoutCardClass = "bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)]",
    checkoutKinds: Record<string, {text: string; tone: string}> = {
        new_pool: {
            text: "新开订阅",
            tone: "bg-[var(--accent-weak)] text-[var(--accent)]"
        },
        renew_pool: {
            text: "续期",
            tone: "bg-[var(--ok-weak)] text-[var(--ok)]"
        },
        upgrade_pool: {
            text: "升级 / 切换",
            tone: "bg-[var(--g-plum-bg)] text-[var(--g-plum-fg)]"
        },
        downgrade_pool: {
            text: "降级",
            tone: "bg-[var(--warn-weak)] text-[var(--warn)]"
        },
        new_quota: {
            text: "新开额度",
            tone: "bg-[var(--accent-weak)] text-[var(--accent)]"
        },
        merge_quota: {
            text: "追加额度",
            tone: "bg-[var(--ok-weak)] text-[var(--ok)]"
        }
    },
    checkoutPlanTypes: Record<string, string> = {
        pool: "订阅",
        quota: "按量"
    };

export function checkoutNumber(e: unknown) {
    return Number.isFinite(e) ? (e as number).toFixed(2) : "0.00"
}

export function checkoutAmount(e: string, t: unknown) {
    return `${e==="CNY"?"¥":e==="USD"?"$":""}${checkoutNumber(t)}`
}

export function checkoutDate(e: string | number | null | undefined) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString("zh-CN")
}

export function CheckoutMetric({
    label: e,
    value: t,
    tone: r
}: {label?: ReactNode; value?: ReactNode; tone?: string}) {
    return n.jsxs("div", {
        className: "rounded-[10px] bg-muted px-4 py-3",
        children: [n.jsx("div", {
            className: "text-[13px] text-muted-foreground",
            children: e
        }), n.jsx("div", {
            className: "mt-1 text-[15px] font-semibold",
            style: {
                color: r || "var(--ink)"
            },
            children: t
        })]
    })
}

export function CheckoutMethod({
    kind: e,
    disabled: t,
    loading: r,
    onClick: s
}: {kind: string; disabled?: boolean; loading?: boolean; onClick(): void}) {
    const i = e === "alipay",
        a = i ? "#1677FF" : "#07C160",
        o = i ? "A" : "W",
        u = i ? "支付宝" : "微信支付",
        d = i ? "推荐使用支付宝 App 或网页支付" : "使用微信扫码或 H5 支付",
        h = i ? "hover:border-[var(--accent)]" : "hover:border-[var(--ok)]";
    return n.jsxs("button", {
        type: "button",
        onClick: s,
        disabled: t,
        className: `group flex items-center gap-4 border border-[var(--rule)] bg-[var(--surface)] px-5 py-4 text-left transition rounded-2xl shadow-[var(--shadow-xs)] ${h} hover:shadow-[var(--shadow-pop)] disabled:cursor-not-allowed disabled:opacity-60`,
        children: [n.jsx("div", {
            className: "flex h-11 w-11 flex-none items-center justify-center rounded-[10px] text-[20px] font-bold text-white",
            style: {
                backgroundColor: a
            },
            children: o
        }), n.jsxs("div", {
            className: "min-w-0 flex-1",
            children: [n.jsx("div", {
                className: "text-[15px] font-semibold text-foreground",
                children: r ? "正在跳转支付…" : u
            }), n.jsx("div", {
                className: "mt-0.5 truncate text-[13px] text-muted-foreground",
                children: r ? "请稍候，不要关闭页面" : d
            })]
        }), n.jsx("div", {
            className: "flex-none text-[18px] text-[var(--ink-3)] transition group-hover:text-foreground",
            "aria-hidden": !0,
            children: "→"
        })]
    })
}

export const resultCardClass = "bg-[var(--surface)] border border-[var(--rule)] rounded-2xl shadow-[var(--shadow-xs)]",
    RESULT_MAX_ATTEMPTS = 3,
    RESULT_RETRY_SECONDS = 4,
    resultSubtypeLabels: Record<string, string> = {
        monthly: "月卡",
        daily: "日卡",
        per_use: "次卡"
    };

export function resultAmount(e: unknown, t: string | null = "CNY") {
    const r = Number(e ?? 0);
    return `${t==="USD"?"$ ":"¥ "}${r.toFixed(2)}`
}

export function resultTimestamp(e: string | number | null | undefined) {
    return e ? new Date(e).toLocaleString("zh-CN") : "—"
}

export function resultDate(e: string | number | null | undefined) {
    return e ? new Date(e).toLocaleDateString("zh-CN") : "不过期"
}

export function resultTradeStatus(e: string | null | undefined) {
    return e ? e === "TRADE_CLOSED" ? "订单已关闭" : e === "WAIT_BUYER_PAY" ? "尚未完成支付" : `交易未成功 (trade_status: ${e})` : "交易未成功"
}

export function ResultSpinner() {
    return n.jsx("div", {
        className: "w-12 h-12 border-4 border-muted border-t-[var(--accent)] rounded-full animate-spin"
    })
}

export function ResultSuccess() {
    return n.jsx("div", {
        className: "w-16 h-16 rounded-full bg-[var(--ok-dot)] flex items-center justify-center",
        children: n.jsx("svg", {
            width: "32",
            height: "32",
            viewBox: "0 0 32 32",
            fill: "none",
            "aria-hidden": "true",
            children: n.jsx("path", {
                d: "M8 16.5 L14 22 L24 11",
                stroke: "#ffffff",
                strokeWidth: "3",
                strokeLinecap: "round",
                strokeLinejoin: "round"
            })
        })
    })
}

export function ResultFailure() {
    return n.jsx("div", {
        className: "w-16 h-16 rounded-full bg-[var(--err-dot)] flex items-center justify-center",
        children: n.jsx("svg", {
            width: "32",
            height: "32",
            viewBox: "0 0 32 32",
            fill: "none",
            "aria-hidden": "true",
            children: n.jsx("path", {
                d: "M10 10 L22 22 M22 10 L10 22",
                stroke: "#ffffff",
                strokeWidth: "3",
                strokeLinecap: "round"
            })
        })
    })
}

export function ResultWarning() {
    return n.jsx("div", {
        className: "w-16 h-16 rounded-full bg-[var(--warn-dot)] flex items-center justify-center",
        children: n.jsxs("svg", {
            width: "32",
            height: "32",
            viewBox: "0 0 32 32",
            fill: "none",
            "aria-hidden": "true",
            children: [n.jsx("path", {
                d: "M16 9 L16 18",
                stroke: "#ffffff",
                strokeWidth: "3",
                strokeLinecap: "round"
            }), n.jsx("circle", {
                cx: "16",
                cy: "23",
                r: "1.8",
                fill: "#ffffff"
            })]
        })
    })
}

export function ResultDetail({
    label: e,
    children: t
}: {label?: ReactNode; children?: ReactNode}) {
    return n.jsxs("div", {
        className: "flex items-start justify-between gap-3 py-2.5",
        children: [n.jsx("dt", {
            className: "text-[14px] text-muted-foreground flex-shrink-0",
            children: e
        }), n.jsx("dd", {
            className: "text-[14px] text-foreground text-right break-all",
            children: t
        })]
    })
}

export function ResultPlanBadge({
    planType: e,
    subtype: t
}: {planType?: string | null; subtype?: string | null}) {
    if (!e) return null;
    if (e === "quota") return n.jsx("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-full text-[12.5px] font-semibold bg-[var(--accent-weak)] text-[var(--accent)]",
        children: "按量"
    });
    const r = t && resultSubtypeLabels[t] || "订阅";
    return n.jsx("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-full text-[12.5px] font-semibold bg-[var(--accent-weak)] text-[var(--accent)]",
        children: r
    })
}
