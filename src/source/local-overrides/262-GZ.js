function GZ({
    accountId: e,
    readOnly: t = !1,
    groups: r,
    open: s,
    onClose: i,
    onChange: a,
    canSwitchBackend: o,
    groupSelectionRequired: u
}) {
    var Xt, Cr, Qt, se, st, yt, pr, os, Tr, Qn, Ur, zr, Jt, er, Rt, pn;
    const d = Or(Be => Be.user),
        h = si(d),
        m = m4(d),
        x = m && p4(d),
        [g, B] = p.useState(null),
        [_, b] = p.useState(0),
        y = W4(e ? [e] : [], "", s && !!e && (g == null ? void 0 : g.account.id) === e, _),
        [j, k] = p.useState(!1),
        [D, O] = p.useState(null),
        [N, S] = p.useState(null),
        [E, M] = p.useState(!1),
        [A, z] = p.useState(null),
        [G, R] = p.useState(!1),
        [K, P] = p.useState(!1),
        [I, $] = p.useState([]),
        [Y, V] = p.useState(Qr),
        [W, X] = p.useState(Qr),
        [L, H] = p.useState("slots"),
        [re, ue] = p.useState(La),
        [ye, Me] = p.useState(La),
        [Re, We] = p.useState(""),
        [_e, Te] = p.useState(""),
        [De, Z] = p.useState(""),
        [le, Ue] = p.useState(""),
        [Ze, $e] = p.useState([]),
        [Qe, Ct] = p.useState(null),
        [ve, dt] = p.useState(null),
        [Ut, ct] = p.useState(null);
    p.useEffect(() => {
        if (!N) return;
        const Be = window.setTimeout(() => S(null), 6e3);
        return () => window.clearTimeout(Be)
    }, [N]);
    const mt = p.useCallback(async () => {
        if (e) {
            k(!0), O(null);
            try {
                const Be = await Q(`/admin/oauth-accounts/${e}`);
                jk(Be) && yd(), B(Be);
                const pt = Array.isArray(Be.account.group_ids) ? Be.account.group_ids.filter(lr => typeof lr == "string" && lr.length > 0) : Be.account.group_id ? [Be.account.group_id] : [];
                $(pt);
                const Et = HZ(Be.account);
                V(Et), X(Et);
                const gt = zZ(Be.account.auth_kind ?? "oauth", Be.account.options);
                ue(gt), Me(gt);
                const ne = Be.account.outbound_proxy_id ?? "";
                We(ne), Te(ne);
                const je = Be.account.docker_machine_auth_code ?? "";
                Z(je), Ue(je);
                const Je = Gi(Be.account.inference_backend),
                    tr = new URLSearchParams({
                        limit: "1000",
                        available_for_binding: "1",
                        inference_backend: Je
                    });
                ne && tr.set("include_proxy_id", ne);
                const sr = `/admin/outbound-proxies?${tr.toString()}`,
                    xr = await Q(sr);
                $e(fj(xr.proxies ?? [], Je))
            } catch (Be) {
                O(Be instanceof Error ? Be.message : "Failed to load account"), $e([])
            } finally {
                k(!1)
            }
        }
    }, [e]);
    p.useEffect(() => {
        if (z(null), !s || !e) {
            B(null), Ct(null), dt(null), ct(null);
            return
        }
        mt()
    }, [s, e, mt]), p.useEffect(() => {
        if (!(!s || !e)) {
            if (!o && L === "runtime") {
                H("policy");
                return
            }
            if ((g == null ? void 0 : g.account.provider) === "openai" && (L === "slots" || L === "disguise")) {
                H("policy");
                return
            }
            L === "slots" && Qe === null && (g == null ? void 0 : g.account.provider) !== "openai" && Q(`/admin/oauth-accounts/${e}/session-slots`).then(Be => Ct({
                ...Be,
                history: Be.history ?? []
            })).catch(() => Ct({
                max_sessions: 0,
                slots: [],
                history: []
            })), L === "disguise" && (g == null ? void 0 : g.account.provider) !== "openai" && (ve === null && Q(`/admin/oauth-accounts/${e}/disguise-status`).then(dt).catch(() => dt({
                status: "not_learned",
                using_defaults: !0
            })), Ut === null && Q("/admin/cc-disguise-templates").then(Be => ct(Be.items ?? [])).catch(() => ct([])))
        }
    }, [L, s, e, Qe, ve, Ut, g == null ? void 0 : g.account.provider, g == null ? void 0 : g.account.inference_backend, o]);
    async function q() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                const Be = g.account.status === "active" ? "disabled" : "active";
                await Q(`/admin/oauth-accounts/${g.account.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: Be
                    })
                }), await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: Be === "active" ? "账号已启用" : "账号已停用"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to update status";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `更新账号状态失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function pe(Be) {
        var pt, Et, gt;
        if (!(!g || E)) {
            R(!1), M(!0), S(null);
            try {
                const ne = await Q(`/admin/oauth-accounts/${g.account.id}/refresh`, {
                    method: "POST",
                    body: JSON.stringify({
                        force: Be
                    })
                });
                await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: g.account.oauth_credential_kind === "session_access" ? `${ne.validity_extended===!1?"SI 凭据已更新，有效期未延长":"SI 续期成功"}：${((pt=ne.access_token)==null?void 0:pt.masked)??"-"}${ne.expires_at?`，到期时间 ${new Date(ne.expires_at).toLocaleString()}`:""}` : `Token ${ne.force_refresh?"强制":"普通"}刷新成功${ne.reused_db_token?"（复用了数据库中的有效 token）":""}：access_token ${((Et=ne.access_token)==null?void 0:Et.masked)??"-"}（${hT(ne.access_token)}）；refresh_token ${((gt=ne.refresh_token)==null?void 0:gt.masked)??"-"}（${hT(ne.refresh_token)}）`
                })
            } catch (ne) {
                const je = ne instanceof Error ? ne.message : "Failed to refresh token";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `Token 重置失败：${je}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function ke(Be) {
        P(!1), M(!0), S(null);
        try {
            await mt(), a(), S({
                scope: "account-actions",
                tone: "ok",
                message: Be.oauth_flow === "si_token" ? `${Be.credential_changed?"SI 凭据已原位更新":"SI 验证通过，当前凭据未变化"}；账号配置、历史、启停及冷却状态均已保留${Be.usage_fetched?"，官方用量已更新":""}。` : `账号授权已原位更新${Be.account.status==="disabled"?"，账号仍保持停用":"并恢复启用"}（Token rev ${Be.account.token_revision}）；账号配置与 7d / 30d 历史均已保留。`
            })
        } finally {
            M(!1)
        }
    }
    async function wt() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                const Be = await Q(`/admin/oauth-accounts/${g.account.id}/pull-identity`, {
                    method: "POST"
                });
                await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: `识别结果：${hd(Be.subscription_info)}`
                })
            } catch (Be) {
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `套餐识别失败：${Be instanceof Error?Be.message:"请稍后重试"}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function kt() {
        if (!(!g || E)) {
            M(!0), O(null), S(null);
            try {
                const Be = await Q(`/admin/oauth-accounts/${g.account.id}/refresh-usage`, {
                    method: "POST"
                });
                await mt(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: `用量刷新成功：已使用 access_token ${Be.access_token_masked} 调用 usage 接口`
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to refresh usage";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `用量刷新失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function it() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}/clear-error`, {
                    method: "POST"
                }), await mt(), a(), S({
                    scope: "account-actions",
                    tone: "ok",
                    message: "账号错误状态已清除"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to clear error";
                S({
                    scope: "account-actions",
                    tone: "err",
                    message: `清除错误状态失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }

    function Cn() {
        if (!g || g.account.id !== e || E) return;
        const {
            id: Be,
            name: pt,
            status: Et
        } = g.account;
        z({
            id: Be,
            name: pt,
            status: Et
        })
    }
    async function xt(Be) {
        if (!(!A || A.id !== e || E)) {
            M(!0), S(null);
            try {
                await VF(Q, {
                    mode: "single",
                    ids: [A.id]
                }, Be), z(null), a(), i()
            } catch (pt) {
                const Et = pt instanceof Error ? pt.message : "Failed to archive account";
                throw new Error(`归档账号失败：${Et}`)
            } finally {
                M(!1)
            }
        }
    }
    async function purgeDisabledAccount() {
        if (!g || g.account.id !== e || E || !yl(d) || g.account.status !== "disabled") return;
        const name = g.account.name || g.account.email || g.account.id;
        if (!await At.confirm(`永久删除已停用账号「${name}」？删除后账号、凭据和池内记录都无法恢复。`, {
            title: "二次确认删除",
            okLabel: "确认永久删除",
            cancelLabel: "取消",
            danger: true
        })) return;
        M(true), S(null);
        try {
            await Q(`/admin/oauth-accounts/${g.account.id}/purge`, { method: "POST" });
            a(), i();
        } catch (pt) {
            const Et = pt instanceof Error ? pt.message : "Failed to delete account";
            S({ scope: "account-actions", tone: "err", message: `永久删除失败：${Et}` });
        } finally {
            M(false);
        }
    }

    function Hr(Be) {
        $(pt => pt.includes(Be) ? pt.filter(Et => Et !== Be) : [...pt, Be])
    }
    async function ht() {
        if (!(!g || E)) {
            if (u && I.length === 0) {
                S({
                    scope: "groups",
                    tone: "err",
                    message: "账号至少需要绑定一个分组"
                });
                return
            }
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        group_ids: I,
                        group_id: I[0] ?? null
                    })
                }), await mt(), a(), S({
                    scope: "groups",
                    tone: "ok",
                    message: "账号分组已保存"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to assign groups";
                S({
                    scope: "groups",
                    tone: "err",
                    message: `保存账号分组失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function zt() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                const Be = h ? bV({
                    policy: Y,
                    outboundProxyId: Re,
                    policyVisible: x
                }) : {
                    ...Y,
                    options: re,
                    outbound_proxy_id: Re || null
                };
                await Q(`/admin/oauth-accounts/${g.account.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(Be)
                }), await mt(), a(), S({
                    scope: "policy",
                    tone: "ok",
                    message: x ? "账号策略已保存" : "出口代理已保存"
                })
            } catch (Be) {
                UB(Be) && yd(), V9(Be) && f9();
                const pt = Be instanceof Error ? Be.message : "Failed to save policy";
                S({
                    scope: "policy",
                    tone: "err",
                    message: `保存${x?"账号策略":"出口代理"}失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function Wt() {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        docker_machine_auth_code: De.trim().toUpperCase() || null
                    })
                }), await mt(), a(), S({
                    scope: "machine-code",
                    tone: "ok",
                    message: "Docker 机器码已保存"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to save machine code";
                S({
                    scope: "machine-code",
                    tone: "err",
                    message: `保存 Docker 机器码失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function Ne(Be) {
        if (!g || E) return;
        const pt = Be === "docker" ? `切换到 Docker 内置运行时?

· 网关会为该账号启动 claude-inject 容器
· 当前出口代理将被清空,需重新选择 docker 代理
· max_sessions 将作为容器会话数上限` : `切回 Native 原生运行?

· 该账号的 claude-inject 容器将被移除
· 已绑定的机器码与 docker 出口代理将被清空`;
        if (await At.confirm(pt, {
                danger: Be === "native"
            })) {
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}/inference-backend`, {
                    method: "POST",
                    body: JSON.stringify({
                        inference_backend: Be
                    })
                }), await mt(), a(), S({
                    scope: "runtime-backend",
                    tone: "ok",
                    message: `已切换到 ${Cd(Be)}`
                })
            } catch (Et) {
                const gt = Et instanceof Error ? Et.message : "Failed to switch inference backend";
                S({
                    scope: "runtime-backend",
                    tone: "err",
                    message: `切换推理运行模式失败：${gt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function rt() {
        if (!(!g || E) && await At.confirm("解除模板绑定？下次请求会重新学习", {
                danger: !1
            })) {
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}/disguise-template`, {
                    method: "DELETE"
                }), dt(null), H("disguise"), S({
                    scope: "disguise",
                    tone: "ok",
                    message: "CC 伪装模板绑定已解除"
                })
            } catch (Be) {
                const pt = Be instanceof Error ? Be.message : "Failed to clear disguise";
                S({
                    scope: "disguise",
                    tone: "err",
                    message: `解除 CC 伪装模板失败：${pt}`
                })
            } finally {
                M(!1)
            }
        }
    }
    async function jt(Be) {
        if (!(!g || E)) {
            M(!0), S(null);
            try {
                await Q(`/admin/oauth-accounts/${g.account.id}/cc-template`, {
                    method: "PUT",
                    body: JSON.stringify({
                        template_id: Be
                    })
                }), dt(null), H("disguise"), a(), S({
                    scope: "disguise",
                    tone: "ok",
                    message: "CC 伪装模板绑定成功"
                })
            } catch (pt) {
                const Et = pt instanceof Error ? pt.message : "Failed to bind template";
                S({
                    scope: "disguise",
                    tone: "err",
                    message: `绑定 CC 伪装模板失败：${Et}`
                })
            } finally {
                M(!1)
            }
        }
    }
    const Yt = p.useMemo(() => g ? Array.isArray(g.account.group_ids) && g.account.group_ids.length > 0 ? g.account.group_ids : g.account.group_id ? [g.account.group_id] : [] : [], [g]),
        Bt = p.useMemo(() => {
            if (I.length !== Yt.length) return !0;
            const Be = [...I].sort(),
                pt = [...Yt].sort();
            return Be.some((Et, gt) => Et !== pt[gt])
        }, [I, Yt]),
        at = p.useMemo(() => !UZ(Y, W) || Re !== _e || !h && JSON.stringify(re) !== JSON.stringify(ye), [Y, W, Re, _e, re, ye, h]),
        Yr = De !== le,
        Tt = p.useMemo(() => {
            const Be = Gi(g == null ? void 0 : g.account.inference_backend);
            return zV(fj(Ze, Be), g ? UV(g.account, Be) : null)
        }, [Ze, g]),
        mr = p.useMemo(() => {
            var pt;
            if (!g) return null;
            const Be = g.account.canonical_identity;
            if (!Be) return null;
            if (typeof Be == "string") try {
                return ((pt = JSON.parse(Be)) == null ? void 0 : pt.email) ?? null
            } catch {
                return null
            }
            return (Be == null ? void 0 : Be.email) ?? null
        }, [g]),
        Nt = p.useMemo(() => Pk(g == null ? void 0 : g.stats.claude_utilization), [g == null ? void 0 : g.stats.claude_utilization]),
        Xn = H4(g == null ? void 0 : g.stats, g == null ? void 0 : g.account.subscription_info) ?? (Nt != null && Nt.is_active && Nt.resets_at ? fd(Nt.resets_at) : U4(Nt)),
        Fr = [{
            key: "when",
            header: "时间",
            render: Be => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: new Date(Be.created_at).toLocaleString()
            })
        }, {
            key: "model",
            header: "模型",
            render: Be => n.jsx("span", {
                className: "font-mono text-[11px]",
                children: Be.request_model ?? "-"
            })
        }, {
            key: "status",
            header: "状态",
            render: Be => {
                const pt = Be.response_status ?? 0,
                    Et = pt >= 500 ? "err" : pt >= 400 ? "warn" : "mute";
                return n.jsx(he, {
                    tone: Et,
                    children: pt || "-"
                })
            }
        }, {
            key: "reason",
            header: "原因",
            render: Be => n.jsxs("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: [Be.block_reason ?? "-", Be.block_source ? ` (${Be.block_source})` : ""]
            })
        }],
        on = g ? g.account.name : "账号详情",
        br = (g == null ? void 0 : g.account.provider) === "openai",
        cr = Gi(g == null ? void 0 : g.account.inference_backend),
        gr = cr === "docker",
        Zt = br && (g == null ? void 0 : g.account.auth_kind) === "api_key",
        En = br && (g == null ? void 0 : g.account.auth_kind) === "oauth",
        Ar = (g == null ? void 0 : g.account.auth_kind) === "oauth",
        vr = (g == null ? void 0 : g.account.oauth_credential_kind) === "long_lived_access",
        kr = (g == null ? void 0 : g.account.oauth_credential_kind) === "session_access",
        mn = g != null && g.stats.openai_codex_usage ? "暂未提供" : "暂无用量数据";
    return t ? n.jsxs(bd, {
        open: s,
        title: on,
        onClose: i,
        width: 680,
        children: [n.jsx("p", {
            className: "mb-4 text-[12px] text-[var(--ink-3)]",
            children: "直属子账号上的号 · 仅查看；修改由该供应商操作。"
        }), j && !g && n.jsx("p", {
            children: "加载中…"
        }), D && n.jsx("p", {
            role: "alert",
            children: D
        }), g && n.jsxs("div", {
            className: "space-y-5",
            children: [n.jsxs("section", {
                className: "grid grid-cols-3 gap-4",
                children: [n.jsx(Oh, {
                    label: "状态",
                    value: uT(g.account.status)
                }), n.jsx(Oh, {
                    label: "今日请求",
                    value: g.stats.daily_req.toLocaleString()
                }), n.jsx(Oh, {
                    label: "今日费用",
                    value: `$${g.stats.daily_cost.toFixed(2)}`
                })]
            }), g.cost_windows && n.jsx(fT, {
                cw: g.cost_windows
            }), n.jsxs("section", {
                "aria-label": "该账号已消耗金额",
                children: [n.jsx("h3", {
                    className: "mb-2 text-[12px]",
                    children: "该账号已消耗金额"
                }), n.jsx(dx, {
                    usage: y == null ? void 0 : y.accounts[e],
                    generatedAt: y == null ? void 0 : y.generated_at,
                    loading: y.loading,
                    error: y.error,
                    message: y.message,
                    scopeLabel: "当前账号",
                    onRefresh: () => b(Be => Be + 1)
                })]
            })]
        })]
    }) : n.jsxs(bd, {
        open: s,
        title: on,
        onClose: i,
        width: 680,
        children: [j && !g && n.jsx("div", {
            className: "text-[12px] text-[var(--ink-3)]",
            children: "加载中…"
        }), !j && !g && D && n.jsxs("div", {
            className: "border border-[var(--err)] text-[var(--err)] p-3 text-[12px] rounded",
            children: ["账号详情加载失败：", D]
        }), g && n.jsxs("div", {
            className: "space-y-5",
            children: [n.jsxs("section", {
                className: "flex items-start gap-3",
                children: [n.jsx(XB, {
                    name: g.account.name,
                    type: g.account.account_type,
                    size: 44
                }), n.jsxs("div", {
                    className: "flex-1 min-w-0",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2 flex-wrap",
                        children: [n.jsx("span", {
                            className: "text-[17px] font-semibold text-[var(--ink)] truncate",
                            children: g.account.name
                        }), n.jsx(he, {
                            tone: IZ(g.account.status),
                            children: uT(g.account.status)
                        }), (g.account.provider !== "openai" && g.account.auth_kind !== "api_key" ? hd(g.account.subscription_info) : ux(g.account.account_type)) && n.jsx(he, {
                            tone: "mute",
                            children: g.account.provider !== "openai" && g.account.auth_kind !== "api_key" ? hd(g.account.subscription_info) : ux(g.account.account_type)
                        }), n.jsx(he, {
                            tone: $Z(g.account.health_status),
                            children: FZ(g.account.health_status)
                        }), n.jsx(he, {
                            tone: gr ? "info" : "mute",
                            children: Cd(cr)
                        }), vr && n.jsx(he, {
                            tone: "accent",
                            children: "OAT"
                        }), kr && n.jsx(he, {
                            tone: "accent",
                            children: "SI 会话 Token"
                        }), g.account.status === "active" && g.stats.cooldown && n.jsx(he, {
                            tone: "warn",
                            children: "冷却中"
                        })]
                    }), n.jsxs("div", {
                        className: "text-[11px] text-[var(--ink-3)] mt-1 font-mono",
                        children: [g.account.subscription_info ? hd(g.account.subscription_info) : g.account.account_type ?? "-", " · 最后使用 ", fo(g.account.last_used_at), mr && n.jsxs(n.Fragment, {
                            children: [" · ", mr]
                        }), !br && g.stats.claude_utilization_updated_at && n.jsxs(n.Fragment, {
                            children: [" · 用量 ", fo(g.stats.claude_utilization_updated_at), "更新"]
                        }), En && g.stats.openai_codex_usage_updated_at && n.jsxs(n.Fragment, {
                            children: [" · 用量 ", fo(g.stats.openai_codex_usage_updated_at), "更新"]
                        }), gr && n.jsxs(n.Fragment, {
                            children: [" · Proxy gen ", g.account.proxy_generation ?? "-", " · Token rev ", g.account.token_revision ?? "-"]
                        })]
                    }), g.account.health_status === "token_error" && n.jsx("div", {
                        className: "text-[11px] text-[var(--err)]",
                        children: "Token 无效、过期或刷新结果不明，请重新授权或替换 Token。"
                    }), g.account.status === "disabled" && g.account.disabled_at && n.jsxs("div", {
                        className: "text-[11px] text-[var(--ink-3)] mt-1 font-mono",
                        children: ["停用于 ", Zp(g.account.disabled_at)]
                    })]
                })]
            }), kr && g.account.si_token_info && n.jsxs("section", {
                className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-3 text-[11px]",
                children: [n.jsx("p", {
                    className: "mb-2 text-[var(--ink-3)]",
                    children: "SI Token 声明信息（未作为已核验的账号资料）"
                }), n.jsx("dl", {
                    className: "grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2",
                    children: Object.entries({
                        "账号 UUID": g.account.si_token_info.account_uuid,
                        "组织 UUID": g.account.si_token_info.organization_uuid,
                        "工作区 UUID": g.account.si_token_info.workspace_uuid,
                        "会话 ID": g.account.si_token_info.session_id,
                        环境类型: g.account.si_token_info.environment_kind,
                        凭据角色: g.account.si_token_info.role,
                        签发时间: g.account.si_token_info.issued_at ? new Date(g.account.si_token_info.issued_at).toLocaleString() : null,
                        到期时间: new Date(g.account.si_token_info.expires_at).toLocaleString()
                    }).map(([Be, pt]) => n.jsxs("div", {
                        children: [n.jsx("dt", {
                            className: "text-[var(--ink-3)]",
                            children: Be
                        }), n.jsx("dd", {
                            className: "font-mono break-all text-[var(--ink)]",
                            children: pt || "-"
                        })]
                    }, Be))
                }), n.jsx("p", {
                    className: "mt-2 text-[var(--ink-3)]",
                    children: "邮箱和套餐以账号资料接口为准；SI 不包含这些资料时需要另行提供。官方用量可通过“刷新用量”获取。"
                })]
            }), n.jsxs("section", {
                className: Zt ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 lg:grid-cols-3 gap-3",
                children: [!br && n.jsxs("div", {
                    className: "lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3",
                    children: [n.jsx(Dh, {
                        label: "5 小时",
                        percentage: vu((Xt = g.stats.claude_utilization) == null ? void 0 : Xt.five_hour),
                        color: ml.five_hour,
                        resetIn: fd((Qt = (Cr = g.stats.claude_utilization) == null ? void 0 : Cr.five_hour) == null ? void 0 : Qt.resets_at)
                    }), n.jsx(Dh, {
                        label: "7 天",
                        percentage: vu((se = g.stats.claude_utilization) == null ? void 0 : se.seven_day),
                        color: ml.seven_day,
                        resetIn: fd((yt = (st = g.stats.claude_utilization) == null ? void 0 : st.seven_day) == null ? void 0 : yt.resets_at)
                    }), n.jsx(Dh, {
                        label: "Fable 5",
                        percentage: vu(Nt),
                        color: ml.fable,
                        resetIn: Xn
                    }), n.jsx(Dh, {
                        label: "Sonnet",
                        percentage: vu((pr = g.stats.claude_utilization) == null ? void 0 : pr.seven_day_sonnet),
                        color: ml.sonnet,
                        resetIn: fd((Tr = (os = g.stats.claude_utilization) == null ? void 0 : os.seven_day_sonnet) == null ? void 0 : Tr.resets_at)
                    })]
                }), En && n.jsxs("div", {
                    className: "lg:col-span-2 grid grid-cols-2 gap-3",
                    children: [n.jsx(Dh, {
                        label: "5 小时",
                        percentage: ((Ur = (Qn = g.stats.openai_codex_usage) == null ? void 0 : Qn.five_hour) == null ? void 0 : Ur.used_percent) ?? null,
                        color: ml.five_hour,
                        resetIn: dT((zr = g.stats.openai_codex_usage) == null ? void 0 : zr.five_hour),
                        emptyLabel: mn
                    }), n.jsx(Dh, {
                        label: "7 天",
                        percentage: ((er = (Jt = g.stats.openai_codex_usage) == null ? void 0 : Jt.seven_day) == null ? void 0 : er.used_percent) ?? null,
                        color: ml.seven_day,
                        resetIn: dT((Rt = g.stats.openai_codex_usage) == null ? void 0 : Rt.seven_day),
                        emptyLabel: mn
                    })]
                }), n.jsxs("div", {
                    className: "bg-[var(--mute-bg)] rounded-lg p-3 space-y-2",
                    children: [n.jsx("div", {
                        className: "text-[10px] font-semibold text-[var(--ink-3)] uppercase tracking-wider mb-1",
                        children: "实时状态"
                    }), n.jsx(qm, {
                        label: "并发",
                        value: `${g.stats.concurrent}${g.account.max_concurrent>0?` / ${g.account.max_concurrent}`:""}`
                    }), n.jsx(qm, {
                        label: "RPM",
                        value: `${g.stats.rpm}${g.account.max_rpm>0?` / ${g.account.max_rpm}`:""}`
                    }), n.jsx(qm, {
                        label: "TPM",
                        value: `${g.stats.tpm.toLocaleString()}${g.account.max_tpm>0?` / ${g.account.max_tpm.toLocaleString()}`:""}`
                    }), !br && n.jsx(qm, {
                        label: "会话",
                        value: `${g.stats.active_sessions}${g.account.max_sessions>0?` / ${g.account.max_sessions}`:""}`
                    }), g.account.status === "active" && g.stats.cooldown && n.jsx(qm, {
                        label: "冷却剩余",
                        value: Lk(g.stats.cooldown_remaining_seconds)
                    }), g.account.status === "active" && g.stats.cooldown && g.stats.cooldown_reason && n.jsxs("div", {
                        className: "rounded bg-[var(--warn)]/10 text-[var(--warn)] px-2 py-1.5 text-[11px] leading-5",
                        children: [n.jsx("div", {
                            className: "font-medium",
                            children: "冷却原因"
                        }), n.jsx("div", {
                            className: "mt-0.5 break-words",
                            children: g.stats.cooldown_reason
                        })]
                    }), g.account.proxy_block_reason && n.jsxs("div", {
                        className: "rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[11px] leading-5",
                        children: [n.jsx("div", {
                            className: "font-medium",
                            children: "绑定代理不可用"
                        }), n.jsx("div", {
                            className: "mt-0.5 break-words",
                            children: g.account.proxy_block_reason
                        })]
                    }), !g.stats.cooldown && !g.account.proxy_block_reason && g.account.last_error && !(g.account.outbound_proxy_id && g.account.last_error.startsWith("Bound outbound proxy")) && n.jsxs("div", {
                        className: "rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[11px] leading-5",
                        children: [n.jsx("div", {
                            className: "font-medium",
                            children: "最近错误"
                        }), n.jsx("div", {
                            className: "mt-0.5 break-words",
                            children: g.account.last_error
                        })]
                    })]
                })]
            }), n.jsxs("section", {
                children: [n.jsxs("div", {
                    className: "flex border-b border-[var(--rule)] flex-wrap",
                    children: [!br && n.jsxs(Ph, {
                        active: L === "slots",
                        onClick: () => H("slots"),
                        children: ["Session Slots", n.jsxs("span", {
                            className: `ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded ${L==="slots"?"bg-[var(--ink)] text-[var(--bg)]":"bg-[var(--mute-bg)] text-[var(--ink-3)]"}`,
                            children: [(Qe == null ? void 0 : Qe.slots.length) ?? 0, m && `/${(Qe==null?void 0:Qe.max_sessions)??g.account.max_sessions??0}`]
                        })]
                    }), !br && n.jsx(Ph, {
                        active: L === "disguise",
                        onClick: () => H("disguise"),
                        children: "CC 伪装"
                    }), n.jsxs(Ph, {
                        active: L === "policy",
                        onClick: () => H("policy"),
                        children: [m ? "策略" : "出口代理", at && n.jsx("span", {
                            className: "ml-1 text-[var(--warn)]",
                            children: "•"
                        })]
                    }), n.jsxs(Ph, {
                        active: L === "groups",
                        onClick: () => H("groups"),
                        children: ["分组", Bt && n.jsx("span", {
                            className: "ml-1 text-[var(--warn)]",
                            children: "•"
                        })]
                    }), n.jsx(Ph, {
                        active: L === "errors",
                        onClick: () => H("errors"),
                        children: "错误"
                    }), !br && o && n.jsxs(Ph, {
                        active: L === "runtime",
                        onClick: () => H("runtime"),
                        children: ["运行模式", Yr && n.jsx("span", {
                            className: "ml-1 text-[var(--warn)]",
                            children: "•"
                        })]
                    })]
                }), n.jsxs("div", {
                    className: "pt-4",
                    children: [!br && L === "slots" && n.jsx(qZ, {
                        slots: (Qe == null ? void 0 : Qe.slots) ?? [],
                        max: (Qe == null ? void 0 : Qe.max_sessions) ?? g.account.max_sessions ?? 0,
                        history: (Qe == null ? void 0 : Qe.history) ?? [],
                        policyVisible: m
                    }), !br && L === "disguise" && n.jsx(KZ, {
                        data: ve,
                        templates: Ut,
                        onClear: () => void rt(),
                        onBind: Be => void jt(Be),
                        busy: E,
                        notice: (N == null ? void 0 : N.scope) === "disguise" ? N : null,
                        onNoticeClose: () => S(null)
                    }), L === "policy" && n.jsxs("div", {
                        className: "flex flex-col gap-6",
                        children: [m && n.jsxs("fieldset", {
                            disabled: !x,
                            className: "contents",
                            children: [!x && n.jsx("p", {
                                className: "text-[12px] text-[var(--ink-3)]",
                                children: "当前权限只能查看账号策略，不能修改；出口代理仍可调整。"
                            }), n.jsx(hx, {
                                value: Y,
                                onChange: V,
                                provider: g.account.provider ?? "anthropic",
                                backend: cr,
                                vendorLimited: h
                            })]
                        }), n.jsxs("div", {
                            className: "border-t border-[var(--rule)] pt-4",
                            children: [n.jsx("div", {
                                className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)] pb-3",
                                children: "出口代理"
                            }), n.jsx(te, {
                                label: "绑定出口代理(可选)",
                                hint: Tt.length === 0 ? "暂无可用代理 - 先去 系统 → 代理 添加" : void 0,
                                children: n.jsxs(nt, {
                                    value: Re,
                                    onChange: Be => We(Be.target.value),
                                    disabled: Tt.length === 0,
                                    children: [n.jsx("option", {
                                        value: "",
                                        children: "不走代理"
                                    }), Tt.map(Be => n.jsxs("option", {
                                        value: Be.id,
                                        children: [Be.name, Be.bound_account_limit && Be.bound_account_limit > 0 ? ` · ${Be.bound_account_count??0}/${Be.bound_account_limit}` : ""]
                                    }, Be.id))]
                                })
                            }), g.account.outbound_proxy_name && n.jsxs("div", {
                                className: "text-[11px] text-[var(--ink-3)] pt-1",
                                children: ["当前生效:", n.jsx("span", {
                                    className: "font-mono",
                                    children: g.account.outbound_proxy_name
                                })]
                            }), g.account.proxy_block_reason && n.jsxs("div", {
                                className: "rounded bg-[var(--err)]/10 text-[var(--err)] px-2 py-1.5 text-[11px] leading-5 mt-2",
                                children: ["当前绑定代理阻止账号入池：", g.account.proxy_block_reason]
                            })]
                        }), !h && n.jsxs("div", {
                            className: "border-t border-[var(--rule)] pt-4",
                            children: [n.jsx("div", {
                                className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)] pb-3",
                                children: br ? "账号选项 (模型 / 覆盖 / 故障处理)" : "账号选项 (校验 / 清洗 / 覆盖 / 事件)"
                            }), n.jsx(Pf, {
                                authKind: g.account.auth_kind ?? "oauth",
                                provider: g.account.provider ?? "anthropic",
                                value: re,
                                onChange: ue
                            })]
                        }), n.jsx(id, {
                            notice: (N == null ? void 0 : N.scope) === "policy" ? N : null,
                            onClose: () => S(null)
                        }), n.jsxs("div", {
                            className: "flex items-center gap-2",
                            children: [n.jsx(F, {
                                variant: "primary",
                                size: "sm",
                                onClick: () => void zt(),
                                disabled: !at || E || !h && !!Ed(re.clean.systemRewriteRules),
                                children: E ? "保存中…" : "保存"
                            }), at && n.jsx(F, {
                                variant: "ghost",
                                size: "sm",
                                onClick: () => {
                                    V(W), ue(ye), We(_e)
                                },
                                disabled: E,
                                children: "撤销更改"
                            })]
                        })]
                    }), L === "groups" && n.jsxs("div", {
                        children: [n.jsx(te, {
                            label: "所属分组",
                            hint: "不勾选即共享池；可勾选多个以同时归入多组",
                            children: n.jsx("div", {
                                className: "border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]",
                                children: r.length === 0 ? n.jsx("div", {
                                    className: "text-[11px] text-[var(--ink-3)] px-1 py-1",
                                    children: "暂无可选分组。"
                                }) : r.map(Be => n.jsxs("label", {
                                    className: "flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded",
                                    children: [n.jsx(bt, {
                                        checked: I.includes(Be.id),
                                        onChange: () => Hr(Be.id),
                                        disabled: E
                                    }), n.jsx("span", {
                                        className: "text-[12px] text-[var(--ink)]",
                                        children: Be.name
                                    })]
                                }, Be.id))
                            })
                        }), n.jsx(id, {
                            notice: (N == null ? void 0 : N.scope) === "groups" ? N : null,
                            onClose: () => S(null)
                        }), n.jsxs("div", {
                            className: "mt-2 flex items-center gap-2",
                            children: [n.jsx(F, {
                                variant: "primary",
                                size: "sm",
                                disabled: E || !Bt,
                                onClick: () => void ht(),
                                children: E ? "保存中…" : "保存分组"
                            }), Bt && n.jsx(F, {
                                variant: "ghost",
                                size: "sm",
                                disabled: E,
                                onClick: () => $(Yt),
                                children: "撤销更改"
                            })]
                        })]
                    }), L === "errors" && n.jsxs("div", {
                        className: "space-y-5",
                        children: [n.jsxs("div", {
                            children: [n.jsx("div", {
                                className: "text-[11px] font-medium text-[var(--ink-2)] mb-1.5",
                                children: "池选择跳过（实时）"
                            }), n.jsxs("p", {
                                className: "text-[10px] text-[var(--ink-3)] mb-2 leading-relaxed",
                                children: ["选账号时被此账号跳过的原因（concurrent/RPM/TPM/每日限额已达上限）。这些是 ", n.jsx("b", {
                                    children: "池层面的软跳过"
                                }), "，请求本身没有失败 —— 池会继续选下一个账号。连续相同原因会合并计数。"]
                            }), (((pn = g.skip_log) == null ? void 0 : pn.length) ?? 0) === 0 ? n.jsx("div", {
                                className: "text-[11px] text-[var(--ink-3)] border border-[var(--rule)] rounded px-3 py-2",
                                children: "暂无跳过记录。"
                            }) : n.jsx("div", {
                                className: "border border-[var(--rule)] rounded divide-y divide-[var(--rule)]",
                                children: g.skip_log.map((Be, pt) => n.jsxs("div", {
                                    className: "px-3 py-1.5 flex items-center justify-between gap-3 text-[11px]",
                                    children: [n.jsx("span", {
                                        className: "font-mono text-[var(--ink-3)] shrink-0 tabular-nums",
                                        children: new Date(Be.at).toLocaleString("zh-CN", {
                                            hour12: !1
                                        })
                                    }), n.jsx("span", {
                                        className: "flex-1 truncate text-[var(--ink-2)]",
                                        title: Be.reason,
                                        children: Be.reason
                                    }), Be.count > 1 && n.jsxs("span", {
                                        className: "shrink-0 font-mono text-[10px] px-1.5 py-[1px] rounded bg-[var(--mute-bg)] text-[var(--ink-2)]",
                                        children: ["×", Be.count]
                                    })]
                                }, pt))
                            })]
                        }), n.jsxs("div", {
                            children: [n.jsx("div", {
                                className: "text-[11px] font-medium text-[var(--ink-2)] mb-1.5",
                                children: "请求失败（历史）"
                            }), n.jsxs("p", {
                                className: "text-[10px] text-[var(--ink-3)] mb-2 leading-relaxed",
                                children: ["实际绑定到此账号并失败的请求（HTTP ≥ 400 或被网关拦截）。来源：", n.jsx("code", {
                                    className: "font-mono",
                                    children: "request_logs"
                                }), "。"]
                            }), n.jsx(Sr, {
                                rows: g.recent_errors,
                                columns: Fr,
                                emptyLabel: "暂无失败请求。"
                            })]
                        })]
                    }), !br && o && L === "runtime" && n.jsxs("div", {
                        className: "flex flex-col gap-6",
                        children: [n.jsxs("div", {
                            children: [n.jsx("div", {
                                className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)] pb-3",
                                children: "推理运行模式"
                            }), n.jsxs("div", {
                                className: "flex items-center gap-2 mb-3",
                                children: [n.jsx("span", {
                                    className: "text-[12px] text-[var(--ink-3)]",
                                    children: "当前:"
                                }), n.jsx(he, {
                                    tone: gr ? "info" : "mute",
                                    children: Cd(cr)
                                })]
                            }), gr ? n.jsxs(n.Fragment, {
                                children: [n.jsx("p", {
                                    className: "text-[11px] text-[var(--ink-3)] leading-relaxed mb-3",
                                    children: "该账号运行在 Docker 内置运行时,由 claude-inject 容器承载。切回 Native 会移除容器,并清空机器码与 docker 出口代理。"
                                }), (N == null ? void 0 : N.scope) === "runtime-backend" && n.jsx("div", {
                                    className: "mb-3",
                                    children: n.jsx(id, {
                                        notice: N,
                                        onClose: () => S(null)
                                    })
                                }), n.jsx(F, {
                                    variant: "default",
                                    size: "sm",
                                    onClick: () => void Ne("native"),
                                    disabled: E,
                                    children: E ? "处理中…" : "切回 Native 原生"
                                })]
                            }) : n.jsxs(n.Fragment, {
                                children: [n.jsx("p", {
                                    className: "text-[11px] text-[var(--ink-3)] leading-relaxed mb-3",
                                    children: "切换到 Docker 内置运行时后,网关会为该账号启动 claude-inject 容器。切换会清空当前出口代理(需重新选择 docker 代理),max_sessions 将作为容器会话数上限。仅 Anthropic OAuth 账号支持。"
                                }), (N == null ? void 0 : N.scope) === "runtime-backend" && n.jsx("div", {
                                    className: "mb-3",
                                    children: n.jsx(id, {
                                        notice: N,
                                        onClose: () => S(null)
                                    })
                                }), n.jsx(F, {
                                    variant: "primary",
                                    size: "sm",
                                    onClick: () => void Ne("docker"),
                                    disabled: E,
                                    children: E ? "处理中…" : "切换到 Docker 内置运行时"
                                })]
                            })]
                        }), gr && n.jsxs("div", {
                            className: "border-t border-[var(--rule)] pt-4",
                            children: [n.jsx("div", {
                                className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)] pb-3",
                                children: "Docker 机器码"
                            }), n.jsx(te, {
                                label: "绑定机器码(可选)",
                                hint: "6 位 0-9/A-Z。留空则用系统设置里的全局机器码;此处填写则覆盖全局。",
                                children: n.jsx(ge, {
                                    value: De,
                                    maxLength: 6,
                                    placeholder: "例如 A3K9QZ",
                                    onChange: Be => Z(Be.target.value.trim().toUpperCase())
                                })
                            }), n.jsx(id, {
                                notice: (N == null ? void 0 : N.scope) === "machine-code" ? N : null,
                                onClose: () => S(null)
                            }), n.jsxs("div", {
                                className: "mt-3 flex items-center gap-2",
                                children: [n.jsx(F, {
                                    variant: "primary",
                                    size: "sm",
                                    onClick: () => void Wt(),
                                    disabled: !Yr || E,
                                    children: E ? "保存中…" : "保存机器码"
                                }), Yr && n.jsx(F, {
                                    variant: "ghost",
                                    size: "sm",
                                    onClick: () => Z(le),
                                    disabled: E,
                                    children: "撤销更改"
                                })]
                            })]
                        }), gr && n.jsx(EZ, {
                            accountId: g.account.id
                        })]
                    })]
                })]
            }), n.jsxs("section", {
                className: "pt-4 border-t border-[var(--rule)] grid grid-cols-3 gap-4",
                children: [n.jsx(Oh, {
                    label: "今日请求",
                    value: g.stats.daily_req.toLocaleString()
                }), n.jsx(Oh, {
                    label: "今日 Token",
                    value: g.stats.daily_tok.toLocaleString()
                }), n.jsx(Oh, {
                    label: "今日费用",
                    value: `$${g.stats.daily_cost.toFixed(2)}`
                })]
            }), g.cost_windows && n.jsx(fT, {
                cw: g.cost_windows
            }), n.jsxs("section", {
                "aria-label": "该账号已消耗金额",
                children: [n.jsx("h3", {
                    className: "mb-2 text-[12px] text-[var(--ink-2)]",
                    children: "该账号已消耗金额"
                }), n.jsx(dx, {
                    usage: y == null ? void 0 : y.accounts[e],
                    generatedAt: y == null ? void 0 : y.generated_at,
                    loading: y.loading,
                    error: y.error,
                    message: y.message,
                    scopeLabel: "当前账号",
                    onRefresh: () => b(Be => Be + 1)
                })]
            }), n.jsx(id, {
                notice: (N == null ? void 0 : N.scope) === "account-actions" ? N : null,
                onClose: () => S(null)
            }), n.jsxs("section", {
                className: "flex flex-wrap gap-2 pt-4 border-t border-[var(--rule)]",
                children: [n.jsx(F, {
                    variant: "default",
                    onClick: () => void q(),
                    disabled: E,
                    children: g.account.status === "active" ? "停用" : "启用"
                }), !Zt && !vr && !kr && n.jsx(F, {
                    variant: "default",
                    onClick: () => R(!0),
                    disabled: E,
                    children: "刷新 Token"
                }), kr && n.jsx(F, {
                    variant: "default",
                    onClick: () => void pe(!0),
                    disabled: E,
                    title: "尝试向上游续期；失败时保留原凭据和账号状态",
                    children: E ? "续期中…" : "尝试续期 SI"
                }), vr && n.jsx(F, {
                    variant: "default",
                    disabled: !0,
                    title: "OAT 没有 Refresh Token；请重新授权或导入新的凭据",
                    children: "不可刷新"
                }), Ar && n.jsx(F, {
                    variant: "default",
                    onClick: () => P(!0),
                    disabled: E,
                    children: "重新授权"
                }), Ar && !br && n.jsx(F, {
                    variant: "default",
                    onClick: () => void wt(),
                    disabled: E,
                    children: "识别套餐"
                }), !br && n.jsx(F, {
                    variant: "default",
                    onClick: () => void kt(),
                    disabled: E,
                    children: "刷新用量"
                }), En && n.jsx(F, {
                    variant: "default",
                    onClick: () => void kt(),
                    disabled: E,
                    children: "刷新用量"
                }), n.jsx(F, {
                    variant: "ghost",
                    onClick: () => void it(),
                    disabled: E,
                    children: "清除错误"
                }), n.jsx("div", {
                    className: "ml-auto"
                }), n.jsx(F, {
                    variant: "ghost",
                    onClick: Cn,
                    disabled: E,
                    children: "归档"
                }), yl(d) && g.account.status === "disabled" && n.jsx(F, {
                    variant: "ghost",
                    onClick: () => void purgeDisabledAccount(),
                    disabled: E,
                    children: "删除"
                })]
            }), kr && n.jsx("p", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: g.account.si_auto_refresh_available ? "已保存 SK 转 SI 的续期授权；启用的账号会在到期前自动换取新 SI，订阅额度不会重置。" : "当前仅导入 SI，没有配套的 OAuth 续期授权。上游不支持直接续期时，需要导入新 SI 或使用 SK → SI 重新授权。"
            }), kr && g.account.si_auto_refresh_error && n.jsxs("p", {
                className: "text-[11px] text-[var(--err)]",
                children: ["自动续期：", g.account.si_auto_refresh_error]
            })]
        }), s && A && A.id === e && n.jsx(JF, {
            accounts: [A],
            mode: "single",
            busy: E,
            onClose: () => z(null),
            onConfirm: xt
        }), n.jsx(WF, {
            open: G && g !== null,
            mode: "single",
            accountName: g == null ? void 0 : g.account.name,
            busy: E,
            onClose: () => R(!1),
            onConfirm: ({
                force: Be
            }) => void pe(Be)
        }), g && n.jsx(r6, {
            open: K,
            accountId: g.account.id,
            accountName: g.account.name,
            provider: g.account.provider === "openai" ? "openai" : "anthropic",
            credentialKind: g.account.oauth_credential_kind ?? null,
            inferenceBackend: g.account.inference_backend === "docker" ? "docker" : "native",
            onClose: () => P(!1),
            onSuccess: Be => void ke(Be)
        })]
    })
}

function Ph({
    active: e,
    onClick: t,
    children: r
}) {
    return n.jsx("button", {
        onClick: t,
        className: `px-3 py-2 text-[12px] font-medium border-b-2 transition-colors ${e?"border-[var(--ink)] text-[var(--ink)]":"border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]"}`,
        children: r
    })
}

