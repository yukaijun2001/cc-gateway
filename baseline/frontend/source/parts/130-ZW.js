function ZW() {
    const {
        planId: e
    } = hk(), [t] = Ud(), r = t.get("resume") || void 0, s = ai(), [i, a] = p.useState(null), [o, u] = p.useState(null), [d, h] = p.useState(!0), [m, x] = p.useState(null), [g, B] = p.useState(null);
    p.useEffect(() => {
        if (!e) {
            x("缺少套餐标识"), h(!1);
            return
        }
        let S = !1;
        return h(!0), x(null), Promise.all([Q("/subscription/preview", {
            method: "POST",
            body: JSON.stringify({
                plan_id: e
            })
        }), Q("/plans")]).then(([E, M]) => {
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
    async function b(S) {
        if (!(!e || g)) {
            B(S);
            try {
                const E = await Q("/subscription/subscribe", {
                    method: "POST",
                    body: JSON.stringify({
                        plan_id: e,
                        pay_type: S,
                        ...r ? {
                            out_trade_no: r
                        } : {}
                    })
                });
                if (E != null && E.pay_url) window.location.href = E.pay_url;
                else throw new Error("支付网关未返回跳转链接")
            } catch (E) {
                B(null);
                const M = E instanceof Error ? E.message : "操作失败";
                await At.alert(M)
            }
        }
    }
    if (d) return n.jsx("div", {
        className: "mx-auto max-w-[960px] px-4 py-10 text-foreground",
        children: n.jsx("div", {
            className: `${kh} p-8 text-center text-muted-foreground`,
            children: "正在加载订单信息…"
        })
    });
    if (m || !i) return n.jsx("div", {
        className: "mx-auto max-w-[960px] px-4 py-10 text-foreground",
        children: n.jsxs("div", {
            className: `${kh} p-8 text-center`,
            children: [n.jsx("div", {
                className: "mb-2 text-[17px] font-semibold text-[var(--err)]",
                children: "无法准备该订单"
            }), n.jsx("div", {
                className: "mb-6 text-[14px] text-muted-foreground",
                children: m || "预览数据为空"
            }), n.jsx("button", {
                onClick: () => s("/plans"),
                className: "inline-flex items-center justify-center rounded-full bg-[var(--color-blue)] px-6 py-2 text-[14px] font-medium text-white hover:opacity-90",
                children: "返回套餐"
            })]
        })
    });
    const y = VW[i.kind],
        j = (o == null ? void 0 : o.currency) || i.plan.currency || "CNY",
        k = (o == null ? void 0 : o.name) || i.plan.name,
        D = (o == null ? void 0 : o.price) != null ? Number(o.price) : i.plan.price,
        O = i.kind === "upgrade_pool" || i.kind === "downgrade_pool",
        N = i.kind === "downgrade_pool";
    return n.jsxs("div", {
        className: "mx-auto max-w-[960px] px-4 py-8 text-foreground",
        children: [n.jsxs("div", {
            className: "mb-6 flex items-center gap-3",
            children: [n.jsxs("button", {
                onClick: () => s("/plans"),
                className: "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground",
                children: [n.jsx("span", {
                    "aria-hidden": !0,
                    children: "←"
                }), n.jsx("span", {
                    children: "返回套餐"
                })]
            }), n.jsx("span", {
                className: "text-[13px] text-muted-foreground",
                children: "/"
            }), n.jsx("h1", {
                className: "text-[15px] font-medium text-foreground",
                children: "确认订单"
            })]
        }), n.jsx("section", {
            className: `${kh} mb-4 p-6`,
            children: n.jsxs("div", {
                className: "flex flex-col gap-4 md:flex-row md:items-center md:justify-between",
                children: [n.jsxs("div", {
                    className: "min-w-0",
                    children: [n.jsxs("div", {
                        className: "mb-2 flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${y.tone}`,
                            children: y.text
                        }), n.jsx("span", {
                            className: "inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[12px] text-muted-foreground",
                            children: YW[i.plan.type]
                        })]
                    }), n.jsx("div", {
                        className: "truncate text-[20px] font-semibold text-foreground",
                        children: k
                    }), (o == null ? void 0 : o.description) && n.jsx("div", {
                        className: "mt-1 text-[13px] text-muted-foreground",
                        children: o.description
                    })]
                }), n.jsxs("div", {
                    className: "flex flex-col items-start md:items-end",
                    children: [n.jsx("div", {
                        className: "text-[32px] font-bold leading-none text-foreground",
                        children: XW(j, D)
                    }), n.jsxs("div", {
                        className: "mt-2 text-[12px] text-muted-foreground",
                        children: ["应付 ¥", ro(i.charge_cny), _ !== null && n.jsxs(n.Fragment, {
                            children: [" · ", "≈ $", ro(_), "（汇率 1 USD = ¥", ro(i.rate), "）"]
                        })]
                    })]
                })]
            })
        }), n.jsxs("section", {
            className: `${kh} mb-4 p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[13px] font-medium uppercase tracking-wide text-muted-foreground",
                children: "本次操作"
            }), n.jsx("p", {
                className: "mb-5 text-[16px] leading-relaxed text-foreground",
                children: i.summary
            }), i.details && i.details.length > 0 && n.jsx("dl", {
                className: "overflow-hidden rounded-[10px] border border-border",
                children: i.details.map((S, E) => n.jsxs("div", {
                    className: `flex items-start justify-between gap-4 px-4 py-2.5 text-[14px] ${E%2===1?"bg-muted":"bg-card"}`,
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
                children: [n.jsx(d0, {
                    label: "应付金额",
                    value: `¥${ro(i.charge_cny)}`
                }), n.jsx(d0, {
                    label: "到账余额",
                    value: `+$${ro(i.add_usd)}`,
                    tone: "var(--color-green)"
                }), n.jsx(d0, {
                    label: "有效期至",
                    value: QW(i.new_expires_at)
                })]
            })]
        }), O && n.jsxs("section", {
            className: `${kh} mb-4 p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[13px] font-medium uppercase tracking-wide text-muted-foreground",
                children: "方案对比"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-3 md:grid-cols-2",
                children: [n.jsxs("div", {
                    className: "rounded-[12px] border border-border bg-muted p-5",
                    children: [n.jsx("div", {
                        className: "mb-1 text-[12px] font-medium text-muted-foreground",
                        children: "如果只续期"
                    }), n.jsx("div", {
                        className: "mb-2 text-[15px] font-semibold text-foreground",
                        children: "沿用原套餐"
                    }), n.jsx("div", {
                        className: "text-[13px] leading-relaxed text-muted-foreground",
                        children: "价格与原套餐一致 · 余额按原价率累计，不触发折算。"
                    })]
                }), n.jsxs("div", {
                    className: N ? "rounded-[12px] border border-[color-mix(in_oklch,var(--color-orange)_40%,transparent)] bg-[color-mix(in_oklch,var(--color-orange)_5%,transparent)] p-5" : "rounded-[12px] border border-[color-mix(in_oklch,var(--color-purple)_40%,transparent)] bg-[color-mix(in_oklch,var(--color-purple)_5%,transparent)] p-5",
                    children: [n.jsx("div", {
                        className: `mb-1 text-[12px] font-medium ${N?"text-[var(--color-orange)]":"text-[var(--color-purple)]"}`,
                        children: N ? "降级到" : "升级 / 切换到"
                    }), n.jsx("div", {
                        className: "mb-2 truncate text-[15px] font-semibold text-foreground",
                        children: k
                    }), N ? n.jsxs("div", {
                        className: "space-y-1 text-[13px] leading-relaxed text-foreground",
                        children: [typeof i.bonus_days == "number" && i.bonus_days > 0 && n.jsxs("div", {
                            children: ["折赠天数：", n.jsxs("span", {
                                className: "font-semibold text-[var(--color-orange)]",
                                children: ["+", i.bonus_days, " 天"]
                            })]
                        }), typeof i.refund_usd == "number" && i.refund_usd > 0 && n.jsxs("div", {
                            children: ["余额折算：", n.jsxs("span", {
                                className: "font-semibold text-[var(--color-orange)]",
                                children: ["$", ro(i.refund_usd)]
                            })]
                        }), typeof i.refund_cny == "number" && i.refund_cny > 0 && n.jsxs("div", {
                            children: ["等值返还：", n.jsxs("span", {
                                className: "font-semibold text-[var(--color-orange)]",
                                children: ["¥", ro(i.refund_cny)]
                            })]
                        }), n.jsx("div", {
                            className: "pt-1 text-muted-foreground",
                            children: "降级不退现金，按新价折算为额外使用天数。"
                        })]
                    }) : n.jsxs("div", {
                        className: "space-y-1 text-[13px] leading-relaxed text-foreground",
                        children: [n.jsxs("div", {
                            children: ["本次补差：", n.jsxs("span", {
                                className: "font-semibold text-[var(--color-purple)]",
                                children: ["¥", ro(i.charge_cny)]
                            })]
                        }), n.jsxs("div", {
                            children: ["到账余额：", n.jsxs("span", {
                                className: "font-semibold text-[var(--color-purple)]",
                                children: ["+$", ro(i.add_usd)]
                            })]
                        }), n.jsx("div", {
                            className: "pt-1 text-muted-foreground",
                            children: "立即切换到新套餐，原余额按规则结转。"
                        })]
                    })]
                })]
            })]
        }), n.jsxs("section", {
            className: `${kh} p-6`,
            children: [n.jsx("div", {
                className: "mb-4 text-[13px] font-medium uppercase tracking-wide text-muted-foreground",
                children: "选择支付方式"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-3 md:grid-cols-2",
                children: [n.jsx(OA, {
                    kind: "alipay",
                    disabled: !!g,
                    loading: g === "alipay",
                    onClick: () => b("alipay")
                }), n.jsx(OA, {
                    kind: "wxpay",
                    disabled: !!g,
                    loading: g === "wxpay",
                    onClick: () => b("wxpay")
                })]
            }), n.jsx("div", {
                className: "mt-4 text-[12px] leading-relaxed text-muted-foreground",
                children: "提交订单即表示同意按所选套餐计费。支付完成后将自动返回网关，余额通常在数秒内到账。"
            })]
        })]
    })
}

