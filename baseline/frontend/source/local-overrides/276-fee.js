function fee({
    open: e,
    onClose: t,
    onSuccess: r,
    groups: s,
    canSwitchBackend: i,
    groupSelectionRequired: a,
    vendorLimitedPolicy: o,
    accountPolicyVisible: u,
    accountPolicyEditable: d = u
}) {
    const [h, m] = p.useState(1), [x, g] = p.useState("oauth_native"), [B, _] = p.useState("anthropic"), [b, y] = p.useState("direct"), [j, k] = p.useState(""), [D, O] = p.useState([]), [N, S] = p.useState(""), [E, M] = p.useState(!1), [A, z] = p.useState(() => new Set), [G, R] = p.useState(null), [K, P] = p.useState([]), [I, $] = p.useState(!1), [Y, V] = p.useState(""), [W, X] = p.useState(""), L = Vk({
        resumeLatest: !1,
        onFinished: ee => {
            jl(), X(Jk(ee))
        }
    }), H = L.active || L.starting, [re, ue] = p.useState("new"), [ye, Me] = p.useState(""), [Re, We] = p.useState(""), [_e, Te] = p.useState(""), [De, Z] = p.useState(!1), [le, Ue] = p.useState(""), [Ze, $e] = p.useState(""), [Qe, Ct] = p.useState(""), [ve, dt] = p.useState(""), [Ut, ct] = p.useState(""), [mt, q] = p.useState(() => s_()), [pe, ke] = p.useState(""), [wt, kt] = p.useState(""), [it, Cn] = p.useState(""), [xt, Hr] = p.useState(""), [ht, zt] = p.useState(!1), [Wt, Ne] = p.useState(!1), [rt, jt] = p.useState(!1), [Yt, Bt] = p.useState(La), [at, Yr] = p.useState(Qr), [Tt, mr] = p.useState([]), [Nt, Xn] = p.useState(""), Fr = p.useRef(!1), [on, br] = p.useState([]), [cr, gr] = p.useState(""), [Zt, En] = p.useState([]), [Ar, vr] = p.useState(!1), [kr, mn] = p.useState(null), [Xt, Cr] = p.useState(null), [Qt, se] = p.useState(null), [st, yt] = p.useState(!1), [pr, os] = p.useState([]), [Tr, Qn] = p.useState("all"), [Ur, zr] = p.useState(new Set), [Jt, er] = p.useState(null), [Rt, pn] = p.useState(!1), [Be, pt] = p.useState(!1), [Et, gt] = p.useState(""), {
        authKind: ne,
        inferenceBackend: je
    } = wV(x), Je = je === "docker", tr = Bk(), sr = re === "si_token", xr = re === "access_token" || sr, lr = sr ? "SI" : "OAT", Zn = ne === "oauth" && (re === "new" || re === "setup_token"), Ps = H0({
        authKind: ne,
        provider: B,
        oauthMode: re
    });
    p.useEffect(() => {
        !i && x === "oauth_docker" && (xs(), g("oauth_native"), k(""))
    }, [x, i]);
    const di = b === "manual" ? N : "";
    p.useEffect(() => {
        if (!e) return;
        let ee = !1;
        return Q("/admin/cc-disguise-templates").then(Ae => {
            if (ee) return;
            const Xe = Ae.items ?? [];
            br(Xe)
        }).catch(() => {
            ee || br([])
        }), () => {
            ee = !0
        }
    }, [e]), p.useEffect(() => {
        if (!e) {
            Fr.current = !1;
            return
        }
        let ee = !1;
        return Q("/admin/account-policy-templates").then(Ae => {
            if (ee) return;
            jk(Ae) && yd();
            const Xe = Ae.items ?? [];
            mr(Xe);
            const Ve = tee(Xe);
            Ve && !Fr.current && (Fr.current = !0, Dn(Ve))
        }).catch(() => {
            ee || mr([])
        }), () => {
            ee = !0
        }
    }, [e]), p.useEffect(() => {
        if (!e) return;
        let ee = !1;
        const Ae = window.setTimeout(() => {
            const Xe = di.trim(),
                Ve = new URLSearchParams({
                    limit: "1000",
                    available_for_binding: "1",
                    inference_backend: je
                });
            Xe && Ve.set("q", Xe);
            const nn = `/admin/outbound-proxies?${Ve.toString()}`;
            M(!0), Q(nn).then(en => {
                ee || O(fj(en.proxies ?? [], je))
            }).catch(() => {
                ee || O([])
            }).finally(() => {
                ee || M(!1)
            })
        }, di.trim() ? 250 : 0);
        return () => {
            ee = !0, window.clearTimeout(Ae)
        }
    }, [e, di, je]), p.useEffect(() => {
        !tr && B === "openai" && _("anthropic"), ne === "oauth" && B === "openai" && re !== "new" && ue("new")
    }, [ne, tr, B, re]), p.useEffect(() => {
        (re === "setup_token" || re === "access_token" || re === "si_token" || re === "session_key_si") && (B !== "anthropic" || Je) && (xs(), ue("new"))
    }, [Je, re, B]), p.useEffect(() => {
        Bt(ne === "api_key" ? VB : La)
    }, [x, ne]), p.useEffect(() => {
        Je && (_("anthropic"), Yr(ee => ({
            ...ee,
            max_sessions: Qp(ee.max_sessions)
        })))
    }, [Je]);
    const wn = p.useMemo(() => !!(b !== "direct" || j || le || Ze || Qe || ve || pe || wt || _e || ye || it || xt || Wt || rt), [b, j, le, Ze, Qe, ve, pe, wt, _e, ye, it, xt, Wt, rt]),
        Zr = p.useMemo(() => e6(it), [it]),
        Pr = p.useMemo(() => sr ? QF(Ut) : ZF(ve), [sr, Ut, ve]),
        Nr = p.useMemo(() => Xt ? L0(Xt) : null, [Xt]),
        xn = p.useMemo(() => ((Xt == null ? void 0 : Xt.results) ?? []).map(ee => ({
            ...ee,
            status: LZ(ee)
        })), [Xt]),
        Ms = p.useMemo(() => Tr === "all" ? xn : xn.filter(ee => ee.status === Tr), [xn, Tr]),
        ps = p.useMemo(() => Ms.filter(ee => Iv(ee.status)), [Ms]),
        Si = ps.length > 0 && ps.every(ee => Ur.has(ee.index)),
        Zi = !!kr || ((Xt == null ? void 0 : Xt.ok) ?? 0) > 0 || ((Qt == null ? void 0 : Qt.ok) ?? 0) > 0;
    p.useEffect(() => {
        const ee = new Set(xn.filter(Ae => Iv(Ae.status)).map(Ae => Ae.index));
        zr(Ae => new Set([...Ae].filter(Xe => ee.has(Xe))))
    }, [xn]), p.useEffect(() => {
        if (!(e && ne === "oauth" && (re === "session_key" || re === "session_key_si") && b === "auto" && Zr.length > 0)) {
            R(null), P([]), X("");
            return
        }
        let Ae = !1;
        const Xe = window.setTimeout(() => {
            $(!0), X(""), Q("/admin/oauth-accounts/import-by-session-key/proxy-preview", {
                method: "POST",
                body: JSON.stringify({
                    session_key_count: Zr.length,
                    inference_backend: je
                })
            }).then(Ve => {
                if (Ae) return;
                const nn = gT(Ve, je);
                R(nn), P(nn.assignments), nn.proxy_pool_size === 0 && X("没有可用自动代理")
            }).catch(Ve => {
                Ae || (R(null), P([]), gt(Ve instanceof Error ? Ve.message : "生成预绑定失败"))
            }).finally(() => {
                Ae || $(!1)
            })
        }, 250);
        return () => {
            Ae = !0, window.clearTimeout(Xe)
        }
    }, [e, ne, re, b, Zr.length, je]);

    function xs() {
        Me(""), We(""), Te(""), Z(!1)
    }

    function Ls() {
        if (!Zn) return;
        const ee = !!(ye || Re || _e);
        xs(), ee && gt("授权设置已变化，请重新生成授权链接")
    }

    function _a() {
        m(1), g("oauth_native"), _("anthropic"), y("direct"), k(""), S(""), z(new Set), R(null), P([]), $(!1), L.dismiss(), V(""), X(""), ue("new"), Me(""), We(""), Te(""), Z(!1), Ue(""), $e(""), Ct(""), dt(""), ct(""), q(s_()), ke(""), kt(""), Cn(""), Hr(""), zt(!1), Ne(!1), jt(!1), Bt(La), Yr(Qr), mr([]), Xn(""), gr(""), En([]), vr(!1), mn(null), Cr(null), se(null), os([]), gt(""), Qn("all"), zr(new Set), er(null), pn(!1), pt(!1)
    }

    function ea() {
        wn && !Zi && !window.confirm("表单尚未保存，确认关闭？") || (_a(), Zi ? r() : t())
    }

    function ki(ee = Wt, Ae = rt) {
        return ee ? {
            overwrite_existing: !0,
            ...Ae ? {
                replace_outbound_proxy: !0
            } : {}
        } : {
            overwrite_existing: !1
        }
    }
    async function gs(ee = Wt, Ae = rt) {
        if (!ee) return !0;
        const Xe = H0({
            authKind: ne,
            provider: B,
            oauthMode: re
        });
        return At.confirm(n.jsxs("div", {
            className: "flex flex-col gap-2 text-left",
            children: [n.jsxs("p", {
                children: ["检测规则：", Xe.identity, "。"]
            }), n.jsxs("p", {
                children: ["命中后将", Xe.action, "。"]
            }), n.jsx("p", {
                children: "覆盖自己的号会保留账号 ID、归属和 7d / 30d 用量。其他供应商已归档的号将强制替换为新建账号，不继承对方用量。"
            }), n.jsx("p", {
                children: Ae ? "会将出口代理改为当前所选 IP（选择“直连”则清除代理）。" : "将保留原账号的出口代理 IP。"
            })]
        }), {
            title: re === "session_key" || re === "session_key_si" ? "确认批量覆盖登录" : "确认覆盖已有账号登录",
            okLabel: "确认并继续",
            danger: !0
        })
    }
    async function ta(ee) {
        if (!(ee instanceof Ia) || ee.status !== 409 || ee.code !== "account_already_exists") return null;
        const Ae = ee.detail && typeof ee.detail == "object" ? ee.detail : {};
        if (Ae.overwrite_allowed !== !0) return null;
        const Xe = Ae.existing && typeof Ae.existing == "object" ? Ae.existing : null,
            Ve = typeof(Xe == null ? void 0 : Xe.name) == "string" ? `「${Xe.name}」` : "该账号",
            nn = H0({
                authKind: ne,
                provider: B,
                oauthMode: re
            });
        let en = rt;
        const qt = Ae.replace_mode === "new_account" ? "new_account" : "restore";
        return await At.confirm(n.jsxs("div", {
            className: "flex flex-col gap-2 text-left",
            children: [n.jsxs("p", {
                children: ["检测到重复账号 ", Ve, "，匹配规则：", nn.identity, "。"]
            }), qt === "new_account" ? n.jsx("p", {
                children: "该号已被其他供应商归档。确认强制替换将新建你名下的账号，不会继承对方 7d / 30d 用量。"
            }) : n.jsxs("p", {
                children: ["确认后将直接", nn.action, "，无需进入原账号详情页。"]
            }), n.jsxs("label", {
                className: "flex items-start gap-2 rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-2 text-[11px] leading-4 text-[var(--ink-2)]",
                children: [n.jsx("input", {
                    type: "checkbox",
                    defaultChecked: en,
                    onChange: mi => {
                        en = mi.currentTarget.checked
                    }
                }), n.jsx("span", {
                    children: "同时替换为当前所选出口代理 IP（选择“直连”会清除旧代理）；不勾选则保留旧代理。"
                })]
            })]
        }), {
            title: "检测到重复账号，是否直接替换登录",
            okLabel: "确认替换",
            danger: !0
        }) ? (Ne(!0), jt(en), {
            replaceProxy: en
        }) : null
    }
    async function Vs() {
        if (!(Wt && !await gs())) {
            vr(!0), gt("");
            try {
                const ee = await Q("/admin/oauth-accounts/auth-url", {
                    method: "POST",
                    body: JSON.stringify({
                        ...Ni(),
                        provider: B,
                        oauth_flow: re === "setup_token" ? "setup_token" : "login",
                        name: le || null,
                        ...i ? {
                            inference_backend: je
                        } : {},
                        ...o ? {} : {
                            options: Yt
                        },
                        ...ki()
                    })
                });
                Me(ee.url), We(ee.state), Te("")
            } catch (ee) {
                gt(ee instanceof Error ? ee.message : "生成授权链接失败")
            } finally {
                vr(!1)
            }
        }
    }

    function Gt() {
        const ee = Je ? Qp(at.max_sessions) : at.max_sessions;
        return o ? yV({
            policy: at,
            maxSessions: ee,
            groupIds: Zt,
            policyTemplateId: Nt,
            policyVisible: d
        }) : {
            account_type: at.account_type,
            max_rpm: at.max_rpm,
            max_tpm: at.max_tpm,
            max_concurrent: at.max_concurrent,
            max_sessions: ee,
            session_ttl_seconds: at.session_ttl_seconds,
            cooldown_seconds: at.cooldown_seconds,
            max_retries: at.max_retries,
            max_daily_req: at.max_daily_req,
            max_daily_tok: at.max_daily_tok,
            max_daily_cost: at.max_daily_cost,
            weight: at.weight,
            group_ids: Zt,
            options: Yt
        }
    }

    function Dn(ee) {
        const Ae = ree({
            policy: at
        }, ee, s.map(Xe => Xe.id));
        Xn(ee.id), Yr(Je ? {
            ...Ae.policy,
            max_sessions: Qp(Ae.policy.max_sessions)
        } : Ae.policy), En(Ae.groupIds), Bt(Ae.options), gt(Ae.droppedGroupIds.length > 0 ? `模板「${ee.name}」引用了 ${Ae.droppedGroupIds.length} 个已删除的分组,已自动忽略。建议重新保存该模板。` : "")
    }

    function Ni() {
        return b === "auto" ? {
            outbound_proxy_mode: "auto",
            outbound_proxy_id: null
        } : b === "manual" ? {
            outbound_proxy_mode: "manual",
            outbound_proxy_id: j || null
        } : {
            outbound_proxy_mode: "direct",
            outbound_proxy_id: null
        }
    }

    function hi(ee) {
        return UB(ee) ? (yd(), gt(`${ee instanceof Error?ee.message:"管理员已关闭供应商查看和修改账号策略"}，请重新提交`), m(4), !0) : !1
    }
    async function Mi() {
        if (!_e.trim() || !Re) return;
        const ee = gx(_e);
        if (!Fv(ee, Re)) {
            Te(""), gt($0), m(2);
            return
        }
        vr(!0), gt("");
        try {
            const Ae = await Q("/admin/oauth-accounts/exchange", {
                method: "POST",
                body: JSON.stringify({
                    code: ee,
                    pending_state: Re,
                    name: le || void 0,
                    inference_backend: je,
                    cc_template_id: B === "anthropic" ? Yh(cr) : void 0,
                    ...Ni(),
                    ...Gt()
                })
            });
            mn({
                account_id: Ae.id,
                name: Ae.name ?? Ae.email ?? void 0,
                email: Ae.email ?? void 0,
                account_uuid: Ae.account_uuid ?? void 0,
                overwritten: Ae.overwritten,
                restored_from_archive: Ae.restored_from_archive
            }), m(5)
        } catch (Ae) {
            if (hi(Ae)) return;
            if (Zm(Ae), !Wt && await ta(Ae)) {
                xs(), gt("已允许替换登录。OAuth 授权码只能使用一次，请重新生成授权链接并完成授权。"), m(2);
                return
            }
            gt(Ae instanceof Error ? Ae.message : "换取令牌失败"), m(5)
        } finally {
            vr(!1)
        }
    }
    async function ar(ee = Wt, Ae = !1, Xe = rt) {
        if (!(!le.trim() || !Ze.trim() && !Qe.trim()) && !(!Ae && !await gs(ee, Xe))) {
            vr(!0), gt("");
            try {
                const Ve = await Q("/admin/oauth-accounts/import-rt", {
                    method: "POST",
                    body: JSON.stringify({
                        name: le.trim(),
                        refresh_token: Ze.trim(),
                        access_token: Qe.trim() || void 0,
                        inference_backend: je,
                        ...Ni(),
                        cc_template_id: Yh(cr),
                        ...ki(ee, Xe),
                        ...Gt()
                    })
                });
                mn({
                    account_id: Ve.id,
                    name: le,
                    email: Ve.email ?? void 0,
                    account_uuid: Ve.account_uuid ?? void 0,
                    overwritten: Ve.overwritten,
                    restored_from_archive: Ve.restored_from_archive
                }), m(5)
            } catch (Ve) {
                if (hi(Ve)) return;
                if (Zm(Ve), !ee) {
                    const nn = await ta(Ve);
                    if (nn) {
                        await ar(!0, !0, nn.replaceProxy);
                        return
                    }
                }
                gt(Ve instanceof Error ? Ve.message : "导入失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function ce() {
        var Ae;
        const ee = new Date(mt).getTime();
        if (!(Pr.entries.length === 0 || Pr.invalidLines.length > 0 || !sr && !Number.isFinite(ee)) && !(sr && Wt && !await gs())) {
            vr(!0), gt(""), se(null);
            try {
                const Xe = await Q(sr ? "/admin/oauth-accounts/import-si-token/batch" : "/admin/oauth-accounts/import-access-token/batch", {
                    method: "POST",
                    body: JSON.stringify((sr ? TZ : MZ)({
                        entries: Pr.entries,
                        expiresAt: ee,
                        outboundProxyMode: b,
                        outboundProxyId: j,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        ...sr ? {
                            overwriteExisting: Wt,
                            replaceOutboundProxy: Wt && rt
                        } : {}
                    }))
                });
                F0(Xe.results), se(Xe), mn(Xe.ok > 0 ? {
                    account_id: `${Xe.ok}/${Xe.total}`,
                    name: `${lr} 批量导入`
                } : null), Xe.ok === 0 && gt(((Ae = Xe.results.find(Ve => !Ve.ok)) == null ? void 0 : Ae.error) ?? `没有成功导入的 ${lr}`), m(5)
            } catch (Xe) {
                if (hi(Xe)) return;
                Zm(Xe), gt(Xe instanceof Error ? Xe.message : `${lr} 导入失败`), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function Ot(ee = Wt, Ae = !1, Xe = rt) {
        if (!(!le.trim() || !pe.trim() || !wt.trim()) && !(!Ae && !await gs(ee, Xe))) {
            vr(!0), gt("");
            try {
                const Ve = await Q("/admin/oauth-accounts/api-key", {
                    method: "POST",
                    body: JSON.stringify({
                        name: le.trim(),
                        provider: B,
                        api_base_url: pe.trim(),
                        api_key: wt.trim(),
                        simulate_fingerprint: ht,
                        inference_backend: je,
                        ...ki(ee, Xe),
                        ...Ni(),
                        ...Gt()
                    })
                });
                mn({
                    account_id: Ve.id,
                    name: Ve.name,
                    overwritten: Ve.overwritten,
                    restored_from_archive: Ve.restored_from_archive
                }), m(5)
            } catch (Ve) {
                if (hi(Ve)) return;
                if (!ee) {
                    const nn = await ta(Ve);
                    if (nn) {
                        await Ot(!0, !0, nn.replaceProxy);
                        return
                    }
                }
                gt(Ve instanceof Error ? Ve.message : "保存失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }
    async function Ft() {
        const ee = Zr;
        if (ee.length !== 0 && await gs()) {
            vr(!0), gt("");
            try {
                const Ae = await Q("/admin/oauth-accounts/import-by-session-key/batch", {
                    method: "POST",
                    body: JSON.stringify(oT({
                        sessionKeys: ee,
                        convertToSi: re === "session_key_si",
                        outboundProxyMode: b,
                        outboundProxyId: j,
                        assignedProxyIds: b === "auto" ? K.map(Xe => Xe.proxy.id) : void 0,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        namePrefix: xt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        inferenceBackend: je,
                        overwriteExisting: Wt,
                        replaceOutboundProxy: Wt && rt
                    }))
                });
                os(ee), yt(re === "session_key_si"), F0(Ae.results), Cr(Ae), mn(Ae.ok > 0 ? {
                    account_id: `${Ae.ok}/${Ae.total}`,
                    name: "SK 批量导入"
                } : null), Ae.ok === 0 && gt(L0(Ae).firstError ?? "没有成功导入的 SK"), m(5)
            } catch (Ae) {
                if (hi(Ae)) return;
                Zm(Ae), Cr(null), gt(Ae instanceof Error ? Ae.message : "SK 导入失败"), m(5)
            } finally {
                vr(!1)
            }
        }
    }

    function Ht(ee, Ae = !1, Xe = !1) {
        const Ve = new Set(xn.filter(en => Iv(en.status) || Xe && en.status === "duplicate").map(en => en.index)),
            nn = Array.from(new Set(ee)).filter(en => Ve.has(en));
        nn.length !== 0 && (gt(""), pn(Ae), pt(Xe), er(nn))
    }

    function In(ee, Ae) {
        zr(Xe => {
            const Ve = new Set(Xe);
            return Ae ? Ve.add(ee) : Ve.delete(ee), Ve
        })
    }

    function ya(ee) {
        zr(Ae => {
            const Xe = new Set(Ae);
            for (const Ve of ps) ee ? Xe.add(Ve.index) : Xe.delete(Ve.index);
            return Xe
        })
    }
    async function Rs() {
        if (!(Xt != null && Xt.results) || !(Jt != null && Jt.length)) return;
        const ee = new Map(Xt.results.map(Ve => [Ve.index, Ve])),
            Ae = Jt.map(Ve => ee.get(Ve)).filter(Ve => !!Ve),
            Xe = Ae.map(Ve => pr[Ve.index] ?? "");
        if (Xe.some(Ve => !Ve)) {
            gt("重试所需的原始 Session Key 已丢失，请返回上一步重新提交");
            return
        }
        vr(!0), gt("");
        try {
            const Ve = !Rt && Ae.every(tn => !!tn.proxy_id) ? Ae.map(tn => tn.proxy_id) : void 0,
                nn = !Rt && !Ve && b === "auto" ? Ae.map(tn => tn.proxy_id ?? null) : void 0,
                en = Rt || Ve ? "auto" : b,
                qt = await Q("/admin/oauth-accounts/import-by-session-key/batch", {
                    method: "POST",
                    body: JSON.stringify(oT({
                        sessionKeys: Xe,
                        convertToSi: st,
                        outboundProxyMode: en,
                        outboundProxyId: en === "manual" ? j : "",
                        assignedProxyIds: Ve,
                        preferredProxyIds: nn,
                        excludeProxyIds: Rt ? Ae.map(tn => tn.proxy_id ?? null) : void 0,
                        ccTemplateId: Yh(cr),
                        groupIds: Zt,
                        namePrefix: xt,
                        policy: Gt(),
                        options: o ? void 0 : Yt,
                        inferenceBackend: je,
                        overwriteExisting: Be || Wt,
                        replaceOutboundProxy: Be ? Rt : Wt && rt
                    }))
                });
            F0(qt.results);
            for (const tn of qt.results ?? []) {
                const na = Ae[tn.index];
                na && ee.set(na.index, {
                    ...tn,
                    index: na.index
                })
            }
            const $n = [...ee.values()].sort((tn, na) => tn.index - na.index),
                mi = {
                    ...Xt,
                    total: $n.length,
                    ok: $n.filter(tn => tn.ok).length,
                    duplicate: $n.filter(tn => tn.duplicate).length,
                    failed: $n.filter(tn => !tn.ok && !tn.duplicate).length,
                    results: $n
                };
            Cr(mi), mn(mi.ok > 0 ? {
                account_id: `${mi.ok}/${mi.total}`,
                name: "SK 批量导入"
            } : null), zr(new Set), er(null), pt(!1);
            const qa = L0(mi).firstError;
            gt(mi.ok === 0 && qa ? qa : "")
        } catch (Ve) {
            UB(Ve) && yd(), Zm(Ve), gt(Ve instanceof Error ? Ve.message : "SK 重试失败")
        } finally {
            vr(!1)
        }
    }

    function jn() {
        const ee = !o && Ed(Yt.clean.systemRewriteRules);
        if (ee) {
            gt(ee);
            return
        }
        if (a && Zt.length === 0) {
            gt("账号至少需要绑定一个分组");
            return
        }
        if (ne === "oauth" && (re === "new" || re === "setup_token")) return Mi();
        if (ne === "oauth" && xr) return ce();
        if (ne === "oauth" && re === "import") return ar();
        if (ne === "oauth" && (re === "session_key" || re === "session_key_si")) return Ft();
        if (ne === "api_key") return Ot()
    }
    async function fi() {
        try {
            await Tf(ye), Z(!0), setTimeout(() => Z(!1), 1500)
        } catch {}
    }
    async function Li(ee) {
        z(Ae => new Set(Ae).add(ee.id));
        try {
            const Ae = await Q(`/admin/outbound-proxies/${ee.id}/test`, {
                method: "POST",
                body: JSON.stringify({})
            });
            O(Xe => Xe.map(Ve => Ve.id === ee.id ? {
                ...Ve,
                health_status: Ae.health_status,
                last_health_latency_ms: Ae.latency_ms,
                last_health_error: Ae.error,
                selectable: Ae.ok && Ve.status === "active" && !Ve.at_bound_account_limit && !xT(Ve)
            } : Ve))
        } catch (Ae) {
            gt(Ae instanceof Error ? Ae.message : "代理测试失败")
        } finally {
            z(Ae => {
                const Xe = new Set(Ae);
                return Xe.delete(ee.id), Xe
            })
        }
    }
    async function jl() {
        if (Zr.length !== 0) {
            $(!0), X("");
            try {
                const ee = await Q("/admin/oauth-accounts/import-by-session-key/proxy-preview", {
                        method: "POST",
                        body: JSON.stringify({
                            session_key_count: Zr.length,
                            inference_backend: je
                        })
                    }),
                    Ae = gT(ee, je);
                R(Ae), P(Ae.assignments), Ae.proxy_pool_size === 0 && X("没有可用自动代理")
            } catch (ee) {
                R(null), P([]), gt(ee instanceof Error ? ee.message : "生成预绑定失败")
            } finally {
                $(!1)
            }
        }
    }
    async function Fn() {
        X("");
        try {
            await L.start({
                scope: "active"
            })
        } catch (ee) {
            gt(ee instanceof Error ? ee.message : "测试全部 IP 失败")
        }
    }
    async function Ri() {
        try {
            await L.stop()
        } catch (ee) {
            gt(ee instanceof Error ? ee.message : "停止测试失败")
        }
    }

    function jo(ee) {
        if (!G) return;
        const Ae = Y.trim().toLowerCase(),
            Xe = K.find(qt => qt.index === ee),
            Ve = new Map;
        for (const qt of K) qt.index !== ee && Ve.set(qt.proxy.id, (Ve.get(qt.proxy.id) ?? 0) + 1);
        const nn = G.candidates.filter(qt => fx(qt, je)).filter(qt => !Ae || uee(qt).includes(Ae)).filter(qt => qt.id !== (Xe == null ? void 0 : Xe.proxy.id)).filter(qt => {
                const $n = qt.bound_account_count + (Ve.get(qt.id) ?? 0);
                return qt.bound_account_limit <= 0 || $n < qt.bound_account_limit
            }),
            [en] = [...nn].sort((qt, $n) => {
                const mi = qt.bound_account_count + (Ve.get(qt.id) ?? 0),
                    qa = $n.bound_account_count + (Ve.get($n.id) ?? 0);
                return mi !== qa ? mi - qa : qt.weight !== $n.weight ? $n.weight - qt.weight : qt.created_at.localeCompare($n.created_at)
            });
        if (!en) {
            X(Ae ? "没有匹配的可用代理" : "没有可替换的可用代理");
            return
        }
        P(qt => qt.map($n => $n.index === ee ? {
            ...$n,
            proxy: en
        } : $n)), X("")
    }

    function cs() {
        _a(), r()
    }
    const hr = B === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1",
        ur = b !== "manual" || !!j,
        ra = D.filter(ee => ee.selectable).length,
        jc = b !== "auto" || K.length === Zr.length,
        vs = p.useMemo(() => {
            if (ne === "oauth" && re === "new") return Fv(_e, Re);
            if (ne === "oauth" && re === "setup_token") return !!le.trim() && Fv(_e, Re);
            if (ne === "oauth" && xr) {
                const ee = new Date(mt).getTime();
                return Pr.entries.length > 0 && Pr.invalidLines.length === 0 && Pr.entries.length <= 500 && (sr || Number.isFinite(ee) && ee > Date.now() + 300 * 1e3)
            }
            return ne === "oauth" && re === "import" ? !!le.trim() && (!!Ze.trim() || !!Qe.trim()) : ne === "oauth" && (re === "session_key" || re === "session_key_si") ? Zr.length > 0 && jc : ne === "api_key" ? !!le.trim() && !!pe.trim() && !!wt.trim() : !1
        }, [ne, re, Re, _e, le, Ze, Qe, pe, wt, Zr, Pr, mt, jc, xr, sr]);
    let Ei = null;
    if (h === 1) Ei = n.jsxs(n.Fragment, {
        children: [n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: ea,
            children: "取消"
        }), n.jsx(F, {
            variant: "primary",
            size: "sm",
            disabled: !ur,
            onClick: () => m(2),
            children: "下一步 →"
        })]
    });
    else if (h === 2) Ei = n.jsxs(n.Fragment, {
        children: [n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: () => m(1),
            children: "← 上一步"
        }), n.jsx(F, {
            variant: "primary",
            size: "sm",
            disabled: !vs,
            onClick: () => m(3),
            children: "下一步 →"
        })]
    });
    else if (h === 3) Ei = n.jsxs(n.Fragment, {
        children: [n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: () => m(2),
            children: "← 上一步"
        }), n.jsx(F, {
            variant: "primary",
            size: "sm",
            onClick: () => m(4),
            children: "下一步 →"
        })]
    });
    else if (h === 4) {
        const ee = ne === "oauth" && B === "anthropic" && !Je,
            Ae = !Je || Number.isInteger(at.max_sessions) && at.max_sessions >= 1 && at.max_sessions <= 99,
            Xe = !Ar && (o || !Ed(Yt.clean.systemRewriteRules)) && Ae && (!a || Zt.length > 0) && (!ee || nee(cr, on));
        Ei = n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                size: "sm",
                onClick: () => m(3),
                children: "← 上一步"
            }), n.jsx(F, {
                variant: "primary",
                size: "sm",
                disabled: !Xe,
                onClick: jn,
                children: Ar ? "提交中…" : Wt ? "覆盖登录 / 新建" : "创建"
            })]
        })
    } else Ei = n.jsxs(n.Fragment, {
        children: [n.jsx(F, {
            variant: "ghost",
            size: "sm",
            onClick: () => m(4),
            children: "← 上一步"
        }), Zi ? n.jsx(F, {
            variant: "primary",
            size: "sm",
            onClick: cs,
            children: "完成"
        }) : n.jsx(F, {
            variant: "primary",
            size: "sm",
            onClick: () => {
                gt(""), m(4)
            },
            children: "重试"
        })]
    });
    return n.jsxs(n.Fragment, {
        children: [n.jsxs(ir, {
            open: e,
            onClose: () => {
                Jt || ea()
            },
            title: "新建账号",
            footer: Ei,
            children: [n.jsx("div", {
                className: "flex items-center justify-center gap-2 pb-3 font-mono text-[11px] flex-wrap",
                children: [1, 2, 3, 4, 5].map((ee, Ae) => {
                    const Xe = ee === h,
                        Ve = ee < h;
                    return n.jsxs("span", {
                        className: "flex items-center gap-2",
                        children: [n.jsxs("span", {
                            className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] ${Xe?"bg-[var(--ink)] text-[var(--bg)]":Ve?"text-[var(--ink-2)]":"text-[var(--ink-3)]"}`,
                            children: [n.jsx("span", {
                                children: ee
                            }), n.jsx("span", {
                                children: ee === 4 ? c3(u).stepLabel : iee[ee]
                            })]
                        }), Ae < 4 && n.jsx("span", {
                            className: "text-[var(--rule)]",
                            children: "——"
                        })]
                    }, ee)
                })
            }), h === 1 && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 flex flex-col gap-4",
                children: [n.jsx("h2", {
                    className: "font-serif text-[18px] text-[var(--ink)]",
                    children: "基础"
                }), n.jsx(te, {
                    label: "认证方式",
                    children: n.jsx("div", {
                        children: n.jsx(_r, {
                            options: [{
                                value: "oauth_native",
                                label: "OAuth"
                            }, ...i ? [{
                                value: "oauth_docker",
                                label: "OAuth (Docker)"
                            }] : [], ...o ? [] : [{
                                value: "api_key",
                                label: "API Key"
                            }]],
                            value: x,
                            onChange: ee => {
                                ee !== x && (xs(), g(ee), k(""), ee === "oauth_docker" && _("anthropic"))
                            }
                        })
                    })
                }), n.jsx(te, {
                    label: "上游厂商",
                    hint: Je ? "OAuth (Docker) 固定使用 Anthropic。" : ne === "oauth" && B === "openai" ? "将以 OpenAI Codex OAuth 授权，并转换到 OpenAI Responses 上游。" : void 0,
                    children: n.jsx("div", {
                        children: n.jsx(_r, {
                            options: [{
                                value: "anthropic",
                                label: "Anthropic"
                            }, ...!Je && tr ? [{
                                value: "openai",
                                label: "OpenAI"
                            }] : []],
                            value: B,
                            onChange: ee => {
                                ee !== B && (xs(), _(ee))
                            }
                        })
                    })
                }), n.jsx(te, {
                    label: "出站代理（可选）",
                    children: n.jsxs("div", {
                        className: "flex flex-col gap-2",
                        children: [n.jsx(_r, {
                            options: [{
                                value: "direct",
                                label: "不使用"
                            }, {
                                value: "manual",
                                label: "手动"
                            }, {
                                value: "auto",
                                label: "自动"
                            }],
                            value: b,
                            onChange: ee => {
                                ee !== b && xs(), y(ee), ee !== "manual" && k(""), ee !== "auto" && (R(null), P([]), X(""))
                            }
                        }), b === "manual" && n.jsxs("div", {
                            className: "flex flex-col gap-2",
                            children: [n.jsx(ge, {
                                value: N,
                                onChange: ee => S(ee.target.value),
                                placeholder: "搜索名称 / host / username"
                            }), n.jsx("div", {
                                className: "border border-[var(--rule)] rounded bg-[var(--surface)] max-h-56 overflow-auto",
                                children: E ? n.jsx("div", {
                                    className: "px-2.5 py-2 text-[11px] text-[var(--ink-3)] font-mono",
                                    children: "加载中…"
                                }) : D.length === 0 ? n.jsx("div", {
                                    className: "px-2.5 py-2 text-[11px] text-[var(--ink-3)] font-mono",
                                    children: "暂无匹配代理"
                                }) : D.map(ee => {
                                    const Ae = j === ee.id,
                                        Xe = A.has(ee.id),
                                        Ve = xT(ee),
                                        nn = ee.display_url || `${ee.scheme}://${ee.host}:${ee.port}`;
                                    return n.jsxs("div", {
                                        role: "button",
                                        tabIndex: 0,
                                        onClick: () => {
                                            ee.id !== j && xs(), k(ee.id)
                                        },
                                        onKeyDown: en => {
                                            (en.key === "Enter" || en.key === " ") && (ee.id !== j && xs(), k(ee.id))
                                        },
                                        className: `flex items-start justify-between gap-3 px-2.5 py-2 border-b border-[var(--rule)] last:border-b-0 cursor-pointer ${Ae?"bg-[var(--rule-2)]":"hover:bg-[var(--mute-bg)]"}`,
                                        children: [n.jsxs("div", {
                                            className: "min-w-0 flex flex-col gap-1",
                                            children: [n.jsxs("div", {
                                                className: "flex items-center gap-2 flex-wrap",
                                                children: [n.jsx("span", {
                                                    className: "font-mono text-[12px] text-[var(--ink)] truncate max-w-[220px]",
                                                    children: ee.name
                                                }), n.jsx("span", {
                                                    className: `border px-1.5 py-0.5 rounded-[3px] text-[10px] font-mono ${oee(ee.health_status)}`,
                                                    children: Ve ? "冷却中" : lee(ee.health_status)
                                                }), Ae && n.jsx("span", {
                                                    className: "text-[10px] font-mono text-[var(--ok)]",
                                                    children: "已选"
                                                })]
                                            }), n.jsx("div", {
                                                className: "font-mono text-[11px] text-[var(--ink-3)] truncate",
                                                children: nn
                                            }), n.jsxs("div", {
                                                className: "flex items-center gap-3 font-mono text-[10px] text-[var(--ink-3)]",
                                                children: [n.jsxs("span", {
                                                    children: ["已绑定 ", dee(ee)]
                                                }), n.jsx("span", {
                                                    children: ee.last_health_latency_ms === null ? "延迟 —" : `延迟 ${ee.last_health_latency_ms}ms`
                                                }), ee.last_health_error && n.jsx("span", {
                                                    className: "text-[var(--err)] truncate max-w-[180px]",
                                                    children: ee.last_health_error
                                                })]
                                            })]
                                        }), n.jsx(F, {
                                            type: "button",
                                            variant: "ghost",
                                            size: "sm",
                                            disabled: Xe,
                                            onClick: en => {
                                                en.stopPropagation(), Li(ee)
                                            },
                                            children: Xe ? "测试中" : "测试"
                                        })]
                                    }, ee.id)
                                })
                            })]
                        }), b === "auto" && n.jsxs("div", {
                            className: "border border-[var(--rule)] rounded px-2.5 py-2 bg-[var(--mute-bg)] font-mono text-[11px] text-[var(--ink-2)]",
                            children: ["当前可自动选择 ", ra, " 个可用代理；批量 SK 会按已绑定账号数最少分散分配。"]
                        })]
                    })
                })]
            }), h === 2 && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 flex flex-col gap-4",
                children: [n.jsx("h2", {
                    className: "font-serif text-[18px] text-[var(--ink)]",
                    children: "凭证"
                }), ne === "oauth" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "OAuth 方式",
                        children: n.jsx("div", {
                            children: n.jsx(_r, {
                                options: t6(B, je),
                                value: re,
                                onChange: ee => {
                                    xs(), ue(ee), gt("")
                                }
                            })
                        })
                    }), (re === "new" || re === "setup_token") && n.jsxs(n.Fragment, {
                        children: [n.jsx(te, {
                            label: re === "setup_token" ? "账号名" : "账号名（可选）",
                            hint: re === "setup_token" ? "仅推理 Token 无法读取邮箱，因此账号名必填。" : "留空时将自动使用 OAuth 邮箱前缀",
                            children: n.jsx(ge, {
                                value: le,
                                onChange: ee => Ue(ee.target.value),
                                placeholder: re === "setup_token" ? "例如 claude-main" : "留空自动识别",
                                maxLength: 64
                            })
                        }), re === "setup_token" && n.jsx("div", {
                            className: "border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[11px] text-[var(--ink-2)]",
                            children: "自动模式复现 Claude Code setup-token：浏览器授权后由网关用 PKCE 换取仅推理权限、约 1 年有效的 OAT。它没有 RT，到期或撤销后需重新授权。"
                        }), n.jsx(te, {
                            label: "授权链接",
                            children: ye ? n.jsxs("div", {
                                className: "flex items-start gap-2",
                                children: [n.jsx("code", {
                                    className: "flex-1 block border border-[var(--rule)] bg-[var(--mute-bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] rounded break-all select-all",
                                    children: ye
                                }), n.jsx(F, {
                                    variant: "default",
                                    size: "sm",
                                    onClick: fi,
                                    children: De ? "已复制" : "复制"
                                }), n.jsx(F, {
                                    variant: "default",
                                    size: "sm",
                                    onClick: () => window.open(ye, "_blank", "noopener,noreferrer"),
                                    children: "打开浏览器"
                                })]
                            }) : n.jsx(F, {
                                variant: "default",
                                size: "sm",
                                disabled: Ar,
                                onClick: Vs,
                                children: Ar ? "生成中…" : "生成授权链接"
                            })
                        }), n.jsx(te, {
                            label: "回调地址或 code#state",
                            hint: "可直接粘贴浏览器完整回调 URL，系统会自动提取为 code#state",
                            children: n.jsx("textarea", {
                                value: _e,
                                onChange: ee => {
                                    const Ae = gx(ee.target.value);
                                    Te(Ae), Ae && Re && !Fv(Ae, Re) ? gt($0) : Et === $0 && gt("")
                                },
                                placeholder: "完整回调 URL 或 code#state",
                                rows: 3,
                                className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow resize-y"
                            })
                        })]
                    }), xr && n.jsxs(n.Fragment, {
                        children: [n.jsx("div", {
                            className: "border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[11px] text-[var(--ink-2)]",
                            children: sr ? "导入 sk-ant-si 短期会话凭证，到期时间自动读取，无需 RT。启用的账号会在到期前约 5 分钟自动尝试续期，也可在账号详情手动尝试；上游不支持时需导入新凭证。每行填写“账号名 | Token”，只填 Token 时自动编号。保存前会使用所选代理或直连测试一次，失败不创建账号。" : "手动模式直接保存已经生成的 sk-ant-oat01，不经过 PKCE，也不会把它当作 Refresh Token。每行填写“账号名 | Token”；只填 Token 时自动编号。保存前会使用所选代理或直连测试一次，失败不创建账号。"
                        }), n.jsx(te, {
                            label: `${lr} Token`,
                            hint: sr ? "支持最多 500 行。请粘贴完整原始凭证；已过期或格式错误的 Token 会被拒绝。" : "支持最多 500 行；例如：account-01 | sk-ant-oat01-…。页面和接口结果只显示掩码。",
                            children: n.jsx("textarea", {
                                value: sr ? Ut : ve,
                                onChange: ee => sr ? ct(ee.target.value) : dt(ee.target.value),
                                placeholder: sr ? "account-01 | sk-ant-si-…" : `account-01 | sk-ant-oat01-…
account-02 | sk-ant-oat01-…`,
                                rows: 8,
                                spellCheck: !1,
                                autoComplete: "off",
                                className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow resize-y"
                            })
                        }), !sr && n.jsx(te, {
                            label: "到期时间",
                            hint: "CLI 不会随 Token 输出到期时间；默认按导入日起 1 年，可按实际生成时间调早。",
                            children: n.jsx(ge, {
                                type: "datetime-local",
                                value: mt,
                                onChange: ee => q(ee.target.value)
                            })
                        }), n.jsxs("div", {
                            className: `text-[11px] ${Pr.invalidLines.length>0?"text-[var(--err)]":"text-[var(--ink-3)]"}`,
                            children: ["已识别 ", Pr.entries.length, " 个 ", lr, Pr.invalidLines.length > 0 ? `；格式错误行：${Pr.invalidLines.join("、")}` : sr ? "；按账号 UUID 和组织 UUID 判断重复，供应商绑定沿用原有规则。" : "；重复 Token 会由服务端逐条报告，不会重复建号。"]
                        })]
                    }), re === "import" && n.jsxs(n.Fragment, {
                        children: [n.jsx(te, {
                            label: "账号名",
                            children: n.jsx(ge, {
                                value: le,
                                onChange: ee => Ue(ee.target.value),
                                placeholder: "Main pool / Team A…"
                            })
                        }), n.jsx(te, {
                            label: "refresh_token",
                            hint: "未填写 AT 时兑换并验证 RT；填写 AT 时直接使用 AT，RT 可留空。",
                            children: n.jsx(ge, {
                                value: Ze,
                                onChange: ee => $e(ee.target.value),
                                placeholder: "rt_…"
                            })
                        }), n.jsx(te, {
                            label: "access_token（可选）",
                            hint: "使用 AT 时先通过所选代理或直连发起一次模型测试；失败不创建账号。RT 留空则无法自动续期。",
                            children: n.jsx(ge, {
                                value: Qe,
                                onChange: ee => Ct(ee.target.value),
                                placeholder: "填写 AT 直接导入；留空则使用 RT"
                            })
                        })]
                    }), (re === "session_key" || re === "session_key_si") && n.jsxs(n.Fragment, {
                        children: [re === "session_key_si" && n.jsx("p", {
                            className: "text-[11px] text-[var(--ink-2)]",
                            children: "SK 授权后自动换取 SI，并保存续期授权。账号需具备远控权限；转换失败时不会更新原账号。"
                        }), n.jsx(te, {
                            label: "SK / Session Key",
                            hint: "支持多行、空格或逗号分隔；会自动去重。",
                            children: n.jsx("textarea", {
                                value: it,
                                onChange: ee => Cn(ee.target.value),
                                placeholder: "sk-ant-sid...",
                                rows: 7,
                                className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_rgba(26,26,26,0.06)] transition-shadow resize-y"
                            })
                        }), n.jsx(te, {
                            label: "账号名前缀（可选）",
                            children: n.jsx(ge, {
                                value: xt,
                                onChange: ee => Hr(ee.target.value),
                                placeholder: "claude-"
                            })
                        }), n.jsxs("div", {
                            className: "text-[11px] text-[var(--ink-3)]",
                            children: ["已识别 ", Zr.length, " 个 SK；导入会校验授权额度、自动换取 OAuth token，并绑定第 4 步选择的 CC 伪装模板。"]
                        }), b === "auto" && n.jsxs("div", {
                            className: "border border-[var(--rule)] rounded bg-[var(--surface)] flex flex-col gap-3 p-3",
                            children: [n.jsxs("div", {
                                className: "flex items-center justify-between gap-3 flex-wrap",
                                children: [n.jsxs("div", {
                                    className: "flex flex-col gap-0.5",
                                    children: [n.jsx("span", {
                                        className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]",
                                        children: "预计绑定"
                                    }), n.jsx("span", {
                                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                                        children: I ? "生成中..." : `已匹配 ${K.length}/${Zr.length} 个 SK，可用代理池 ${(G==null?void 0:G.proxy_pool_size)??0} 个`
                                    })]
                                }), n.jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [n.jsx(F, {
                                        type: "button",
                                        variant: "default",
                                        size: "sm",
                                        disabled: I || Zr.length === 0,
                                        onClick: jl,
                                        children: "刷新预绑定"
                                    }), n.jsx(F, {
                                        type: "button",
                                        variant: "ghost",
                                        size: "sm",
                                        disabled: H,
                                        onClick: Fn,
                                        children: H ? "测试中" : "测试全部 IP"
                                    })]
                                })]
                            }), L.run && L.active && n.jsx(Yk, {
                                compact: !0,
                                run: L.run,
                                stopping: L.stopping,
                                onStop: () => {
                                    Ri()
                                }
                            }), W && n.jsx("div", {
                                className: "font-mono text-[11px] text-[var(--ink-2)]",
                                children: W
                            }), n.jsx(ge, {
                                value: Y,
                                onChange: ee => V(ee.target.value),
                                placeholder: "搜索可替换 IP / 名称 / 已绑定账号"
                            }), n.jsx("div", {
                                className: "max-h-72 overflow-auto border border-[var(--rule)] rounded",
                                children: K.length === 0 ? n.jsx("div", {
                                    className: "px-2.5 py-3 text-[11px] text-[var(--ink-3)] font-mono",
                                    children: I ? "加载中..." : "暂无可用预绑定代理"
                                }) : n.jsx("table", {
                                    className: "w-full text-left font-mono text-[11px]",
                                    children: n.jsx("tbody", {
                                        children: K.map(ee => {
                                            const Ae = K.filter(Ve => Ve.proxy.id === ee.proxy.id).length,
                                                Xe = ee.proxy.bound_accounts ?? [];
                                            return n.jsxs("tr", {
                                                className: "border-b border-[var(--rule)] last:border-b-0 align-top",
                                                children: [n.jsxs("td", {
                                                    className: "px-2 py-2 text-[var(--ink-3)] whitespace-nowrap",
                                                    children: ["#", ee.index + 1]
                                                }), n.jsx("td", {
                                                    className: "px-2 py-2 min-w-[120px] text-[var(--ink-2)]",
                                                    children: cee(Zr[ee.index] ?? "")
                                                }), n.jsx("td", {
                                                    className: "px-2 py-2",
                                                    children: n.jsxs("div", {
                                                        className: "flex flex-col gap-1",
                                                        children: [n.jsx("span", {
                                                            className: "text-[var(--ink)] break-all",
                                                            children: ee.proxy.display_url
                                                        }), n.jsxs("span", {
                                                            className: "text-[var(--ink-3)]",
                                                            children: [hee(ee.proxy, Ae), ee.proxy.last_health_latency_ms === null ? "" : `，${ee.proxy.last_health_latency_ms}ms`]
                                                        }), Xe.length > 0 && n.jsxs("span", {
                                                            className: "text-[var(--ink-3)] break-all",
                                                            children: [Xe.slice(0, 3).map(Ve => `${Ve.name}(${Ve.status})`).join(" / "), Xe.length > 3 ? ` / +${Xe.length-3}` : ""]
                                                        })]
                                                    })
                                                }), n.jsx("td", {
                                                    className: "px-2 py-2 text-right whitespace-nowrap",
                                                    children: n.jsx(F, {
                                                        type: "button",
                                                        variant: "ghost",
                                                        size: "sm",
                                                        onClick: () => jo(ee.index),
                                                        children: "换一个"
                                                    })
                                                })]
                                            }, `${ee.index}-${ee.proxy.id}`)
                                        })
                                    })
                                })
                            })]
                        })]
                    })]
                }), ne === "api_key" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "账号名",
                        children: n.jsx(ge, {
                            value: le,
                            onChange: ee => Ue(ee.target.value),
                            placeholder: "account-openai-1"
                        })
                    }), n.jsx(te, {
                        label: "API Base URL",
                        children: n.jsx(ge, {
                            value: pe,
                            onChange: ee => ke(ee.target.value),
                            placeholder: hr
                        })
                    }), n.jsx(te, {
                        label: "API Key",
                        children: n.jsx(ge, {
                            type: "password",
                            value: wt,
                            onChange: ee => kt(ee.target.value),
                            placeholder: "sk-…"
                        })
                    }), n.jsx(te, {
                        label: "",
                        hint: "仅 OAuth 账号会补发 event_logging / session_init 并走 CC 指纹伪装；API-key 直连账号关闭此项也不影响当前透传路径。",
                        children: n.jsx(bt, {
                            label: "模拟客户端指纹",
                            checked: ht,
                            onChange: ee => zt(ee.target.checked)
                        })
                    }), n.jsx("div", {
                        className: "text-[11px] text-[var(--ink-3)]",
                        children: "校验/清洗/覆盖等高级选项在第 4 步策略页配置(已根据账号类型预填默认值)。"
                    })]
                }), (!xr || sr) && n.jsxs("div", {
                    className: `rounded border p-3 ${Wt?"border-[var(--err)] bg-[var(--err-weak)]":"border-[var(--rule)] bg-[var(--mute-bg)]"}`,
                    children: [n.jsx(bt, {
                        label: "若识别到相同账号，覆盖已有账号登录",
                        checked: Wt,
                        onChange: ee => {
                            Ls(), ee.target.checked || jt(!1), Ne(ee.target.checked)
                        }
                    }), n.jsxs("div", {
                        className: "mt-2 flex flex-col gap-1 text-[10px] leading-4 text-[var(--ink-3)]",
                        children: [n.jsxs("p", {
                            children: ["识别规则：", Ps.identity, "。"]
                        }), n.jsxs("p", {
                            children: ["命中自己的号时会", Ps.action, "；命中其他供应商已归档的号时会强制替换为新建账号。"]
                        }), n.jsxs("p", {
                            className: Wt ? "text-[var(--err)]" : "",
                            children: ["覆盖自己的号会保留账号 ID、归属和 7d / 30d 用量。强制替换他人已归档的号不会继承对方用量。", rt ? "出口代理会替换为当前选择。" : "覆盖自己的号时出口代理默认保持不变。", "在用的他人账号仍不能覆盖。"]
                        })]
                    })]
                }), Wt && (!xr || sr) && n.jsxs("div", {
                    className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-3",
                    children: [n.jsx(bt, {
                        label: "覆盖时替换出口代理 IP",
                        checked: rt,
                        onChange: ee => {
                            Ls(), jt(ee.target.checked)
                        }
                    }), n.jsx("p", {
                        className: "mt-2 text-[10px] leading-4 text-[var(--ink-3)]",
                        children: "勾选后使用本次上号所选的代理（选择“直连”会清除旧代理）；不勾选则保留重复账号当前绑定的代理。供应商仅能使用自身或管理员授予的代理。"
                    })]
                }), Et && n.jsx("div", {
                    className: "border border-[var(--err)] text-[var(--err)] px-2 py-1.5 text-[11px] rounded",
                    children: Et
                })]
            }), h === 3 && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 flex flex-col gap-4",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between gap-3",
                    children: [n.jsx("h2", {
                        className: "font-serif text-[18px] text-[var(--ink)]",
                        children: "策略模板"
                    }), n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                        children: o ? "默认模板会自动带入 · 可改选" : "默认模板会自动套用 · 下一步仍可调整"
                    })]
                }), n.jsxs("button", {
                    type: "button",
                    onClick: () => {
                        Xn(""), Yr({
                            ...Qr
                        }), En([]), Bt(ne === "api_key" ? VB : La)
                    },
                    className: `rounded-[5px] border px-3 py-3 text-left transition-colors ${Nt===""?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)] bg-[var(--surface)] hover:bg-[var(--mute-bg)]"}`,
                    children: [n.jsx("div", {
                        className: "text-[12px] font-medium text-[var(--ink)]",
                        children: "不使用模板"
                    }), n.jsx("div", {
                        className: "mt-1 text-[10px] text-[var(--ink-3)]",
                        children: "使用系统默认策略进入下一步。"
                    })]
                }), Tt.length === 0 ? n.jsx("div", {
                    className: "rounded-[5px] border border-dashed border-[var(--rule)] px-3 py-5 text-center text-[11px] text-[var(--ink-3)]",
                    children: "暂无已保存策略模板；可在“运营 → 策略模板”新增。"
                }) : n.jsx("div", {
                    className: "grid gap-2 sm:grid-cols-2",
                    children: Tt.map(ee => {
                        const Ae = ee.id === Nt,
                            Xe = CV(u, ee);
                        return n.jsxs("button", {
                            type: "button",
                            onClick: () => Dn(ee),
                            className: `rounded-[5px] border px-3 py-3 text-left transition-colors ${Ae?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)] bg-[var(--surface)] hover:bg-[var(--mute-bg)]"}`,
                            children: [n.jsxs("div", {
                                className: "flex items-center justify-between gap-2",
                                children: [n.jsxs("span", {
                                    className: "flex min-w-0 items-center gap-1.5",
                                    children: [n.jsx("span", {
                                        className: "truncate text-[12px] font-medium text-[var(--ink)]",
                                        children: ee.name
                                    }), ee.is_default && n.jsx(he, {
                                        tone: "accent",
                                        children: "默认"
                                    })]
                                }), Xe && n.jsx("span", {
                                    className: "font-mono text-[9px] uppercase text-[var(--ink-3)]",
                                    children: Xe.account_type
                                })]
                            }), ee.description && n.jsx("p", {
                                className: "mt-1 line-clamp-2 text-[10px] text-[var(--ink-2)]",
                                children: ee.description
                            }), Xe && n.jsxs("p", {
                                className: "mt-2 font-mono text-[9px] text-[var(--ink-3)]",
                                children: ["RPM ", Xe.max_rpm || "不限", " · TPM ", Xe.max_tpm || "不限", " · 并发 ", Xe.max_concurrent || "不限"]
                            }), n.jsxs("p", {
                                className: "mt-1 text-[9px] text-[var(--ink-3)]",
                                children: [ee.group_ids.length > 0 ? `${ee.group_ids.length} 个分组` : "共享池", u && " · 包含请求兼容参数"]
                            })]
                        }, ee.id)
                    })
                })]
            }), h === 4 && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 flex flex-col gap-4",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between",
                    children: [n.jsx("h2", {
                        className: "font-serif text-[18px] text-[var(--ink)]",
                        children: c3(u).heading
                    }), d && n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                        children: o ? "仅可调整 RPM、TPM、并发与最大会话" : "默认值已填充，如需调整可直接修改"
                    })]
                }), d ? n.jsx(hx, {
                    value: at,
                    onChange: Yr,
                    compact: !0,
                    backend: je,
                    provider: B,
                    vendorLimited: o
                }) : n.jsxs("p", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: ["账号策略按所选模板（或系统默认）自动带入", u && "；当前权限只能查看，不能修改限额"]
                }), !o && n.jsxs("div", {
                    className: "border-t border-[var(--rule)] pt-4",
                    children: [n.jsx("div", {
                        className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)] pb-3",
                        children: "账号选项 (校验 / 清洗 / 覆盖 / 事件)"
                    }), n.jsx(Pf, {
                        authKind: ne,
                        provider: B,
                        value: Yt,
                        onChange: Bt
                    })]
                }), ne === "oauth" && B === "anthropic" && n.jsx(te, {
                    label: Je ? "CC 伪装模板" : "CC 伪装模板 *",
                    hint: on.length === 0 ? "尚无可用模板。请先到「CC 伪装」页面从 HAR 导入一个 CC 2.1.132 模板。" : Je ? "Docker 推理请求现在也经过 CC 伪装重写。未绑定模板时账号可创建，但请求会失败，请尽快补绑。" : "可使用部署默认模板，也可固定选择某个具体模板；创建时会保存解析后的模板。",
                    children: n.jsxs(nt, {
                        value: cr,
                        onChange: ee => gr(ee.target.value),
                        children: [n.jsx("option", {
                            value: "",
                            disabled: !on.some(ee => ee.is_default),
                            children: see(on)
                        }), on.map(ee => n.jsx("option", {
                            value: ee.id,
                            children: gy(ee)
                        }, ee.id))]
                    })
                }), n.jsx(te, {
                    label: a ? "所属分组 *" : "所属分组（可选）",
                    hint: a ? "供应商账号至少需要绑定一个分组" : "不勾选即进入共享池；可勾选多个以同时归入多组",
                    children: n.jsx("div", {
                        className: "border border-[var(--rule)] rounded p-2 max-h-[180px] overflow-y-auto space-y-1 bg-[var(--bg)]",
                        children: s.length === 0 ? n.jsx("div", {
                            className: "text-[11px] text-[var(--ink-3)] px-1 py-1",
                            children: a ? "暂无可选分组，请联系管理员开放供应商可选分组。" : "暂无可选分组，账号将进入共享池。"
                        }) : s.map(ee => n.jsxs("label", {
                            className: "flex items-center gap-2 px-1 py-0.5 cursor-pointer hover:bg-[var(--rule-2)] rounded",
                            children: [n.jsx(bt, {
                                checked: Zt.includes(ee.id),
                                onChange: () => En(Ae => Ae.includes(ee.id) ? Ae.filter(Xe => Xe !== ee.id) : [...Ae, ee.id])
                            }), n.jsx("span", {
                                className: "text-[12px] text-[var(--ink)]",
                                children: ee.name
                            })]
                        }, ee.id))
                    })
                }), Et && n.jsx("div", {
                    className: "border border-[var(--err)] text-[var(--err)] px-2 py-1.5 text-[11px] rounded",
                    children: Et
                })]
            }), h === 5 && n.jsxs("div", {
                className: "border-t border-[var(--rule)] pt-4 flex flex-col gap-4",
                children: [n.jsx("h2", {
                    className: "font-serif text-[18px] text-[var(--ink)]",
                    children: "结果"
                }), Qt ? n.jsxs("div", {
                    className: "flex flex-col gap-3",
                    children: [n.jsxs("div", {
                        className: "flex items-start gap-3",
                        children: [n.jsx("span", {
                            "aria-hidden": !0,
                            className: "inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0",
                            style: {
                                background: Qt.ok > 0 ? "var(--ok)" : "var(--err)"
                            },
                            children: Qt.ok > 0 ? "✓" : "!"
                        }), n.jsxs("div", {
                            className: "flex flex-col gap-1",
                            children: [n.jsxs("span", {
                                className: "font-serif text-[16px] text-[var(--ink)]",
                                children: [lr, " 导入结果"]
                            }), n.jsxs("div", {
                                className: "font-mono text-[11px] text-[var(--ink-2)] flex flex-wrap gap-x-3 gap-y-1",
                                children: [n.jsxs("span", {
                                    children: ["总数：", Qt.total]
                                }), n.jsxs("span", {
                                    children: ["成功：", Qt.ok]
                                }), n.jsxs("span", {
                                    children: ["重复：", Qt.duplicate]
                                }), n.jsxs("span", {
                                    children: ["失败：", Qt.failed]
                                }), Qt.expires_at && n.jsxs("span", {
                                    children: ["到期：", new Date(Qt.expires_at).toLocaleString()]
                                })]
                            })]
                        })]
                    }), Et && n.jsx("div", {
                        className: "rounded border border-[var(--err)] bg-[var(--err-weak)] px-2.5 py-2 font-mono text-[11px] text-[var(--err)] break-all",
                        children: Et
                    }), n.jsx("div", {
                        className: "max-h-72 overflow-auto border border-[var(--rule)] rounded",
                        children: n.jsxs("table", {
                            className: "w-full text-left font-mono text-[11px]",
                            children: [n.jsx("thead", {
                                className: "sticky top-0 bg-[var(--mute-bg)] text-[var(--ink-3)]",
                                children: n.jsxs("tr", {
                                    children: [n.jsx("th", {
                                        className: "px-2 py-1.5",
                                        children: "Token"
                                    }), n.jsx("th", {
                                        className: "px-2 py-1.5",
                                        children: "状态"
                                    }), n.jsx("th", {
                                        className: "px-2 py-1.5",
                                        children: "账号 / 原因"
                                    })]
                                })
                            }), n.jsx("tbody", {
                                children: Qt.results.map(ee => {
                                    var Ae;
                                    return n.jsxs("tr", {
                                        className: "border-b border-[var(--rule)] last:border-b-0 align-top",
                                        children: [n.jsxs("td", {
                                            className: "px-2 py-2 text-[var(--ink-2)]",
                                            children: [n.jsxs("span", {
                                                className: "mr-1 text-[var(--ink-3)]",
                                                children: ["#", ee.index + 1]
                                            }), ee.token_hint]
                                        }), n.jsx("td", {
                                            className: "px-2 py-2",
                                            children: n.jsx(he, {
                                                tone: ee.ok ? "ok" : ee.duplicate ? "warn" : "err",
                                                children: ee.ok ? "已导入" : ee.duplicate ? "重复" : ee.status === "quota_blocked" ? "配额不足" : "失败"
                                            })
                                        }), n.jsxs("td", {
                                            className: `max-w-[300px] break-all px-2 py-2 ${ee.ok?"text-[var(--ink-2)]":"text-[var(--err)]"}`,
                                            children: [ee.ok ? ((Ae = ee.account) == null ? void 0 : Ae.name) ?? "导入成功" : ee.error ?? "导入失败", sr && ee.account && n.jsxs("div", {
                                                className: "text-[var(--ink-3)]",
                                                children: ["到期：", new Date(ee.account.expires_at).toLocaleString()]
                                            })]
                                        })]
                                    }, `${ee.index}-${ee.token_hint}`)
                                })
                            })]
                        })
                    })]
                }) : Xt ? n.jsxs("div", {
                    className: "flex flex-col gap-3",
                    children: [n.jsxs("div", {
                        className: "flex items-start gap-3",
                        children: [n.jsx("span", {
                            "aria-hidden": !0,
                            className: "inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0",
                            style: {
                                background: Nr != null && Nr.succeeded ? "var(--ok)" : "var(--err)"
                            },
                            children: Nr != null && Nr.succeeded ? "✓" : "!"
                        }), n.jsxs("div", {
                            className: "flex flex-col gap-1",
                            children: [n.jsx("span", {
                                className: "font-serif text-[16px] text-[var(--ink)]",
                                children: (Nr == null ? void 0 : Nr.title) ?? "SK 导入结果"
                            }), n.jsxs("div", {
                                className: "font-mono text-[11px] text-[var(--ink-2)] flex flex-wrap gap-x-3 gap-y-1",
                                children: [n.jsxs("span", {
                                    children: ["总数：", Xt.total]
                                }), n.jsxs("span", {
                                    children: ["成功：", Xt.ok]
                                }), !!Xt.overwritten && n.jsxs("span", {
                                    children: ["覆盖：", Xt.overwritten]
                                }), n.jsxs("span", {
                                    children: ["重复：", Xt.duplicate]
                                }), n.jsxs("span", {
                                    children: ["失败：", Xt.failed]
                                })]
                            }), !(Nr != null && Nr.succeeded) && !Et && n.jsx("span", {
                                className: "font-mono text-[11px] text-[var(--err)] break-all",
                                children: (Nr == null ? void 0 : Nr.firstError) ?? "没有成功导入的 SK"
                            })]
                        })]
                    }), Et && n.jsx("div", {
                        className: "rounded border border-[var(--err)] bg-[var(--err-weak)] px-2.5 py-2 font-mono text-[11px] text-[var(--err)] break-all",
                        children: Et
                    }), xn.length > 0 && n.jsxs("div", {
                        className: "flex flex-col gap-2",
                        children: [n.jsxs("div", {
                            className: "flex flex-wrap items-center gap-2 border-y border-[var(--rule)] py-2",
                            children: [n.jsxs(nt, {
                                "aria-label": "结果状态",
                                value: Tr,
                                onChange: ee => Qn(ee.target.value),
                                className: "w-full sm:w-[170px]",
                                children: [n.jsx("option", {
                                    value: "all",
                                    children: "全部结果状态"
                                }), aee.map(ee => n.jsx("option", {
                                    value: ee,
                                    children: df(ee)
                                }, ee))]
                            }), n.jsxs("span", {
                                className: "mr-auto font-mono text-[10px] text-[var(--ink-3)]",
                                children: ["显示 ", Ms.length, " 条 · 已选 ", Ur.size, " 条"]
                            }), n.jsx(F, {
                                type: "button",
                                variant: "default",
                                size: "sm",
                                disabled: Ar || Ur.size === 0,
                                onClick: () => Ht([...Ur]),
                                children: "重试所选"
                            }), n.jsx(F, {
                                type: "button",
                                variant: "primary",
                                size: "sm",
                                disabled: Ar || ps.length === 0,
                                onClick: () => Ht(ps.map(ee => ee.index)),
                                children: "一键重试"
                            })]
                        }), n.jsx("div", {
                            className: "max-h-64 overflow-auto border border-[var(--rule)] rounded",
                            children: n.jsxs("table", {
                                className: "w-full text-left font-mono text-[11px]",
                                children: [n.jsx("thead", {
                                    className: "sticky top-0 bg-[var(--mute-bg)] text-[var(--ink-3)]",
                                    children: n.jsxs("tr", {
                                        children: [n.jsx("th", {
                                            className: "w-9 px-2 py-1.5",
                                            children: n.jsx(bt, {
                                                "aria-label": "选择当前结果中的全部可重试项",
                                                checked: Si,
                                                onChange: ee => ya(ee.target.checked)
                                            })
                                        }), n.jsx("th", {
                                            className: "px-2 py-1.5",
                                            children: "Session Key"
                                        }), n.jsx("th", {
                                            className: "px-2 py-1.5",
                                            children: "状态"
                                        }), n.jsx("th", {
                                            className: "px-2 py-1.5",
                                            children: "结果 / 原因"
                                        }), n.jsx("th", {
                                            className: "px-2 py-1.5 text-right",
                                            children: "操作"
                                        })]
                                    })
                                }), n.jsx("tbody", {
                                    children: Ms.map(ee => {
                                        var Xe;
                                        const Ae = Iv(ee.status);
                                        return n.jsxs("tr", {
                                            className: "border-b border-[var(--rule)] last:border-b-0 align-top",
                                            children: [n.jsx("td", {
                                                className: "px-2 py-2",
                                                children: Ae && n.jsx(bt, {
                                                    "aria-label": `选择 ${ee.session_key_hint}`,
                                                    checked: Ur.has(ee.index),
                                                    onChange: Ve => In(ee.index, Ve.target.checked)
                                                })
                                            }), n.jsxs("td", {
                                                className: "px-2 py-2 text-[var(--ink-2)]",
                                                children: [n.jsxs("span", {
                                                    className: "mr-1 text-[var(--ink-3)]",
                                                    children: ["#", ee.index + 1]
                                                }), ee.session_key_hint]
                                            }), n.jsx("td", {
                                                className: "px-2 py-2",
                                                children: n.jsx(he, {
                                                    tone: Zj(ee.status),
                                                    children: df(ee.status)
                                                })
                                            }), n.jsx("td", {
                                                className: `max-w-[240px] break-all px-2 py-2 ${Ae?"text-[var(--err)]":"text-[var(--ink-2)]"}`,
                                                children: ee.ok ? `${((Xe=ee.account)==null?void 0:Xe.name)||"导入成功"}${ee.overwritten?"（已覆盖登录）":""}` : ee.error || df(ee.status)
                                            }), n.jsx("td", {
                                                className: "px-2 py-2 text-right whitespace-nowrap",
                                                children: ee.status === "duplicate" && ee.overwrite_allowed !== !1 ? n.jsx(F, {
                                                    type: "button",
                                                    variant: "primary",
                                                    size: "sm",
                                                    onClick: () => Ht([ee.index], !1, !0),
                                                    children: "替换登录"
                                                }) : Ae && n.jsxs("div", {
                                                    className: "flex justify-end gap-1",
                                                    children: [n.jsx(F, {
                                                        type: "button",
                                                        variant: "ghost",
                                                        size: "sm",
                                                        onClick: () => Ht([ee.index]),
                                                        children: "立即重试"
                                                    }), n.jsx(F, {
                                                        type: "button",
                                                        variant: "ghost",
                                                        size: "sm",
                                                        onClick: () => Ht([ee.index], !0),
                                                        children: "换 IP 重试"
                                                    })]
                                                })
                                            })]
                                        }, `${ee.index}-${ee.session_key_hint}`)
                                    })
                                })]
                            })
                        })]
                    })]
                }) : kr ? n.jsxs("div", {
                    className: "flex items-start gap-3",
                    children: [n.jsx("span", {
                        "aria-hidden": !0,
                        className: "inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0",
                        style: {
                            background: "var(--ok)"
                        },
                        children: "✓"
                    }), n.jsxs("div", {
                        className: "flex flex-col gap-1",
                        children: [n.jsx("span", {
                            className: "font-serif text-[16px] text-[var(--ink)]",
                            children: kr.overwritten ? "账号登录已覆盖" : "账号创建成功"
                        }), n.jsxs("div", {
                            className: "font-mono text-[11px] text-[var(--ink-2)] flex flex-col gap-0.5",
                            children: [kr.restored_from_archive && n.jsx("span", {
                                children: "状态：已从归档恢复"
                            }), kr.name && n.jsxs("span", {
                                children: ["名称：", kr.name]
                            }), kr.email && n.jsxs("span", {
                                children: ["邮箱：", kr.email]
                            }), n.jsxs("span", {
                                children: ["ID：", kr.account_id]
                            }), kr.account_uuid && n.jsxs("span", {
                                children: ["UUID：", kr.account_uuid]
                            })]
                        })]
                    })]
                }) : n.jsxs("div", {
                    className: "flex items-start gap-3",
                    children: [n.jsx("span", {
                        "aria-hidden": !0,
                        className: "inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--bg)] text-[14px] shrink-0",
                        style: {
                            background: "var(--err)"
                        },
                        children: "!"
                    }), n.jsxs("div", {
                        className: "flex flex-col gap-1",
                        children: [n.jsx("span", {
                            className: "font-serif text-[16px] text-[var(--ink)]",
                            children: "创建失败"
                        }), n.jsx("span", {
                            className: "font-mono text-[11px] text-[var(--ink-2)]",
                            children: Et || "未知错误"
                        })]
                    })]
                })]
            })]
        }), n.jsx(ir, {
            open: !!Jt,
            onClose: () => {
                Ar || (er(null), pt(!1))
            },
            title: Be ? (Jt == null ? void 0 : Jt.length) === 1 ? "替换重复账号登录" : `批量替换重复账号登录 · ${(Jt==null?void 0:Jt.length)??0}` : (Jt == null ? void 0 : Jt.length) === 1 ? "重试账号导入" : `批量重试账号导入 · ${(Jt==null?void 0:Jt.length)??0}`,
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    type: "button",
                    variant: "ghost",
                    size: "sm",
                    disabled: Ar,
                    onClick: () => {
                        er(null), pt(!1)
                    },
                    children: "取消"
                }), n.jsx(F, {
                    type: "button",
                    variant: "primary",
                    size: "sm",
                    disabled: Ar,
                    onClick: () => void Rs(),
                    children: Ar ? "处理中…" : Be ? "确认替换登录" : "确认重试"
                })]
            }),
            children: n.jsxs("div", {
                className: "flex flex-col gap-4",
                children: [n.jsx("p", {
                    className: "text-[12px] leading-5 text-[var(--ink-2)]",
                    children: Be ? `将直接替换 ${(Jt==null?void 0:Jt.length)??0} 条重复账号的登录凭据，无需进入原账号详情页。` : `仅重新提交选中的 ${(Jt==null?void 0:Jt.length)??0} 条失败记录，成功和重复记录不会再次导入。`
                }), Be && n.jsx("div", {
                    className: "rounded border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[11px] leading-5 text-[var(--ink-2)]",
                    children: Rt ? "本次会自动选择另一条代理 IP 并覆盖绑定；代理权限和容量仍由服务端校验。" : "本次保留原账号的出口代理 IP。"
                }), n.jsxs("div", {
                    className: "rounded border border-[var(--rule)] bg-[var(--mute-bg)] p-3",
                    children: [n.jsx(bt, {
                        label: Be ? "覆盖时替换出口代理 IP" : "是否换绑代理 IP",
                        checked: Rt,
                        onChange: ee => pn(ee.target.checked)
                    }), n.jsx("p", {
                        className: "mt-2 text-[10px] leading-4 text-[var(--ink-3)]",
                        children: Be ? "勾选后自动选择另一条可用代理 IP 并替换旧绑定；未勾选则保留原账号代理。" : "勾选后改用自动代理，并逐条排除上次使用的代理 IP；未勾选则继续使用原绑定。"
                    })]
                })]
            })
        })]
    })
}
