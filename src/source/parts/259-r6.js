function r6({
    open: e,
    accountId: t,
    accountName: r,
    provider: s,
    credentialKind: i,
    inferenceBackend: a = "native",
    onClose: o,
    onSuccess: u
}) {
    const d = s === "anthropic" && a === "native" ? i === "session_access" ? "si_token" : i === "long_lived_access" ? "setup_token" : "new" : "new",
        [h, m] = p.useState(d),
        [x, g] = p.useState(null),
        [B, _] = p.useState(""),
        [b, y] = p.useState(""),
        [j, k] = p.useState(""),
        [D, O] = p.useState(s_),
        [N, S] = p.useState(!1),
        [E, M] = p.useState(!1),
        [A, z] = p.useState(""),
        G = h === "new" || h === "setup_token",
        R = t6(s, a);
    p.useEffect(() => {
        e && (m(d), g(null), _(""), y(""), k(""), O(s_()), S(!1), M(!1), z(""))
    }, [e, t, d]);

    function K(L) {
        m(L), g(null), _(""), y(""), k(""), z(""), M(!1)
    }

    function P(L) {
        const H = XF(L);
        H && At.alert(H, {
            title: "订阅校验未通过"
        }), z(L instanceof Error ? L.message : "重新授权失败，原账号未更新")
    }
    async function I() {
        if (!N) {
            S(!0), z(""), M(!1);
            try {
                const L = await Q(`/admin/oauth-accounts/${t}/reauthorize`, {
                    method: "POST",
                    body: JSON.stringify({
                        oauth_flow: h === "setup_token" ? "setup_token" : "login"
                    })
                });
                g(L), _("")
            } catch (L) {
                P(L)
            } finally {
                S(!1)
            }
        }
    }
    async function $() {
        if (x) try {
            await Tf(x.url), M(!0)
        } catch (L) {
            P(L)
        }
    }
    async function Y() {
        if (N || G && (!x || !B.trim())) return;
        let L = G ? "exchange" : "import",
            H = G ? {
                code: gx(B)
            } : {
                mode: h
            };
        if (h === "si_token" || h === "access_token") {
            const re = (h === "si_token" ? QF : ZF)(b);
            if (re.entries.length !== 1 || re.invalidLines.length) {
                z(`请填写一条完整的 ${h==="si_token"?"SI":"OAT"} Token，也可粘贴“账号名 | Token”`);
                return
            }
            H.access_token = re.entries[0].accessToken, h === "si_token" ? (L = "si", H = {
                access_token: H.access_token
            }) : H.expires_at = new Date(D).getTime()
        } else if (h === "session_key" || h === "session_key_si") {
            const re = e6(b);
            if (re.length !== 1) {
                z("重新授权一次只能填写一条 SK");
                return
            }
            H.session_key = re[0]
        } else h === "import" && (H.refresh_token = j.trim(), H.access_token = b.trim() || void 0);
        S(!0), z("");
        try {
            const re = await Q(`/admin/oauth-accounts/${t}/reauthorize/${L}`, {
                method: "POST",
                body: JSON.stringify(H)
            });
            y(""), k(""), u(re)
        } catch (re) {
            P(re), G && (g(null), _(""))
        } finally {
            S(!1)
        }
    }
    const V = G ? !x || !!B.trim() : h === "import" ? !!(j.trim() || b.trim()) : !!b.trim(),
        W = () => {
            N || o()
        },
        X = h === "si_token" ? "新的 SI Token" : h === "access_token" ? "新的 OAT" : "SK / Session Key";
    return n.jsx(ir, {
        open: e,
        title: `重新授权 · ${r}`,
        onClose: W,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                onClick: W,
                disabled: N,
                children: "取消"
            }), n.jsx(F, {
                variant: "primary",
                disabled: N || !V,
                onClick: () => void(G && !x ? I() : Y()),
                children: N ? "处理中…" : G && !x ? "生成授权链接" : h === "si_token" ? "验证并更新 SI" : h === "session_key_si" ? "授权并换取 SI" : "更新该账号授权"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4 text-[12px]",
            children: [n.jsx("div", {
                className: "flex flex-wrap gap-2",
                children: R.map(L => n.jsx(F, {
                    variant: h === L.value ? "primary" : "default",
                    size: "sm",
                    disabled: N,
                    onClick: () => K(L.value),
                    children: cT[L.value]
                }, L.value))
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[var(--ink-2)] space-y-1",
                children: [n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx(he, {
                        tone: "warn",
                        children: "账号绑定授权"
                    }), n.jsx("span", {
                        children: cT[h]
                    })]
                }), n.jsxs("p", {
                    children: ["本流程只更新账号「", r, "」，不会新建账号。"]
                }), n.jsx("p", {
                    children: "账号 ID、供应商归属、分组、出口代理、运行策略以及 7d / 30d 历史都会保留。"
                }), n.jsx("p", {
                    children: "按账号 UUID 和组织 UUID 校验；身份不一致时拒绝更新。"
                }), h === "si_token" && n.jsx("p", {
                    children: "粘贴同一账号和组织的新 SI；当前启停和冷却状态会保留，订阅额度不会重置。"
                }), h === "session_key_si" && n.jsx("p", {
                    children: "通过 SK 授权后自动换取 SI，并保存后续续期授权。账号需具备远控权限；转换失败时保留原凭据。"
                }), h === "setup_token" && n.jsx("p", {
                    children: "长期 Token 不包含 RT；如果上游不能提供 UUID，无法替换已绑定身份的账号。"
                })]
            }), A && n.jsx("div", {
                className: "border border-[var(--err)] text-[var(--err)] rounded px-3 py-2",
                children: A
            }), !G && h !== "import" && n.jsx(te, {
                label: X,
                hint: h === "si_token" ? "支持完整 SI，或“账号名 | SI”。" : "只填写本次要更新的一条凭据。",
                children: n.jsx("textarea", {
                    value: b,
                    onChange: L => y(L.target.value),
                    rows: 5,
                    disabled: N,
                    spellCheck: !1,
                    autoComplete: "off",
                    placeholder: h === "si_token" ? "sk-ant-si-… 或 账号名 | sk-ant-si-…" : h === "access_token" ? "sk-ant-oat01-…" : "sk-ant-sid…",
                    className: "w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded resize-y"
                })
            }), h === "import" && n.jsxs(n.Fragment, {
                children: [n.jsx(te, {
                    label: "Refresh Token",
                    hint: "填写 RT 兑换新 AT；也可填写下方 AT。",
                    children: n.jsx(ge, {
                        value: j,
                        onChange: L => k(L.target.value),
                        disabled: N,
                        autoComplete: "off",
                        placeholder: "sk-ant-ort…"
                    })
                }), n.jsx(te, {
                    label: "Access Token（可选）",
                    hint: "填写 AT 时直接校验它的 UUID；RT 可留空。",
                    children: n.jsx(ge, {
                        value: b,
                        onChange: L => y(L.target.value),
                        disabled: N,
                        autoComplete: "off",
                        placeholder: "access_token"
                    })
                })]
            }), h === "access_token" && n.jsx(te, {
                label: "到期时间",
                children: n.jsx(ge, {
                    type: "datetime-local",
                    value: D,
                    onChange: L => O(L.target.value),
                    disabled: N
                })
            }), G && x && n.jsxs(n.Fragment, {
                children: [n.jsxs(te, {
                    label: "授权链接",
                    hint: "链接和回调状态 10 分钟有效，且只能成功使用一次。",
                    children: [n.jsx("code", {
                        className: "block border border-[var(--rule)] bg-[var(--mute-bg)] px-2.5 py-2 font-mono text-[11px] rounded break-all select-all",
                        children: x.url
                    }), n.jsxs("div", {
                        className: "flex flex-wrap gap-2 mt-2",
                        children: [n.jsx(F, {
                            variant: "default",
                            size: "sm",
                            onClick: () => void $(),
                            children: E ? "已复制" : "复制链接"
                        }), n.jsx(F, {
                            variant: "default",
                            size: "sm",
                            onClick: () => window.open(x.url, "_blank", "noopener,noreferrer"),
                            children: "打开浏览器"
                        }), n.jsx(F, {
                            variant: "ghost",
                            size: "sm",
                            onClick: () => void I(),
                            disabled: N,
                            children: "重新生成"
                        })]
                    })]
                }), n.jsx(te, {
                    label: "回调地址或 code#state",
                    hint: "完成浏览器授权后，粘贴完整回调地址或 code#state。",
                    children: n.jsx("textarea", {
                        value: B,
                        onChange: L => _(gx(L.target.value)),
                        placeholder: "完整回调地址或 code#state",
                        rows: 3,
                        disabled: N,
                        className: "w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] rounded resize-y"
                    })
                })]
            })]
        })
    })
}

function IZ(e) {
    return e === "active" ? "ok" : e === "disabled" ? "mute" : "err"
}

function uT(e) {
    return e === "active" ? "正常" : e === "disabled" ? "已停用" : e === "error" ? "异常" : e
}

function FZ(e) {
    return e === "token_error" ? "Token 异常" : e === "revoked" ? "授权已撤销" : e === "identity_verification_required" ? "需身份验证" : e || "unknown"
}

function $Z(e) {
    return e === "healthy" ? "ok" : ["failed", "token_error", "revoked", "identity_verification_required"].includes(e) ? "err" : e === "degraded" ? "warn" : "mute"
}

