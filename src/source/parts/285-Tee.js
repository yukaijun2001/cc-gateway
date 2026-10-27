function Tee({
    row: e,
    groups: t,
    onOpen: r,
    onReauthorize: s,
    selectable: i = !1,
    selected: a = !1,
    onSelect: o,
    modelUsage: u,
    modelUsageGeneratedAt: d,
    accountPolicyVisible: h = !0
}) {
    var O, N, S, E, M, A, z;
    const m = e.stats.claude_utilization,
        x = e.provider === "openai",
        g = x && e.auth_kind === "oauth",
        B = e.stats.openai_codex_usage,
        _ = Pk(m),
        y = (Array.isArray(e.group_ids) && e.group_ids.length > 0 ? e.group_ids : e.group_id ? [e.group_id] : []).map(G => {
            const R = t.find(K => K.id === G);
            return {
                id: G,
                name: (R == null ? void 0 : R.name) ?? null,
                color: (R == null ? void 0 : R.color) ?? null
            }
        }),
        j = e.provider !== "openai" && e.auth_kind !== "api_key" ? hd(e.subscription_info) : ux(e.account_type),
        k = Gi(e.inference_backend),
        D = k === "docker";
    return n.jsxs("div", {
        className: "relative",
        children: [i && n.jsx("div", {
            className: "absolute left-3 top-3 z-10",
            onClick: G => G.stopPropagation(),
            children: n.jsx(bt, {
                checked: a,
                onChange: G => o == null ? void 0 : o(G.target.checked),
                "aria-label": `选择 ${e.name}`
            })
        }), n.jsxs("button", {
            onClick: r,
            className: `relative h-full w-full text-left border bg-[var(--surface)] rounded-lg p-3 ${s?"pb-14":""} flex flex-col gap-3 hover:border-[var(--ink-3)] hover:shadow-sm transition-all ${a?"border-[var(--ink)] ring-1 ring-[var(--ink)]":"border-[var(--rule)]"}`,
            children: [n.jsxs("div", {
                className: "absolute right-3 top-3 flex items-center gap-1.5",
                children: [D && n.jsx(PV, {}), n.jsx(AV, {
                    provider: e.provider
                })]
            }), n.jsxs("div", {
                className: `flex items-start gap-2 min-w-0 ${D?"pr-16":"pr-8"} ${i?"pl-7":""}`,
                children: [n.jsx(XB, {
                    name: e.name,
                    type: e.account_type
                }), n.jsxs("div", {
                    className: "flex-1 min-w-0",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-1.5 flex-wrap",
                        children: [n.jsx("span", {
                            className: "text-[14px] font-semibold text-[var(--ink)] truncate",
                            children: e.name
                        }), n.jsx(he, {
                            tone: eS(e.status),
                            children: tS(e.status)
                        }), ["token_error", "revoked", "identity_verification_required"].includes(e.health_status) && n.jsx(he, {
                            tone: "err",
                            children: rS(e.health_status)
                        }), n.jsx(he, {
                            tone: D ? "info" : "mute",
                            children: Cd(k)
                        }), j && n.jsx(he, {
                            tone: "mute",
                            children: j
                        }), e.status === "active" && e.stats.cooldown && n.jsx(he, {
                            tone: "warn",
                            children: "冷却"
                        }), o6(e), e.proxy_block_reason && n.jsx(he, {
                            tone: "err",
                            children: "代理不可用"
                        })]
                    }), n.jsxs("div", {
                        className: "text-[11px] text-[var(--ink-3)] truncate font-mono",
                        children: [e.email || e.account_type || "-", " · ", fo(e.last_used_at)]
                    }), n.jsxs("div", {
                        className: "text-[10px] text-[var(--ink-3)] truncate font-mono",
                        children: ["添加 ", MV(e.created_at), D && ` · P${e.proxy_generation??"-"} / T${e.token_revision??"-"}`]
                    }), e.status === "active" && e.stats.cooldown && e.stats.cooldown_reason && n.jsxs("div", {
                        className: "text-[10px] text-[var(--warn)] truncate mt-0.5",
                        children: [e.stats.cooldown_reason, e.stats.cooldown_remaining_seconds > 0 ? ` · ${Lk(e.stats.cooldown_remaining_seconds)}` : ""]
                    }), e.proxy_block_reason && n.jsx("div", {
                        className: "text-[10px] text-[var(--err)] truncate mt-0.5",
                        children: e.proxy_block_reason
                    }), !e.stats.cooldown && !e.proxy_block_reason && e.last_error && !(e.outbound_proxy_id && e.last_error.startsWith("Bound outbound proxy")) && n.jsx("div", {
                        className: "text-[10px] text-[var(--err)] truncate mt-0.5",
                        children: e.last_error
                    }), e.status === "disabled" && e.disabled_at && n.jsxs("div", {
                        className: "text-[10px] text-[var(--ink-3)] truncate mt-0.5 font-mono",
                        children: ["停用于 ", Zp(e.disabled_at)]
                    }), y.length > 0 && n.jsx("div", {
                        className: "mt-1 flex flex-wrap gap-1",
                        children: y.map((G, R) => n.jsx(Su, {
                            id: G.id,
                            name: G.name,
                            color: G.color
                        }, R))
                    })]
                })]
            }), g ? n.jsxs("div", {
                className: "grid grid-cols-2 gap-x-3 gap-y-2",
                title: B ? [`5h: ${fd((O=B.five_hour)==null?void 0:O.resets_at)||"重置时间未知"}`, `7d: ${fd((N=B.seven_day)==null?void 0:N.resets_at)||"重置时间未知"}`].join(`
`) : "暂无 OpenAI 用量数据",
                children: [n.jsx(Eh, {
                    label: "OpenAI 5h",
                    percentage: ((S = B == null ? void 0 : B.five_hour) == null ? void 0 : S.used_percent) ?? 0,
                    color: ml.five_hour,
                    valueLabel: B != null && B.five_hour ? void 0 : "—"
                }), n.jsx(Eh, {
                    label: "OpenAI 7d",
                    percentage: ((E = B == null ? void 0 : B.seven_day) == null ? void 0 : E.used_percent) ?? 0,
                    color: ml.seven_day,
                    valueLabel: B != null && B.seven_day ? void 0 : "—"
                })]
            }) : x ? n.jsx("div", {
                className: "rounded-md bg-[var(--mute-bg)] px-2 py-1.5 text-[10px] text-[var(--ink-3)]",
                children: "OpenAI API Key 按量计费，无 5h / 7d 订阅额度窗口"
            }) : n.jsxs("div", {
                className: "grid grid-cols-2 gap-x-3 gap-y-2",
                children: [n.jsx(Eh, {
                    label: "5h",
                    percentage: vu(m == null ? void 0 : m.five_hour),
                    color: ml.five_hour
                }), n.jsx(Eh, {
                    label: "7d",
                    percentage: vu(m == null ? void 0 : m.seven_day),
                    color: ml.seven_day
                }), n.jsx(Eh, {
                    label: "Fable 5",
                    percentage: vu(_),
                    color: ml.fable,
                    valueLabel: H4(e.stats, e.subscription_info) ?? (_ ? void 0 : U4(_))
                }), n.jsx(Eh, {
                    label: "Sonnet",
                    percentage: vu(m == null ? void 0 : m.seven_day_sonnet),
                    color: ml.sonnet
                })]
            }), n.jsx(c6, {
                row: e
            }), n.jsxs("div", {
                className: "grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-2",
                children: [n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "text-[10px] text-[var(--ink-3)]",
                        children: "Opus 已用额度"
                    }), n.jsx(_f, {
                        usage: u,
                        model: "opus",
                        generatedAt: d
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("div", {
                        className: "text-[10px] text-[var(--ink-3)]",
                        children: "Fable 已用额度"
                    }), n.jsx(_f, {
                        usage: u,
                        model: "fable",
                        generatedAt: d
                    })]
                })]
            }), n.jsx(Mee, {
                row: e,
                policyVisible: h
            }), n.jsx(Pee, {
                row: e
            }), n.jsxs("div", {
                className: "pt-2 border-t border-[var(--rule-2)] flex items-center justify-between text-[11px] text-[var(--ink-3)] tabular-nums font-mono",
                children: [n.jsxs("span", {
                    children: [(((M = e.stats) == null ? void 0 : M.daily_req) ?? 0).toLocaleString(), " 请求"]
                }), n.jsxs("span", {
                    children: [(((A = e.stats) == null ? void 0 : A.daily_tok) ?? 0).toLocaleString(), " tok"]
                }), n.jsx("span", {
                    className: "text-[var(--ink)] font-medium",
                    children: q4((z = e.stats) == null ? void 0 : z.daily_cost)
                })]
            })]
        }), s && n.jsx("div", {
            className: "absolute bottom-3 right-3",
            children: n.jsx(F, {
                variant: "default",
                size: "sm",
                onClick: s,
                children: "重新授权"
            })
        })]
    })
}

