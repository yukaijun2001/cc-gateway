function oJ() {
    const [e] = Ud(), t = ai(), r = {};
    e.forEach((S, E) => {
        r[E] = S
    });
    const s = r.out_trade_no || "",
        i = r.trade_status || null,
        [a, o] = p.useState("loading"),
        [u, d] = p.useState(null),
        [h, m] = p.useState(null),
        [x, g] = p.useState(0),
        [B, _] = p.useState(wv),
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
                const E = await Q("/subscription/activate", {
                    method: "POST",
                    body: JSON.stringify(r)
                });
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
        _(wv);
        const S = setInterval(() => {
                _(M => M > 0 ? M - 1 : 0)
            }, 1e3),
            E = setTimeout(async () => {
                clearInterval(S);
                try {
                    const M = await Q(`/subscription/order/${encodeURIComponent(s)}`);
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
                        return z >= Cv ? y(!0) : _(wv), z
                    })
                } catch {
                    g(M => {
                        const A = M + 1;
                        return A >= Cv && y(!0), A
                    })
                }
            }, wv * 1e3);
        return () => {
            clearInterval(S), clearTimeout(E)
        }
    }, [a, x, b, s]);
    const k = async () => {
        if (s) {
            o("loading");
            try {
                const S = await Q(`/subscription/order/${encodeURIComponent(s)}`);
                d(S), S.payment_status === "paid" ? o("success") : S.payment_status === "failed" ? o("failed") : (y(!1), g(0), o("pending"))
            } catch (S) {
                const E = S instanceof Error ? S.message : "刷新失败";
                m(E), o("not_found")
            }
        }
    };
    if (a === "not_found") return n.jsx("div", {
        className: `${bv} max-w-[560px] mx-auto p-8 border border-border`,
        children: n.jsxs("div", {
            className: "flex flex-col items-center text-center",
            children: [n.jsx(lJ, {}), n.jsx("h1", {
                className: "mt-5 text-[22px] font-semibold text-foreground",
                children: "找不到该订单"
            }), n.jsx("p", {
                className: "mt-2 text-[14px] text-muted-foreground leading-relaxed",
                children: h || (s ? `订单号 ${s} 无效或不属于你` : "缺少订单号，无法查询支付结果")
            }), n.jsx("button", {
                onClick: () => t("/plans"),
                className: "mt-8 px-6 py-2.5 bg-[var(--color-blue)] text-white text-[14px] font-medium rounded-full hover:opacity-90 transition-colors",
                children: "返回套餐"
            })]
        })
    });
    if (a === "loading" || a === "pending") {
        const S = a === "pending",
            E = S ? b ? "支付处理中" : "再次核对中" : "正在确认支付结果",
            M = S ? b ? "支付稍有延迟，你可以手动刷新或稍后回来查看" : `${B} 秒后自动刷新（第 ${Math.min(x+1,Cv)} / ${Cv} 次）` : "请稍候，我们正在与支付平台核对";
        return n.jsx("div", {
            className: `${bv} max-w-[560px] mx-auto p-10 border border-border`,
            children: n.jsxs("div", {
                className: "flex flex-col items-center text-center",
                children: [n.jsx(sJ, {}), n.jsx("h1", {
                    className: "mt-6 text-[20px] font-semibold text-foreground",
                    children: E
                }), n.jsx("p", {
                    className: "mt-2 text-[13px] text-muted-foreground",
                    children: M
                }), S && u && n.jsxs("dl", {
                    className: "mt-6 w-full divide-y divide-border border-y border-border text-left",
                    children: [n.jsx(il, {
                        label: "套餐",
                        children: n.jsxs("span", {
                            className: "inline-flex items-center gap-2",
                            children: [n.jsx("span", {
                                className: "font-medium",
                                children: u.plan_name ?? "—"
                            }), n.jsx(f0, {
                                planType: u.plan_type,
                                subtype: u.subtype
                            })]
                        })
                    }), n.jsx(il, {
                        label: "金额",
                        children: n.jsx("span", {
                            className: "tabular-nums",
                            children: h0(u.amount, u.currency)
                        })
                    }), n.jsx(il, {
                        label: "订单号",
                        children: n.jsx("span", {
                            className: "font-mono text-[12px] text-muted-foreground",
                            children: u.out_trade_no
                        })
                    })]
                }), S && b && n.jsxs("div", {
                    className: "mt-6 flex gap-3",
                    children: [n.jsx("button", {
                        onClick: k,
                        className: "px-5 py-2 bg-[var(--color-blue)] text-white text-[13px] font-medium rounded-full hover:opacity-90 transition-colors",
                        children: "手动刷新"
                    }), n.jsx("button", {
                        onClick: () => t("/billing"),
                        className: "px-5 py-2 text-[var(--color-blue)] text-[13px] font-medium rounded-full border border-[var(--color-blue)]/30 hover:bg-[var(--color-blue)]/5 transition-colors",
                        children: "稍后再来"
                    })]
                })]
            })
        })
    }
    if (a === "success" && u) {
        const E = u.plan_type === "pool" ? "本周期可用" : "账户额度";
        return n.jsxs("div", {
            className: `${bv} max-w-[560px] mx-auto p-8 border border-border`,
            children: [n.jsxs("div", {
                className: "flex flex-col items-center text-center",
                children: [n.jsx(iJ, {}), n.jsx("h1", {
                    className: "mt-5 text-[22px] font-semibold text-foreground",
                    children: "支付成功"
                }), n.jsx("p", {
                    className: "mt-2 text-[13px] text-muted-foreground",
                    children: "订阅已激活，现在可以开始使用"
                })]
            }), n.jsxs("dl", {
                className: "mt-7 divide-y divide-border border-y border-border",
                children: [n.jsx(il, {
                    label: "套餐",
                    children: n.jsxs("span", {
                        className: "inline-flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-medium",
                            children: u.plan_name ?? "—"
                        }), n.jsx(f0, {
                            planType: u.plan_type,
                            subtype: u.subtype
                        })]
                    })
                }), n.jsx(il, {
                    label: "金额",
                    children: n.jsx("span", {
                        className: "tabular-nums",
                        children: h0(u.amount, u.currency)
                    })
                }), u.balance != null && n.jsx(il, {
                    label: E,
                    children: n.jsxs("span", {
                        className: "tabular-nums text-[var(--color-blue)] font-semibold",
                        children: ["$", Number(u.balance).toFixed(2)]
                    })
                }), n.jsx(il, {
                    label: "有效期至",
                    children: n.jsx("span", {
                        children: rJ(u.expires_at)
                    })
                }), n.jsx(il, {
                    label: "订单号",
                    children: n.jsx("span", {
                        className: "font-mono text-[12px] text-muted-foreground",
                        children: u.out_trade_no
                    })
                }), n.jsx(il, {
                    label: "支付时间",
                    children: n.jsx("span", {
                        className: "tabular-nums",
                        children: tJ(u.paid_at)
                    })
                })]
            }), n.jsxs("div", {
                className: "mt-7 flex gap-3 justify-center",
                children: [n.jsx("button", {
                    onClick: () => t("/plans"),
                    className: "px-6 py-2.5 bg-[var(--color-blue)] text-white text-[14px] font-medium rounded-full hover:opacity-90 transition-colors",
                    children: "查看余额"
                }), n.jsx("button", {
                    onClick: () => t("/billing"),
                    className: "px-6 py-2.5 text-[var(--color-blue)] text-[14px] font-medium rounded-full border border-[var(--color-blue)]/30 hover:bg-[var(--color-blue)]/5 transition-colors",
                    children: "去账单"
                })]
            })]
        })
    }
    const D = i && i !== "TRADE_SUCCESS" ? nJ(i) : (u == null ? void 0 : u.payment_status) === "failed" ? "支付失败，未能完成扣款" : "交易未成功",
        O = (u == null ? void 0 : u.plan_id) ?? null,
        N = (u == null ? void 0 : u.out_trade_no) ?? s;
    return n.jsxs("div", {
        className: `${bv} max-w-[560px] mx-auto p-8 border border-border`,
        children: [n.jsxs("div", {
            className: "flex flex-col items-center text-center",
            children: [n.jsx(aJ, {}), n.jsx("h1", {
                className: "mt-5 text-[22px] font-semibold text-foreground",
                children: "支付未完成"
            }), n.jsx("p", {
                className: "mt-2 text-[13px] text-muted-foreground leading-relaxed",
                children: D
            })]
        }), u && n.jsxs("dl", {
            className: "mt-7 divide-y divide-border border-y border-border",
            children: [n.jsx(il, {
                label: "套餐",
                children: n.jsxs("span", {
                    className: "inline-flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "font-medium",
                        children: u.plan_name ?? "—"
                    }), n.jsx(f0, {
                        planType: u.plan_type,
                        subtype: u.subtype
                    })]
                })
            }), n.jsx(il, {
                label: "金额",
                children: n.jsx("span", {
                    className: "tabular-nums",
                    children: h0(u.amount, u.currency)
                })
            }), n.jsx(il, {
                label: "订单号",
                children: n.jsx("span", {
                    className: "font-mono text-[12px] text-muted-foreground",
                    children: u.out_trade_no
                })
            })]
        }), n.jsxs("div", {
            className: "mt-7 flex gap-3 justify-center",
            children: [n.jsx("button", {
                onClick: () => {
                    t(O ? `/checkout/${O}?resume=${encodeURIComponent(N)}` : "/plans")
                },
                className: "px-6 py-2.5 bg-[var(--color-blue)] text-white text-[14px] font-medium rounded-full hover:opacity-90 transition-colors",
                children: "重新支付"
            }), n.jsx("button", {
                onClick: () => t("/plans"),
                className: "px-6 py-2.5 text-[var(--color-blue)] text-[14px] font-medium rounded-full border border-[var(--color-blue)]/30 hover:bg-[var(--color-blue)]/5 transition-colors",
                children: "返回套餐"
            })]
        })]
    })
}
const cJ = /^[A-Za-z0-9_\u4e00-\u9fa5]{4,32}$/;

function uJ(e) {
    return e === "admin" ? "管理员" : e === "user" ? "用户" : e ?? "-"
}

function dJ(e) {
    if (!e || typeof e != "string") return null;
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return null;
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0");
    return `${r}-${s}-${i}`
}

