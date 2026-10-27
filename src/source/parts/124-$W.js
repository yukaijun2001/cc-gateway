function $W() {
    var g, B;
    const [e, t] = p.useState(null), [r, s] = p.useState(null);
    if (p.useEffect(() => {
            Q("/me/billing").then(t).catch(_ => s(_.message || "Failed to load billing"))
        }, []), r) return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "账单"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "额度 · 订阅 · 充值流水"
            })]
        }), n.jsxs("div", {
            className: "p-6 rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] text-[13px] text-[var(--err)]",
            children: ["加载失败：", r]
        })]
    });
    if (!e) return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "账单"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "额度 · 订阅 · 充值流水"
            })]
        }), n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "加载中…"
        })]
    });
    const i = e.activeSubscriptions ?? (e.activeSubscription ? [e.activeSubscription] : []),
        {
            balance: a
        } = e,
        o = e.dailyUsage ?? [],
        u = o.reduce((_, b) => _ + (b.spend_usd ?? 0), 0),
        d = o.reduce((_, b) => _ + (b.topup_cny ?? 0), 0),
        h = u / 30,
        m = o.reduce((_, b) => Math.max(_, b.spend_usd ?? 0), 0),
        x = [{
            key: "created_at",
            header: "时间",
            render: _ => n.jsx("span", {
                className: "tabular-nums whitespace-nowrap text-[var(--ink-2)]",
                children: OW(_.paid_at ?? _.created_at)
            })
        }, {
            key: "out_trade_no",
            header: "订单号",
            render: _ => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: _.out_trade_no || "-"
            })
        }, {
            key: "amount",
            header: "金额",
            className: "text-right",
            render: _ => n.jsx("span", {
                className: `tabular-nums font-medium ${_.amount>0&&_.status==="paid"?"text-[var(--ok)]":"text-[var(--ink)]"}`,
                children: Pp(_.amount, a.currency)
            })
        }, {
            key: "status",
            header: "状态",
            className: "text-center",
            render: _ => n.jsx(he, {
                tone: PW(_.status),
                children: MW(_.status)
            })
        }, {
            key: "trade_no",
            header: "交易号",
            render: _ => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: _.trade_no || "-"
            })
        }];
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-8",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "账单"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "额度 · 订阅 · 充值流水"
            })]
        }), n.jsx(Ak, {
            wallet: e.wallet
        }), n.jsxs(FW, {
            title: "最近 30 天",
            children: [n.jsxs("div", {
                className: "grid grid-cols-1 md:grid-cols-3 gap-6",
                children: [n.jsx(c0, {
                    label: "30 天消耗",
                    value: `$ ${u.toFixed(2)}`,
                    emphasize: !0,
                    hint: "按 USD 记账（基于模型调用成本）"
                }), n.jsx(c0, {
                    label: "30 天充值",
                    value: `¥ ${d.toFixed(2)}`,
                    hint: "已支付订单金额合计"
                }), n.jsx(c0, {
                    label: "日均消耗",
                    value: `$ ${h.toFixed(2)}`,
                    hint: "30 天总消耗 ÷ 30"
                })]
            }), o.length === 0 ? n.jsx("div", {
                className: "mt-6 text-[12px] text-[var(--mute)]",
                children: "暂无消费记录。"
            }) : n.jsxs("div", {
                className: "mt-6",
                children: [n.jsx(IW, {
                    daily: o,
                    maxDailySpend: m,
                    currency: a.currency
                }), n.jsxs("div", {
                    className: "mt-2 flex justify-between text-[10px] font-mono text-[var(--ink-3)]",
                    children: [n.jsx("span", {
                        children: (g = o[0]) == null ? void 0 : g.day
                    }), n.jsx("span", {
                        children: (B = o[o.length - 1]) == null ? void 0 : B.day
                    })]
                }), n.jsxs("div", {
                    className: "mt-2 flex items-center gap-4 text-[11px] text-[var(--mute)]",
                    children: [n.jsxs("span", {
                        className: "inline-flex items-center gap-1.5",
                        children: [n.jsx("span", {
                            className: "w-2 h-2 rounded-sm bg-[var(--accent)]"
                        }), " 每日消耗 (USD)"]
                    }), n.jsxs("span", {
                        className: "inline-flex items-center gap-1.5",
                        children: [n.jsx("span", {
                            className: "w-2 h-2 rounded-sm bg-[var(--info)]"
                        }), " 当日充值"]
                    })]
                })]
            })]
        }), n.jsxs("section", {
            children: [n.jsx("h2", {
                className: "text-[14px] font-medium mb-4 text-[var(--ink)]",
                children: "账户记录"
            }), e.subscriptionHistory.length === 0 ? n.jsx("div", {
                className: "text-[13px] text-[var(--mute)]",
                children: "暂无记录。"
            }) : n.jsx("ul", {
                className: "relative border-l border-[var(--rule)] pl-5 space-y-5",
                children: e.subscriptionHistory.map((_, b) => {
                    const y = i.some(O => O.id === _.id),
                        j = TW(_.plan_type),
                        k = _.status === "merged",
                        D = b === e.subscriptionHistory.length - 1;
                    return n.jsxs("li", {
                        className: "relative",
                        children: [n.jsx("span", {
                            className: "absolute -left-[27px] top-[5px] w-[11px] h-[11px] rounded-full border-2 border-[var(--surface)]",
                            style: {
                                background: y ? "var(--accent)" : k ? "var(--info)" : "var(--ink-3)"
                            }
                        }), n.jsxs("div", {
                            className: "flex flex-wrap items-center gap-2 text-[13px]",
                            children: [n.jsx("span", {
                                className: "font-medium text-[var(--ink)]",
                                children: _.plan_name
                            }), n.jsx(he, {
                                tone: j ? "info" : "accent",
                                children: AW(_.plan_type)
                            }), n.jsx(he, {
                                tone: RW(_.status),
                                children: LW(_.status)
                            }), y && n.jsx(he, {
                                tone: "ok",
                                children: "当前"
                            }), D && !k && n.jsx("span", {
                                className: "text-[11px] text-[var(--mute)]",
                                children: j ? "首次发放" : "首次订阅"
                            })]
                        }), n.jsxs("div", {
                            className: "mt-1 text-[12px] text-[var(--ink-3)] tabular-nums",
                            children: [o0(_.starts_at ?? _.created_at), !k && (j ? _.expires_at ? ` · 失效 ${o0(_.expires_at)}` : "" : ` → ${_.expires_at?o0(_.expires_at):"无到期"}`), n.jsx("span", {
                                className: "mx-2 text-[var(--rule)]",
                                children: "|"
                            }), n.jsxs("span", {
                                children: ["金额 ", Pp(_.price, _.currency)]
                            }), k ? n.jsxs(n.Fragment, {
                                children: [n.jsx("span", {
                                    className: "mx-2 text-[var(--rule)]",
                                    children: "|"
                                }), n.jsxs("span", {
                                    className: "text-[var(--info)]",
                                    children: [Pp(_.price, _.currency), " 已并入当前额度"]
                                })]
                            }) : n.jsxs(n.Fragment, {
                                children: [n.jsx("span", {
                                    className: "mx-2 text-[var(--rule)]",
                                    children: "|"
                                }), n.jsxs("span", {
                                    children: [j ? "余额" : "订阅余额", " ", Pp(_.balance ?? 0, _.currency)]
                                })]
                            })]
                        })]
                    }, _.id)
                })
            })]
        }), n.jsxs("section", {
            children: [n.jsx("h2", {
                className: "text-[14px] font-medium mb-4 text-[var(--ink)]",
                children: "充值流水"
            }), n.jsx("div", {
                className: "rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] overflow-hidden",
                children: n.jsx(Sr, {
                    rows: e.payments,
                    columns: x,
                    emptyLabel: "暂无充值记录。"
                })
            })]
        })]
    })
}
const HW = {
        monthly: "月卡",
        daily: "日卡",
        per_use: "次卡"
    },
    UW = {
        monthly: "/月",
        daily: "/天",
        per_use: "/次"
    },
    zW = [{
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

function GW(e) {
    if (e == null || e === "") return null;
    const t = typeof e == "number" ? e : parseFloat(String(e));
    return Number.isFinite(t) ? t : null
}

function qB({
    children: e
}) {
    return n.jsx("div", {
        className: "text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
        children: e
    })
}

