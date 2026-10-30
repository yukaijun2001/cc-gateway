function NW({
    client: e,
    groups: t,
    onClose: r,
    onSaved: s
}) {
    const [i, a] = p.useState(""), [o, u] = p.useState("auto"), [d, h] = p.useState(""), [m, x] = p.useState("override"), [g, B] = p.useState("0"), [_, b] = p.useState("0"), [y, j] = p.useState("off"), [k, D] = p.useState(""), [O, N] = p.useState(!1), [S, E] = p.useState("");
    if (p.useEffect(() => {
            e && (a(e.name), u(e.group_id ?? "auto"), h(e.quota_usd === null || e.quota_usd === void 0 || e.quota_usd === "" ? "" : String(e.quota_usd)), B(String(Number(e.quota_5h_usd ?? 0))), b(String(Number(e.quota_7d_usd ?? 0))), j(e.ip_allowlist_mode ?? "off"), D((e.allowed_ips ?? []).join(`
`)), x("override"), E(""))
        }, [e]), !e) return null;
    const M = e.quota_usd === null || e.quota_usd === void 0 || e.quota_usd === "" ? null : Number(e.quota_usd),
        A = K => {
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
            const K = {};
            if (i.trim() && i.trim() !== e.name && (K.name = i.trim()), o !== (e.group_id ?? "auto") && (K.group_id = o === "auto" ? null : o), G.error) {
                E(G.error);
                return
            }
            const P = M === null ? "" : String(M);
            (G.value === null ? "" : String(G.value)) !== P && (K.quota_usd = G.value);
            const $ = (ue, ye) => {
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
            const L = A4(k),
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
                await Q(`/clients/${e.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(K)
                }), s("已保存"), r()
            } catch (ue) {
                E(ue instanceof Error ? ue.message : "保存失败")
            } finally {
                N(!1)
            }
        };
    return n.jsx(ir, {
        open: !0,
        size: "lg",
        title: `编辑令牌 · ${e.name}`,
        onClose: r,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                onClick: r,
                children: "取消"
            }), n.jsx(F, {
                variant: "primary",
                onClick: R,
                disabled: O,
                children: O ? "保存中…" : "保存"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4",
            children: [n.jsx(te, {
                label: "名称",
                children: n.jsx(ge, {
                    value: i,
                    onChange: K => a(K.target.value),
                    placeholder: "my-macbook"
                })
            }), n.jsx(te, {
                label: "调度组",
                hint: "决定请求落到哪个 OAuth 账号池,不同分组成本倍率不同",
                children: n.jsxs("select", {
                    value: o,
                    onChange: K => u(K.target.value),
                    className: "w-full px-3 py-1.5 text-[13px] bg-[var(--surface)] border border-[var(--rule)] rounded text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]",
                    children: [n.jsx("option", {
                        value: "auto",
                        children: "自动 (调度器选最低倍率组)"
                    }), t.map(K => n.jsxs("option", {
                        value: K.id,
                        children: [K.name, " · ×", Number(K.cost_multiplier).toFixed(2), K.is_default ? " (默认)" : ""]
                    }, K.id))]
                })
            }), n.jsx(te, {
                label: "额度上限 (USD)",
                hint: m === "override" ? "留空 = 无限;超出后请求立即返回 402" : m === "increase" ? "在当前额度基础上增加,留空 = 不变" : "在当前额度基础上减少,最低为 0,留空 = 不变",
                children: n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx(_r, {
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
                    }), n.jsx(ge, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: d,
                        onChange: K => h(K.target.value),
                        placeholder: m === "override" ? "无限" : "0"
                    }), n.jsx("div", {
                        className: "text-[11px] text-[var(--ink-3)]",
                        children: G.error ? G.error : `当前 ${M===null?"无限":ud(M)} → 变更后 ${G.value===null?"无限":ud(G.value)}`
                    })]
                })
            }), n.jsxs("div", {
                className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                children: [n.jsx(te, {
                    label: "5小时限额 (USD)",
                    hint: "0 = 不限制;按过去 5 小时滚动统计",
                    children: n.jsx(ge, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: g,
                        onChange: K => B(K.target.value),
                        placeholder: "0"
                    })
                }), n.jsx(te, {
                    label: "周限额 (USD)",
                    hint: "0 = 不限制;按过去 7 天滚动统计",
                    children: n.jsx(ge, {
                        type: "number",
                        min: "0",
                        step: "0.0001",
                        value: _,
                        onChange: K => b(K.target.value),
                        placeholder: "0"
                    })
                })]
            }), n.jsx(_W, {
                clientId: e.id,
                mode: y,
                text: k,
                onModeChange: K => {
                    j(K), E("")
                },
                onTextChange: K => {
                    D(K), E("")
                }
            }), S && n.jsx("div", {
                className: "text-[11px]",
                style: {
                    color: "var(--err)"
                },
                children: S
            })]
        })
    })
}

