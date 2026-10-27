function Dee() {
    var Yd, Xd, Qd, Sc, kc;
    const e = Or(U => U.user),
        t = yl(e),
        r = si(e),
        s = m4(e),
        i = s && p4(e),
        a = Eu(e),
        o = Mk(e),
        u = o.canEditOwner || a,
        d = !t && fy(e) && !o.groupSelectionRequired,
        [h, m] = p.useState([]),
        [x, g] = p.useState([]),
        [B, _] = p.useState([]),
        b = JSON.stringify([e == null ? void 0 : e.id, e == null ? void 0 : e.role, e == null ? void 0 : e.vendor_role, e == null ? void 0 : e.parent_vendor_id]),
        [y, j] = p.useState(null),
        [k, D] = p.useState(null),
        O = (y == null ? void 0 : y.scope) === b ? y.value : null,
        N = (k == null ? void 0 : k.scope) === b && k.loading,
        S = (k == null ? void 0 : k.scope) === b ? k.error : null,
        [E, M] = p.useState(null),
        A = E ? E.can_view_pool_accounts === !0 : K9(e),
        [z, G] = p.useState(null),
        [R, K] = p.useState(!1),
        [P, I] = p.useState(null),
        [$, Y] = p.useState({
            page: 1,
            page_size: Xp,
            total_rows: 0,
            total_pages: 1,
            from: 0,
            to: 0
        }),
        [V, W] = p.useState("upstream"),
        [X, L] = p.useState(""),
        [H, re] = p.useState(""),
        [ue, ye] = p.useState(""),
        Me = p.useDeferredValue(X.trim()),
        [Re, We] = p.useState(""),
        [_e, Te] = p.useState(""),
        [De, Z] = p.useState("all"),
        [le, Ue] = p.useState("all"),
        [Ze, $e] = p.useState("all"),
        [Qe, Ct] = p.useState(See),
        [ve, dt] = p.useState(kee),
        [Ut, ct] = p.useState({
            key: "today_cost",
            direction: "desc"
        }),
        [mt, q] = p.useState(1),
        [pe, ke] = p.useState(Xp),
        [wt, kt] = p.useState(() => new Set),
        [it, Cn] = p.useState(null),
        [xt, Hr] = p.useState(!1),
        [ht, zt] = p.useState(null);
    p.useEffect(() => zt(null), [e == null ? void 0 : e.id]);
    const [Wt, Ne] = p.useState(!1), [rt, jt] = p.useState(!1), [Yt, Bt] = p.useState(!1), [at, Yr] = p.useState({
        ...Qr
    }), [Tt, mr] = p.useState(!1), [Nt, Xn] = p.useState(xy), [Fr, on] = p.useState(!0), [br, cr] = p.useState("append"), [gr, Zt] = p.useState(""), [En, Ar] = p.useState(La), [vr, kr] = p.useState("oauth"), [mn, Xt] = p.useState("native"), [Cr, Qt] = p.useState("anthropic"), [se, st] = p.useState(!1), [yt, pr] = p.useState([]), [os, Tr] = p.useState(""), [Qn, Ur] = p.useState(!1), [zr, Jt] = p.useState(""), [er, Rt] = p.useState(!1), [pn, Be] = p.useState(null), [pt, Et] = p.useState(!1), [gt, ne] = p.useState(null), [je, Je] = p.useState(null), [tr, sr] = p.useState(!1), [xr, lr] = p.useState(!1), [Zn, Ps] = p.useState(!1), [di, wn] = p.useState(null);
    p.useEffect(() => {
        !d && typeof window < "u" && window.localStorage.setItem(i6, Qe)
    }, [d, Qe]), p.useEffect(() => {
        !d && typeof window < "u" && window.localStorage.setItem(a6, JSON.stringify({
            version: 2,
            columns: ve
        }))
    }, [d, ve]);
    const Zr = d && De === "fable_available" ? "all" : De,
        Pr = p.useMemo(() => d && (!Ut || !l6.includes(Ut.key)) ? {
            key: "name",
            direction: "asc"
        } : Ut, [d, Ut]),
        Nr = p.useMemo(() => {
            if (d) return "/admin/oauth-accounts";
            const U = new URLSearchParams("page_mode=1");
            return U.set("page", String(mt)), U.set("page_size", String(pe)), Me && U.set("query", Me), H && U.set("created_from", H), ue && U.set("created_to", ue), Re && U.set("group", Re), u && _e && U.set("owner", _e), U.set("status", Zr), U.set("recovery_window", le), U.set("fable_recovery_window", Ze), U.set("sort", (Pr == null ? void 0 : Pr.key) ?? "today_cost"), U.set("direction", (Pr == null ? void 0 : Pr.direction) ?? "desc"), `/admin/oauth-accounts?${U.toString()}`
        }, [u, Me, H, ue, Pr, Zr, Ze, Re, d, _e, mt, pe, le]),
        xn = p.useRef(0),
        Ms = p.useRef({}),
        ps = p.useRef(!1),
        Si = p.useRef(0),
        Zi = p.useCallback(async (U, be = {}) => {
            if (ps.current) return;
            const qe = ++xn.current,
                lt = U.map(Vt => Vt.id);
            if (lt.length === 0 || d) {
                lr(!1);
                return
            }
            lr(!0);
            try {
                const Vt = await Q(`/admin/oauth-accounts/usage-windows?ids=${encodeURIComponent(lt.join(","))}`);
                if (qe !== xn.current) return;
                Ms.current = {
                    ...Ms.current,
                    ...Vt.usage_windows ?? {}
                }, m(Bs => Bs.map(rn => {
                    var Ka;
                    const Ca = (Ka = Vt.usage_windows) == null ? void 0 : Ka[rn.id];
                    return Ca ? {
                        ...rn,
                        usage_windows: Ca
                    } : rn
                }))
            } catch (Vt) {
                qe === xn.current && be.showError && wn(Vt instanceof Error ? Vt.message : "Failed to load account usage windows")
            } finally {
                qe === xn.current && lr(!1)
            }
        }, [d]),
        xs = p.useCallback(async () => {
            const U = Date.now();
            if (!(d || !Bee({
                    pending: ps.current,
                    lastStartedAt: Si.current,
                    now: U
                }))) {
                ps.current = !0, Si.current = U, ++xn.current, lr(!1), Ps(!0), wn(null);
                try {
                    const be = await Q("/admin/oauth-accounts/usage-windows/all");
                    Ms.current = be.usage_windows ?? {}, m(qe => qe.map(lt => {
                        const Vt = Ms.current[lt.id];
                        return Vt ? {
                            ...lt,
                            usage_windows: Vt
                        } : lt
                    }))
                } catch (be) {
                    wn(be instanceof Error ? be.message : "Failed to load all account usage windows")
                } finally {
                    ps.current = !1, Ps(!1)
                }
            }
        }, [d]),
        Ls = p.useRef(0),
        _a = p.useCallback(async () => {
            const U = ++Ls.current;
            if (!d) {
                D({
                    scope: b,
                    loading: !0,
                    error: null
                });
                try {
                    const be = await Q("/admin/oauth-accounts/today-summary");
                    if (U !== Ls.current) return;
                    j({
                        scope: b,
                        value: be
                    }), D({
                        scope: b,
                        loading: !1,
                        error: null
                    })
                } catch (be) {
                    if (U !== Ls.current) return;
                    D({
                        scope: b,
                        loading: !1,
                        error: be instanceof Error ? be.message : "额度统计加载失败"
                    })
                }
            }
        }, [d, b]),
        ea = p.useRef(0),
        ki = p.useCallback(async () => {
            if (d) return;
            const U = ++ea.current,
                [be, , qe, lt] = await Promise.all([Q("/admin/groups").catch(() => ({
                    items: []
                })), _a(), u ? Q("/admin/vendors").catch(() => ({
                    items: []
                })) : Promise.resolve({
                    items: []
                }), r ? Q("/admin/oauth-accounts/pool-summary").catch(() => null) : Promise.resolve(null)]);
            U === ea.current && (g(be.items ?? []), _(a && e ? [{
                id: e.id,
                username: `${e.username}（我）`,
                email: e.email,
                status: e.status,
                vendor_role: e.vendor_role ?? "admin",
                parent_vendor_name: null
            }, ...qe.items ?? []] : qe.items ?? []), M(lt))
        }, [u, d, r, a, e, _a]),
        gs = p.useRef(0),
        ta = p.useCallback(async () => {
            if (d) return;
            const U = ++gs.current;
            try {
                const be = await Q("/admin/oauth-accounts/effective-capacity");
                if (U !== gs.current) return;
                G(be), K(!1)
            } catch {
                if (U !== gs.current) return;
                K(!0)
            }
        }, [d]);
    p.useEffect(() => {
        if (d) return;
        ta();
        const U = window.setInterval(() => {
            document.visibilityState === "visible" && ta()
        }, Eee);
        return () => window.clearInterval(U)
    }, [d, ta]);
    const Vs = p.useRef(0),
        Gt = p.useCallback(async (U = {}) => {
            const be = ++Vs.current;
            ++xn.current, lr(!1), U.silent || sr(!0), wn(null);
            try {
                const qe = await Q(Nr);
                if (be !== Vs.current) return;
                if (jk(qe) && yd(), m((qe.accounts ?? []).map(lt => {
                        const Vt = Ms.current[lt.id];
                        return Vt ? {
                            ...lt,
                            usage_windows: Vt
                        } : lt
                    })), I(qe.summary ?? null), qe.pagination) {
                    const lt = qe.pagination.page;
                    Y(qe.pagination), q(Vt => Vt === lt ? Vt : lt)
                }
            } catch (qe) {
                be === Vs.current && wn(qe instanceof Error ? qe.message : "Failed to load accounts")
            } finally {
                be === Vs.current && sr(!1)
            }
        }, [Nr]);
    p.useEffect(() => {
        Gt()
    }, [Gt]), p.useEffect(() => {
        ki()
    }, [ki]), p.useEffect(() => {}, [Gt]), p.useEffect(() => {
        if (!gt || !["queued", "running"].includes(gt.status)) return;
        let U = !1;
        const be = async () => {
            try {
                const lt = await Q(`/admin/oauth-accounts/bulk-refresh/${gt.id}`);
                if (U) return;
                ne(lt), ["queued", "running"].includes(lt.status) || await Gt({
                    silent: !0
                })
            } catch (lt) {
                U || wn(lt instanceof Error ? lt.message : "Failed to load bulk refresh progress")
            }
        };
        be();
        const qe = window.setInterval(() => void be(), 1500);
        return () => {
            U = !0, window.clearInterval(qe)
        }
    }, [gt == null ? void 0 : gt.id, gt == null ? void 0 : gt.status, Gt]), p.useEffect(() => {
        if (!je || !["queued", "running"].includes(je.status)) return;
        let U = !1;
        const be = async () => {
            try {
                const lt = await Q(`/admin/oauth-accounts/bulk-inference-backend/${je.id}`);
                if (U) return;
                Je(lt), ["queued", "running"].includes(lt.status) || await Gt({
                    silent: !0
                })
            } catch (lt) {
                U || wn(lt instanceof Error ? lt.message : "Failed to load backend switch progress")
            }
        };
        be();
        const qe = window.setInterval(() => void be(), 1500);
        return () => {
            U = !0, window.clearInterval(qe)
        }
    }, [je == null ? void 0 : je.id, je == null ? void 0 : je.status, Gt]), p.useEffect(() => {
        kt(U => {
            if (U.size === 0) return U;
            const be = new Set(h.map(lt => lt.id)),
                qe = new Set([...U].filter(lt => be.has(lt)));
            return qe.size === U.size ? U : qe
        })
    }, [h]);
    const Dn = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.rpm) ?? 0)
        }, 0), [h]),
        Ni = !d && P ? P.rpm : Dn,
        hi = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.daily_cost) ?? 0)
        }, 0), [h]),
        Mi = fV(O == null ? void 0 : O.total_cost, (P == null ? void 0 : P.daily_cost) ?? hi),
        ar = p.useMemo(() => h.reduce((U, be) => {
            var qe;
            return U + (((qe = be.stats) == null ? void 0 : qe.concurrent) ?? 0)
        }, 0), [h]),
        ce = !d && P ? P.concurrent : ar,
        Ot = !d && P ? P.available_accounts : h.filter(U => {
            var be;
            return U.status === "active" && !((be = U.stats) != null && be.cooldown)
        }).length,
        Ft = !d && P ? P.cooldown_accounts : h.filter(U => {
            var be;
            return (be = U.stats) == null ? void 0 : be.cooldown
        }).length,
        Ht = !d && P ? P.total_rows : h.length,
        In = V === "upstream" ? O == null ? void 0 : O.cache_hit_rate_upstream : O == null ? void 0 : O.cache_hit_rate_client,
        ya = typeof In == "number" ? `${(In*100).toFixed(1)}%` : "—",
        Rs = V === "upstream" ? "今日 · 上游" : "今日 · 计费",
        jn = p.useMemo(() => {
            const U = rn => typeof rn == "number" && Number.isFinite(rn) ? `${rn.toFixed(2)} 个` : "--";
            if (!z) return {
                fable: R ? "--" : "—",
                nonFable: R ? "--" : "—",
                hint: R ? "读取失败" : "剩余额度折合",
                tone: R ? "err" : void 0,
                title: void 0
            };
            const be = z.quota_detail_failures > 0,
                qe = z.missing_quota_accounts,
                lt = [];
            z.effective_fable_accounts === null ? lt.push("额度读取全部失败") : be ? lt.push(`部分数据 · ${z.quota_detail_failures} 失败`) : lt.push("剩余额度折合"), qe > 0 && lt.push(`${qe} 无额度数据`);
            const Vt = new Date(z.collected_at),
                Bs = [`可用账号 ${z.eligible_accounts} · 参与统计 ${z.counted_accounts}`, `读取失败 ${z.quota_detail_failures} · 无额度数据(按满额计) ${qe}`, Number.isNaN(Vt.getTime()) ? null : `采集于 ${Vt.toLocaleString()}`, z.oldest_utilization_updated_at ? `最旧额度更新 ${new Date(z.oldest_utilization_updated_at).toLocaleString()}` : null].filter(rn => !!rn);
            return {
                fable: U(z.effective_fable_accounts),
                nonFable: U(z.effective_non_fable_accounts),
                hint: lt.join(" · "),
                tone: z.effective_fable_accounts === null || be ? "warn" : void 0,
                title: Bs.join(`
`)
            }
        }, [z, R]),
        fi = p.useMemo(() => d ? uV(h, {
            query: X,
            statusFilter: Zr,
            recoveryWindow: le,
            fableRecoveryWindow: Ze
        }) : h, [h, X, Zr, le, Ze, d]),
        Li = p.useMemo(() => d ? pV(fi, Pr) : fi, [Pr, d, fi]),
        jl = p.useMemo(() => vV(Li, mt, pe), [Li, mt, pe]),
        Fn = d ? jl : {
            page: $.page,
            pageSize: $.page_size,
            totalRows: $.total_rows,
            totalPages: $.total_pages,
            from: $.from,
            to: $.to
        },
        Ri = d ? Li : h,
        [jo, cs] = p.useState(0),
        hr = W4(Ri.map(U => U.id), u ? _e : "", !d, jo),
        ur = p.useMemo(() => h.filter(U => U.can_manage !== !1 && wt.has(U.id)), [h, wt]),
        ra = Ri.filter(U => U.can_manage !== !1),
        jc = ra.length > 0 && ra.every(U => wt.has(U.id));

    function vs() {
        q(1)
    }

    function Ei(U) {
        d || (Cn(U), Hr(!0))
    }

    function ee() {
        Hr(!1)
    }

    function Ae(U, be) {
        var qe;
        be && ((qe = h.find(lt => lt.id === U)) == null ? void 0 : qe.can_manage) === !1 || kt(lt => {
            const Vt = new Set(lt);
            return be ? Vt.add(U) : Vt.delete(U), Vt
        })
    }

    function Xe(U) {
        kt(be => {
            const qe = new Set(be);
            for (const lt of ra) U ? qe.add(lt.id) : qe.delete(lt.id);
            return qe
        })
    }

    function Ve(U, be) {
        dj.includes(U) || dt(qe => {
            const lt = be ? [...qe, U] : qe.filter(Vt => Vt !== U);
            return hj(lt)
        })
    }

    function nn(U) {
        vs(), ct(be => !be || be.key !== U ? {
            key: U,
            direction: "desc"
        } : {
            key: U,
            direction: be.direction === "desc" ? "asc" : "desc"
        })
    }

    function en(U) {
        const be = Number(U);
        ke(uj.includes(be) ? be : Xp), vs()
    }

    function qt(U, be) {
        const qe = (Pr == null ? void 0 : Pr.key) === U;
        return n.jsxs("button", {
            type: "button",
            onClick: lt => {
                lt.stopPropagation(), nn(U)
            },
            className: `inline-flex items-center gap-1 bg-transparent border-0 p-0 font-mono text-[10px] uppercase tracking-wider ${qe?"text-[var(--ink)]":"text-[var(--ink-3)] hover:text-[var(--ink)]"}`,
            children: [be, n.jsx("span", {
                className: "text-[9px]",
                children: qe ? (Pr == null ? void 0 : Pr.direction) === "desc" ? "↓" : "↑" : "↕"
            })]
        })
    }
    async function $n() {
        if (!(er || Ed(Nt))) {
            Rt(!0), Zt("");
            try {
                await Q("/admin/oauth-accounts/bulk-system-rewrite", {
                    method: "POST",
                    body: JSON.stringify({
                        account_ids: ur.map(U => U.id),
                        mode: br,
                        enabled: Fr,
                        rules: Nt
                    })
                }), mr(!1), kt(new Set), await Gt()
            } catch (U) {
                Zt(U instanceof Error ? U.message : "保存失败")
            } finally {
                Rt(!1)
            }
        }
    }

    function mi() {
        if (ur.length === 0) return;
        if (aV(ur)) {
            At.alert("OAuth 账号和 API Key 账号的默认策略不同。请按账号类型分开选择后再统一覆盖策略。", {
                title: "不能混合覆盖"
            });
            return
        }
        if (jV(ur)) {
            At.alert("Native 与 Docker 账号的会话和代理策略不同。请按推理后端分开选择后再统一覆盖策略。", {
                title: "不能混合覆盖"
            });
            return
        }
        const U = ur[0],
            be = U.auth_kind === "api_key" ? "api_key" : "oauth";
        kr(be), Xt(Gi(U.inference_backend)), Qt(U.provider), Yr(xee(U)), Ar(Nee(be, U.options)), st(!1);
        const qe = Array.isArray(U.group_ids) && U.group_ids.length > 0 ? U.group_ids : U.group_id ? [U.group_id] : [];
        pr(qe), Tr(""), Bt(!0)
    }
    async function qa() {
        if (!(ur.length === 0 || er)) {
            if (se) {
                const U = _V(e, yt);
                if (U) {
                    Tr(U);
                    return
                }
            }
            Rt(!0), Tr("");
            try {
                const U = gee(at, En, se, yt, {
                    vendorLimited: r
                });
                await Q("/admin/oauth-accounts/bulk-update", {
                    method: "POST",
                    body: JSON.stringify({
                        account_ids: ur.map(be => be.id),
                        updates: U
                    })
                }), Bt(!1), kt(new Set), await Gt()
            } catch (U) {
                UB(U) && (yd(), Bt(!1)), wn(U instanceof Error ? U.message : "Failed to bulk update accounts")
            } finally {
                Rt(!1)
            }
        }
    }
    async function tn() {
        if (!(!o.canEditOwner || ur.length === 0 || er || zr === Bf)) {
            Rt(!0), wn(null);
            try {
                await Q("/admin/oauth-accounts/bulk-assign-owner", {
                    method: "POST",
                    body: JSON.stringify({
                        account_ids: ur.map(U => U.id),
                        owner_user_id: zr || null
                    })
                }), Ur(!1), kt(new Set), await Gt()
            } catch (U) {
                wn(U instanceof Error ? U.message : "Failed to assign account owner")
            } finally {
                Rt(!1)
            }
        }
    }

    function na() {
        !o.canEditOwner || ur.length === 0 || (Jt(lV(ur)), Ur(!0))
    }

    function Jd() {
        ur.length === 0 || er || Be(ur.map(({
            id: U,
            name: be,
            status: qe
        }) => ({
            id: U,
            name: be,
            status: qe
        })))
    }
    async function Tu(U) {
        if (!(!(pn != null && pn.length) || er)) {
            Rt(!0);
            try {
                await VF(Q, {
                    mode: "bulk",
                    ids: pn.map(be => be.id)
                }, U), Be(null), kt(new Set), await Gt()
            } finally {
                Rt(!1)
            }
        }
    }
    async function Wf() {
        if (!(ur.length === 0 || er)) {
            if (ur.some(U => (U.auth_kind ?? "oauth") === "api_key")) {
                await At.alert("批量 Refresh 仅支持 OAuth 账号。请取消选择 API Key 账号后重试。", {
                    title: "不能 Refresh API Key"
                });
                return
            }
            if (ur.some(U => U.oauth_credential_kind === "long_lived_access" || U.oauth_credential_kind === "session_access")) {
                await At.alert("OAT / SI 不支持批量刷新。SI 可在账号详情单独尝试续期；OAT 请重新授权或导入新的凭证。", {
                    title: "不能刷新访问凭证"
                });
                return
            }
            Et(!0)
        }
    }
    async function Jf({
        force: U,
        includeDisabled: be
    }) {
        if (!(ur.length === 0 || er)) {
            Rt(!0), wn(null);
            try {
                const qe = await Q("/admin/oauth-accounts/bulk-refresh", {
                    method: "POST",
                    body: JSON.stringify({
                        account_ids: ur.map(Vt => Vt.id),
                        include_disabled: be,
                        force: U
                    })
                });
                Et(!1);
                const lt = await Q(`/admin/oauth-accounts/bulk-refresh/${qe.run_id}`);
                ne(lt), kt(new Set)
            } catch (qe) {
                wn(qe instanceof Error ? qe.message : "Failed to start bulk refresh")
            } finally {
                Rt(!1)
            }
        }
    }
    async function So(U) {
        var Bs;
        if (ur.length === 0 || er || je !== null) return;
        if (ur.some(rn => rn.provider === "openai")) {
            await At.alert("所选账号包含 OpenAI 类型账号，请去除后再操作。", {
                title: "不支持 OpenAI 账号"
            });
            return
        }
        const be = ur.filter(rn => Gi(rn.inference_backend) === U ? !0 : U !== "docker" ? !1 : (rn.auth_kind ?? "oauth") === "api_key" ? !0 : !Number.isInteger(rn.max_sessions) || rn.max_sessions < 1 || rn.max_sessions > 99).length,
            qe = Cd(U),
            lt = U === "docker" ? `· 网关会为这些账号启动 claude-inject 容器
· 当前出口代理将被清空，需重新选择 docker 代理
· max_sessions 将作为容器会话数上限` : `· 这些账号的 claude-inject 容器将被移除
· 已绑定的机器码与 docker 出口代理将被清空`;
        if (await At.confirm(`将选中的 ${ur.length} 个账号切换到 ${qe} 运行时？

${lt}

服务端并发度为 10，容器实际收敛滞后一个 reconcile 周期。` + (be > 0 ? `
其中 ${be} 个不适用，将被跳过。` : ""), {
                title: `切换到 ${qe} 运行时`,
                okLabel: "开始切换",
                danger: U === "native"
            })) {
            Rt(!0), wn(null);
            try {
                const rn = await Q("/admin/oauth-accounts/bulk-inference-backend", {
                        method: "POST",
                        body: JSON.stringify({
                            account_ids: ur.map(Ka => Ka.id),
                            target_backend: U
                        })
                    }),
                    Ca = await Q(`/admin/oauth-accounts/bulk-inference-backend/${rn.run_id}`);
                Je(Ca), kt(new Set)
            } catch (rn) {
                const Ca = rn instanceof Ia && rn.status === 409 ? (Bs = rn.detail) == null ? void 0 : Bs.active_run_id : void 0;
                if (Ca) try {
                    const Ka = await Q(`/admin/oauth-accounts/bulk-inference-backend/${Ca}`);
                    Je(Ka), Rt(!1);
                    return
                } catch {}
                wn(rn instanceof Error ? rn.message : "Failed to start backend switch")
            } finally {
                Rt(!1)
            }
        }
    }
    const Sl = [{
            key: "select",
            header: n.jsx(bt, {
                checked: jc,
                onChange: U => Xe(U.target.checked),
                onClick: U => U.stopPropagation(),
                "aria-label": "选择当前页"
            }),
            className: "relative w-[38px]",
            render: U => n.jsxs(n.Fragment, {
                children: [n.jsx(u3, {
                    provider: U.provider
                }), Gi(U.inference_backend) === "docker" && n.jsx(d3, {}), n.jsx(bt, {
                    checked: U.can_manage !== !1 && wt.has(U.id),
                    disabled: U.can_manage === !1,
                    onChange: be => Ae(U.id, be.target.checked),
                    onClick: be => be.stopPropagation(),
                    "aria-label": `选择 ${U.name}`
                })]
            })
        }, {
            key: "name",
            header: qt("name", "账号"),
            render: U => n.jsxs("div", {
                className: "flex items-center gap-2 min-w-0",
                children: [n.jsx(XB, {
                    name: U.name,
                    type: U.account_type
                }), n.jsxs("div", {
                    className: "flex flex-col min-w-0",
                    children: [n.jsx("span", {
                        className: "font-medium text-[13px] text-[var(--ink)] truncate",
                        children: U.name
                    }), n.jsx("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)] truncate",
                        children: U.email || `${U.account_type??"-"}${U.weight!=null?` · w${U.weight}`:""}`
                    })]
                })]
            })
        }, {
            key: "group",
            header: "分组",
            className: "whitespace-nowrap",
            style: {
                minWidth: "120px"
            },
            render: U => {
                const be = Array.isArray(U.group_ids) && U.group_ids.length > 0 ? U.group_ids : U.group_id ? [U.group_id] : [];
                return be.length === 0 ? n.jsx(Su, {
                    id: null,
                    name: null
                }) : n.jsx("span", {
                    className: "inline-flex flex-wrap gap-1",
                    children: be.map((qe, lt) => {
                        const Vt = x.find(Bs => Bs.id === qe);
                        return n.jsx(Su, {
                            id: qe,
                            name: (Vt == null ? void 0 : Vt.name) ?? null,
                            color: (Vt == null ? void 0 : Vt.color) ?? null
                        }, lt)
                    })
                })
            }
        }, ...u ? [{
            key: "owner",
            header: "归属",
            className: "whitespace-nowrap",
            render: U => {
                const be = U.owner_user_id ? B.find(qe => qe.id === U.owner_user_id) : null;
                return U.owner_user_id ? n.jsx("span", {
                    className: "text-[11px] text-[var(--ink-2)]",
                    children: (be == null ? void 0 : be.username) ?? U.owner_user_id
                }) : n.jsx(he, {
                    tone: "mute",
                    children: "平台"
                })
            }
        }] : [], {
            key: "status",
            header: qt("status", "状态"),
            render: U => {
                const be = U.provider !== "openai" && U.auth_kind !== "api_key" ? hd(U.subscription_info) : ux(U.account_type);
                return n.jsxs("div", {
                    className: "flex items-center gap-1",
                    children: [n.jsx(he, {
                        tone: eS(U.status),
                        children: tS(U.status)
                    }), ["token_error", "revoked", "identity_verification_required"].includes(U.health_status) && n.jsx(he, {
                        tone: "err",
                        children: rS(U.health_status)
                    }), n.jsx(he, {
                        tone: Gi(U.inference_backend) === "docker" ? "info" : "mute",
                        children: Cd(U.inference_backend)
                    }), be && n.jsx(he, {
                        tone: "mute",
                        children: be
                    }), U.status === "active" && U.stats.cooldown && n.jsx(he, {
                        tone: "warn",
                        children: "冷却"
                    }), o6(U)]
                })
            }
        }, {
            key: "rpm",
            header: qt("rpm", "RPM"),
            render: U => {
                const be = U.stats.rpm ?? 0,
                    qe = U.max_rpm ?? 0,
                    lt = qe > 0 && be >= qe ? "err" : qe > 0 && be / qe >= .8 ? "warn" : "ok";
                return n.jsxs("span", {
                    className: "inline-flex items-center gap-1.5",
                    children: [n.jsx("span", {
                        className: "w-1.5 h-1.5 rounded-full shrink-0",
                        style: {
                            background: `var(--${lt})`
                        }
                    }), n.jsx("span", {
                        className: "font-mono tabular-nums text-[12px] text-[var(--ink)]",
                        children: be.toLocaleString()
                    }), qe > 0 && n.jsxs("span", {
                        className: "font-mono tabular-nums text-[10px] text-[var(--ink-3)]",
                        children: ["/", qe]
                    })]
                })
            }
        }, {
            key: "concurrent",
            header: qt("concurrent", "并发"),
            render: U => {
                const be = U.stats.concurrent ?? 0,
                    qe = U.max_concurrent ?? 0,
                    lt = qe > 0 && be >= qe ? "err" : qe > 0 && be / qe >= .8 ? "warn" : "ok";
                return n.jsxs("span", {
                    className: "inline-flex items-center gap-1.5",
                    children: [n.jsx("span", {
                        className: "w-1.5 h-1.5 rounded-full shrink-0",
                        style: {
                            background: `var(--${lt})`
                        }
                    }), n.jsx("span", {
                        className: "font-mono tabular-nums text-[12px] text-[var(--ink)]",
                        children: be.toLocaleString()
                    }), qe > 0 && n.jsxs("span", {
                        className: "font-mono tabular-nums text-[10px] text-[var(--ink-3)]",
                        children: ["/", qe]
                    })]
                })
            }
        }, {
            key: "today_cost",
            header: qt("today_cost", "今日额度"),
            render: U => {
                const be = U.stats.daily_cost ?? 0,
                    qe = Number(U.max_daily_cost ?? 0),
                    lt = qe > 0 ? be / qe : 0,
                    Vt = qe > 0 && lt >= 1 ? "err" : qe > 0 && lt >= .8 ? "warn" : "ok";
                return n.jsxs("span", {
                    className: "inline-flex flex-col gap-1",
                    children: [n.jsxs("span", {
                        className: "inline-flex items-center gap-1.5",
                        children: [n.jsx("span", {
                            className: "w-1.5 h-1.5 rounded-full shrink-0",
                            style: {
                                background: `var(--${Vt})`
                            }
                        }), n.jsx("span", {
                            className: "font-mono tabular-nums text-[12px] text-[var(--ink)]",
                            children: JB(be)
                        }), qe > 0 && n.jsxs("span", {
                            className: "font-mono tabular-nums text-[10px] text-[var(--ink-3)]",
                            children: ["/", JB(qe)]
                        })]
                    }), n.jsx(c6, {
                        row: U,
                        compact: !0
                    })]
                })
            }
        }, {
            key: "req_24h",
            header: qt("req_24h", "24h 请求"),
            render: U => n.jsx("span", {
                className: "font-mono tabular-nums text-[12px]",
                children: U.req_24h.toLocaleString()
            })
        }, {
            key: "opus_usage",
            header: "Opus 已用额度",
            render: U => n.jsx(_f, {
                usage: hr == null ? void 0 : hr.accounts[U.id],
                model: "opus",
                generatedAt: hr == null ? void 0 : hr.generated_at
            })
        }, {
            key: "fable_usage",
            header: "Fable 已用额度",
            render: U => n.jsx(_f, {
                usage: hr == null ? void 0 : hr.accounts[U.id],
                model: "fable",
                generatedAt: hr == null ? void 0 : hr.generated_at
            })
        }, {
            key: "success",
            header: qt("success", "24h 成功率"),
            render: U => {
                if (U.req_24h === 0) return n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "-"
                });
                const be = U.ok_24h / U.req_24h * 100,
                    qe = be >= 95 ? "ok" : be >= 80 ? "warn" : "err";
                return n.jsxs(he, {
                    tone: qe,
                    children: [be.toFixed(1), "%"]
                })
            }
        }, {
            key: "limited_24h",
            header: qt("limited_24h", "24h 限流"),
            render: U => U.limited_24h > 0 ? n.jsx(he, {
                tone: "warn",
                children: U.limited_24h
            }) : n.jsx("span", {
                className: "font-mono text-[var(--ink-3)]",
                children: "0"
            })
        }, {
            key: "slots",
            header: qt("slots", "会话"),
            render: U => {
                var Vt, Bs;
                const be = ((Vt = U.stats.session_slots) == null ? void 0 : Vt.used) ?? U.stats.active_sessions ?? 0,
                    qe = ((Bs = U.stats.session_slots) == null ? void 0 : Bs.max) ?? U.max_sessions ?? 0,
                    lt = J4(be, qe, s);
                return lt ? n.jsxs("span", {
                    className: "inline-flex items-center gap-1.5",
                    children: [n.jsx("span", {
                        className: "w-1.5 h-1.5 rounded-full shrink-0",
                        style: {
                            background: `var(--${lt.tone})`
                        }
                    }), n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-2)] tabular-nums",
                        children: lt.text
                    })]
                }) : n.jsx("span", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: "-"
                })
            }
        }, {
            key: "disguise",
            header: "伪装",
            render: U => {
                const be = U.stats.disguise;
                return !be || !be.learned ? n.jsx(he, {
                    tone: "mute",
                    children: "未学"
                }) : n.jsxs("span", {
                    className: "inline-flex items-center gap-1.5",
                    children: [n.jsx(he, {
                        tone: "ok",
                        children: "已学"
                    }), n.jsxs("span", {
                        className: "font-mono text-[11px] text-[var(--ink-3)] tabular-nums",
                        children: [be.tools_count, " tools"]
                    })]
                })
            }
        }, {
            key: "created_at",
            header: qt("created_at", "添加时间"),
            className: "whitespace-nowrap",
            render: U => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: Zp(U.created_at)
            })
        }, {
            key: "last_used",
            header: qt("last_used", "最近使用"),
            render: U => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: U.last_used_at ? fo(U.last_used_at) : "-"
            })
        }, {
            key: "action",
            header: "",
            render: U => n.jsxs("div", {
                className: "flex items-center gap-1 whitespace-nowrap",
                children: [n.jsx(F, {
                    variant: "ghost",
                    size: "sm",
                    onClick: be => {
                        be.stopPropagation(), Ei(U.id)
                    },
                    children: "详情"
                }), R0(e, U) && n.jsx(F, {
                    variant: "default",
                    size: "sm",
                    onClick: be => {
                        be.stopPropagation(), zt(U)
                    },
                    children: "重新授权"
                })]
            })
        }],
        Vf = [{
            key: Mh[0],
            header: qt("name", "账号（脱敏）"),
            className: "relative align-top",
            style: {
                minWidth: "190px"
            },
            render: U => {
                const be = U.provider !== "openai" && U.auth_kind !== "api_key" ? hd(U.subscription_info) : ux(U.account_type),
                    qe = U.email && U.email !== U.name ? U.email : null;
                return n.jsxs(n.Fragment, {
                    children: [n.jsx(u3, {
                        provider: U.provider
                    }), Gi(U.inference_backend) === "docker" && n.jsx(d3, {}), n.jsxs("div", {
                        className: "flex items-start gap-2.5 min-w-0",
                        children: [n.jsx(XB, {
                            name: U.name,
                            type: U.account_type,
                            size: 32
                        }), n.jsxs("div", {
                            className: "min-w-0 space-y-1",
                            children: [n.jsx("div", {
                                className: "truncate text-[13px] font-semibold text-[var(--ink)]",
                                title: U.name,
                                children: U.name
                            }), qe && n.jsx("div", {
                                className: "truncate font-mono text-[10px] text-[var(--ink-3)]",
                                title: qe,
                                children: qe
                            }), n.jsxs("div", {
                                className: "flex flex-wrap items-center gap-1",
                                children: [be && n.jsx(he, {
                                    tone: "mute",
                                    children: be
                                }), n.jsx(he, {
                                    tone: "info",
                                    children: U.auth_kind === "api_key" ? "API KEY" : U.oauth_credential_kind === "session_access" ? "SI" : U.oauth_credential_kind === "long_lived_access" ? "OAT" : "OAUTH"
                                }), n.jsx(he, {
                                    tone: Gi(U.inference_backend) === "docker" ? "info" : "mute",
                                    children: Cd(U.inference_backend)
                                })]
                            })]
                        })]
                    })]
                })
            }
        }, {
            key: Mh[1],
            header: qt("status", "状态"),
            className: "align-top",
            style: {
                minWidth: "150px"
            },
            render: U => n.jsxs("div", {
                className: "space-y-1.5",
                children: [n.jsxs("div", {
                    className: "flex flex-wrap items-center gap-1",
                    children: [n.jsx(he, {
                        tone: eS(U.status),
                        children: tS(U.status)
                    }), n.jsx(he, {
                        tone: wee(U.health_status),
                        children: rS(U.health_status)
                    }), (U.stats.errors ?? 0) > 0 && n.jsxs(he, {
                        tone: "err",
                        children: ["错误 ", U.stats.errors]
                    })]
                }), U.status === "active" && U.stats.cooldown ? n.jsxs("div", {
                    className: "font-mono text-[10px] leading-4 text-[var(--warn)]",
                    children: ["冷却中", U.stats.cooldown_remaining_seconds > 0 ? ` · ${Lk(U.stats.cooldown_remaining_seconds)}` : ""]
                }) : n.jsx("div", {
                    className: "font-mono text-[10px] leading-4 text-[var(--ink-3)]",
                    children: U.status === "active" ? "当前可参与调度" : "当前不参与调度"
                }), U.recovery_state && !["none", "idle"].includes(U.recovery_state) && n.jsxs("div", {
                    className: "font-mono text-[10px] leading-4 text-[var(--ink-3)]",
                    children: ["恢复：", U.recovery_state, typeof U.recovery_attempts == "number" ? ` · ${U.recovery_attempts}${U.max_retries>0?`/${U.max_retries}`:""}` : ""]
                })]
            })
        }, {
            key: Mh[2],
            header: "操作 / 形态",
            className: "align-top",
            style: {
                minWidth: "220px"
            },
            render: U => {
                const be = U.recent_request;
                return be ? n.jsxs("div", {
                    className: "flex flex-col gap-1 min-w-0",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-1 min-w-0",
                        children: [n.jsx(he, {
                            tone: be.is_root ? "info" : "mute",
                            children: be.is_root ? "root" : "child"
                        }), be.request_family && n.jsx("span", {
                            className: "truncate font-mono text-[10px] text-[var(--ink-2)]",
                            title: be.request_family,
                            children: be.request_family
                        })]
                    }), n.jsx("span", {
                        className: "truncate font-mono text-[11px] text-[var(--ink-2)]",
                        title: be.shape_profile || be.request_family || "",
                        children: be.shape_profile || be.request_family || "-"
                    }), be.operation_id && n.jsx("span", {
                        className: "truncate font-mono text-[10px] text-[var(--ink-3)]",
                        title: be.operation_id,
                        children: be.operation_id
                    })]
                }) : n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "暂无请求"
                })
            }
        }, {
            key: Mh[3],
            header: "方法 + 路径",
            className: "align-top",
            style: {
                minWidth: "280px"
            },
            render: U => {
                const be = U.recent_request;
                return be ? n.jsxs("div", {
                    className: "flex items-center gap-2 min-w-0",
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)] shrink-0",
                        children: be.method || "-"
                    }), be.streaming === !0 ? n.jsx("span", {
                        className: "font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--ink-2)] text-[var(--ink)] shrink-0",
                        title: "流式响应",
                        children: "流"
                    }) : be.streaming === !1 ? n.jsx("span", {
                        className: "font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] shrink-0",
                        title: "非流式",
                        children: "静"
                    }) : null, n.jsx("span", {
                        className: "truncate font-mono text-[var(--ink)]",
                        title: be.path || "",
                        children: jee(be.path)
                    })]
                }) : n.jsx("span", {
                    className: "text-[var(--ink-3)]",
                    children: "-"
                })
            }
        }, {
            key: Mh[4],
            header: qt("slots", "会话"),
            className: "align-top",
            style: {
                minWidth: "105px"
            },
            render: U => {
                var lt, Vt;
                const be = ((lt = U.stats.session_slots) == null ? void 0 : lt.used) ?? U.stats.active_sessions ?? 0,
                    qe = ((Vt = U.stats.session_slots) == null ? void 0 : Vt.max) ?? U.max_sessions ?? 0;
                return n.jsxs("div", {
                    className: "space-y-0.5",
                    children: [n.jsx($v, {
                        label: "占用",
                        value: qe > 0 ? `${be} / ${qe}` : be.toLocaleString()
                    }), n.jsx($v, {
                        label: "活跃",
                        value: (U.stats.active_sessions ?? 0).toLocaleString()
                    })]
                })
            }
        }, {
            key: Mh[5],
            header: qt("last_used", "时间"),
            className: "align-top whitespace-nowrap",
            style: {
                minWidth: "145px"
            },
            render: U => n.jsxs("div", {
                className: "space-y-0.5",
                children: [n.jsx($v, {
                    label: "最近",
                    value: U.last_used_at ? fo(U.last_used_at) : "从未使用"
                }), n.jsx($v, {
                    label: "添加",
                    value: Zp(U.created_at)
                })]
            })
        }],
        Yf = d ? Vf : Sl.filter(U => U.key === "owner" || ve.includes(U.key)),
        ba = d ? "list" : Qe,
        Vd = d ? yee : Zk;
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            className: "flex items-end justify-between gap-4 flex-wrap",
            children: [n.jsxs("div", {
                children: [n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("h1", {
                        className: "font-serif text-[26px] text-[var(--ink)]",
                        children: "账号池"
                    }), d && n.jsx(he, {
                        tone: "info",
                        children: "只读"
                    })]
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--ink-3)] mt-1",
                    children: d ? "只读观察 · 仅展示前 20 条数据 · 手动刷新 · 敏感信息已脱敏" : "OAuth 账号调度与健康 · 服务端分页 · 当前页用量异步加载"
                })]
            }), !d && n.jsxs("div", {
                className: "flex items-stretch gap-2 flex-wrap",
                children: [(!r || A) && n.jsx(da, {
                    label: r ? "总池 RPM" : H || ue ? "日期范围内 RPM" : "全局 RPM",
                    value: ((Yd = r ? E == null ? void 0 : E.global.rpm : Ni) == null ? void 0 : Yd.toLocaleString()) ?? "—",
                    hint: "最近 60s"
                }), r && n.jsx(da, {
                    label: H || ue ? "日期范围内自身 RPM" : "自身 RPM",
                    value: Ni.toLocaleString(),
                    hint: "最近 60s"
                }), n.jsx(da, {
                    label: a ? "今日本人及子账号额度" : r ? "今日自身额度" : "今日总额度",
                    value: q4(Mi),
                    hint: "今日累计 (计费价)"
                }), n.jsx(da, {
                    label: a ? "最近7日本人及子账号额度" : r ? "最近7日自身额度" : "最近7日总额度",
                    value: typeof(O == null ? void 0 : O.total_cost_7d) == "number" ? `$${O.total_cost_7d.toFixed(2)}` : "—",
                    hint: "近 7 日累计 (计费价)"
                }), n.jsx(da, {
                    label: a ? "最近30日本人及子账号额度" : r ? "最近30日自身额度" : "最近30日总额度",
                    value: typeof(O == null ? void 0 : O.total_cost_30d) == "number" ? `$${O.total_cost_30d.toFixed(2)}` : "—",
                    hint: "近 30 日累计 (计费价)"
                }), n.jsx(da, {
                    label: "平均倍率",
                    value: hV(O == null ? void 0 : O.avg_multiplier),
                    hint: "加权 · 今日"
                }), n.jsx(da, {
                    label: "缓存命中率",
                    value: ya,
                    hint: Rs,
                    onClick: () => W(U => U === "upstream" ? "client" : "upstream"),
                    title: "点击切换上游口径 / 计费口径"
                }), (!r || A) && n.jsx(da, {
                    label: r ? "总池实时并发" : H || ue ? "日期范围内并发" : "实时并发",
                    value: ((Xd = r ? E == null ? void 0 : E.global.concurrent : ce) == null ? void 0 : Xd.toLocaleString()) ?? "—",
                    hint: "当前在飞"
                }), r && n.jsx(da, {
                    label: H || ue ? "日期范围内自身并发" : "自身实时并发",
                    value: ce.toLocaleString(),
                    hint: "当前在飞"
                }), r && A && n.jsx(da, {
                    label: "号池可用账号",
                    value: ((Qd = E == null ? void 0 : E.pool.available_accounts) == null ? void 0 : Qd.toLocaleString()) ?? "—",
                    hint: "当前可调度"
                }), n.jsx(da, {
                    label: r ? a ? "本人及子账号可用账号" : "自身可用账号" : H || ue ? "日期范围内可用账号" : "可用账号",
                    value: r ? ((Sc = E == null ? void 0 : E.own.available_accounts) == null ? void 0 : Sc.toLocaleString()) ?? "—" : `${Ot}/${Ht}`,
                    hint: r ? "当前可调度" : void 0
                }), n.jsx(da, {
                    label: r ? "自身 Fable 等效满额" : "Fable 等效满额",
                    value: jn.fable,
                    hint: jn.hint,
                    tone: jn.tone,
                    title: jn.title
                }), n.jsx(da, {
                    label: r ? "自身非 Fable 等效满额" : "非 Fable 等效满额",
                    value: jn.nonFable,
                    hint: jn.hint,
                    tone: jn.tone,
                    title: jn.title
                }), n.jsx(da, {
                    label: r ? "自身冷却中" : "冷却中",
                    value: String(Ft),
                    tone: Ft > 0 ? "warn" : void 0
                })]
            })]
        }), !d && (N || S || (O == null ? void 0 : O.report_stale)) && n.jsxs("div", {
            role: S ? "alert" : "status",
            className: "flex items-center gap-3 text-[12px] text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: [N ? "额度统计加载中…" : S ? `额度统计加载失败：${S}` : "额度统计正在显示缓存数据。", S && O && " 已保留上次成功的统计。", (O == null ? void 0 : O.report_generated_at) && ` 统计时间：${Zp(O.report_generated_at)}`]
            }), !N && n.jsx(F, {
                variant: "default",
                size: "sm",
                onClick: () => void _a(),
                children: "重试额度统计"
            })]
        }), !d && n.jsx(dx, {
            usage: hr == null ? void 0 : hr.summary,
            generatedAt: hr == null ? void 0 : hr.generated_at,
            loading: hr.loading,
            error: hr.error,
            message: hr.message,
            scopeLabel: "当前归属范围内全部账号（不随分页、搜索或状态筛选变化）",
            onRefresh: () => cs(U => U + 1)
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "搜索",
                children: n.jsx(ge, {
                    value: X,
                    onChange: U => {
                        L(U.target.value), vs()
                    },
                    placeholder: "账号名 / 邮箱…"
                })
            }), !d && n.jsx(te, {
                label: "分组",
                children: n.jsxs(nt, {
                    value: Re,
                    onChange: U => {
                        We(U.target.value), vs()
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部分组"
                    }), n.jsx("option", {
                        value: "__none__",
                        children: "共享池（无分组）"
                    }), x.map(U => n.jsx("option", {
                        value: U.id,
                        children: U.name
                    }, U.id))]
                })
            }), u && n.jsx(te, {
                label: "归属",
                className: "min-w-[240px]",
                children: n.jsx($B, {
                    "aria-label": "搜索归属",
                    value: _e,
                    onChange: U => {
                        Te(U), vs()
                    },
                    emptyLabel: "全部归属",
                    searchPlaceholder: "搜索供应商",
                    options: oV(B, !a)
                })
            }), !d && n.jsxs(n.Fragment, {
                children: [n.jsx(te, {
                    label: "添加日期起（北京时间）",
                    children: n.jsx(ge, {
                        type: "date",
                        "aria-label": "添加开始日期",
                        value: H,
                        max: ue || void 0,
                        onChange: U => {
                            re(U.target.value), vs()
                        }
                    })
                }), n.jsx(te, {
                    label: "添加日期止（含当天）",
                    children: n.jsx(ge, {
                        type: "date",
                        "aria-label": "添加结束日期",
                        value: ue,
                        min: H || void 0,
                        onChange: U => {
                            ye(U.target.value), vs()
                        }
                    })
                }), (H || ue) && n.jsx(F, {
                    variant: "ghost",
                    onClick: () => {
                        re(""), ye(""), vs()
                    },
                    children: "清除日期"
                })]
            }), n.jsx(te, {
                label: "状态",
                children: n.jsxs(nt, {
                    value: Zr,
                    onChange: U => {
                        Z(U.target.value), vs()
                    },
                    children: [n.jsx("option", {
                        value: "all",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "available",
                        children: "可用"
                    }), !d && n.jsx("option", {
                        value: "fable_available",
                        children: "可用（Fable 5 可用）"
                    }), n.jsx("option", {
                        value: "active",
                        children: "启用"
                    }), n.jsx("option", {
                        value: "cooldown",
                        children: "冷却中"
                    }), n.jsx("option", {
                        value: "disabled",
                        children: "已停用"
                    }), n.jsx("option", {
                        value: "error",
                        children: "异常"
                    }), n.jsx("option", {
                        value: "token_error",
                        children: "Token 异常"
                    }), n.jsx("option", {
                        value: "revoked",
                        children: "授权已撤销"
                    }), n.jsx("option", {
                        value: "identity_verification_required",
                        children: "需身份验证"
                    })]
                })
            }), n.jsx(te, {
                label: "排序",
                children: n.jsx(nt, {
                    value: bee(Pr),
                    onChange: U => {
                        ct(Cee(U.target.value)), vs()
                    },
                    children: Vd.map(U => n.jsx("option", {
                        value: U.value,
                        children: U.label
                    }, U.value))
                })
            }), !d && n.jsx(te, {
                label: "每页",
                children: n.jsx(nt, {
                    value: String(pe),
                    onChange: U => en(U.target.value),
                    children: uj.map(U => n.jsxs("option", {
                        value: U,
                        children: [U, " 条"]
                    }, U))
                })
            }), n.jsx(te, {
                label: "账号冷却恢复",
                children: n.jsx(nt, {
                    value: le,
                    onChange: U => {
                        Ue(U.target.value), vs()
                    },
                    children: i3.map(U => n.jsx("option", {
                        value: U.value,
                        children: U.label
                    }, U.value))
                })
            }), n.jsx(te, {
                label: "Fable 5 恢复",
                children: n.jsx(nt, {
                    value: Ze,
                    onChange: U => {
                        $e(U.target.value), vs()
                    },
                    children: i3.map(U => n.jsx("option", {
                        value: U.value,
                        children: U.label
                    }, U.value))
                })
            }), t && n.jsx(Hx, {
                to: "/admin/alerts?tab=rules",
                className: "inline-flex items-center border border-[var(--rule)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[12px] font-medium text-[var(--ink)] rounded transition-colors hover:bg-[var(--rule-2)]",
                children: "告警规则"
            }), n.jsxs("div", {
                className: "ml-auto flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: d ? `当前 ${fi.length} 条` : `${Fn.totalRows>0?`${Fn.from}-${Fn.to} / `:""}筛选 ${Fn.totalRows} / ${H||ue?"日期范围内":"全部"} ${Ht}`
                }), !d && n.jsxs(n.Fragment, {
                    children: [ur.length > 0 && n.jsxs("div", {
                        className: "inline-flex items-center gap-2 border border-[var(--rule)] bg-[var(--surface)] px-2 py-1 rounded",
                        children: [n.jsxs("span", {
                            className: "font-mono text-[11px] text-[var(--ink-2)]",
                            children: ["已选 ", ur.length]
                        }), o.canSwitchBackend && n.jsxs(n.Fragment, {
                            children: [n.jsx(F, {
                                size: "sm",
                                variant: "ghost",
                                onClick: () => void So("docker"),
                                disabled: er || je !== null,
                                children: "切换 Docker 运行时"
                            }), n.jsx(F, {
                                size: "sm",
                                variant: "ghost",
                                onClick: () => void So("native"),
                                disabled: er || je !== null,
                                children: "切换 Native 运行时"
                            })]
                        }), o.canEditOwner && n.jsx(F, {
                            size: "sm",
                            variant: "ghost",
                            onClick: na,
                            disabled: er,
                            children: "切换供应商"
                        }), !r && n.jsx(F, {
                            size: "sm",
                            variant: "ghost",
                            disabled: er || ur.some(U => U.provider !== "anthropic"),
                            onClick: () => {
                                Zt(""), mr(!0)
                            },
                            children: "System 重写"
                        }), i && n.jsx(F, {
                            size: "sm",
                            variant: "ghost",
                            onClick: () => mi(),
                            disabled: er,
                            children: "统一覆盖策略"
                        }), n.jsx(F, {
                            size: "sm",
                            variant: "default",
                            onClick: () => void Wf(),
                            disabled: er,
                            children: "批量 Refresh"
                        }), n.jsx(F, {
                            size: "sm",
                            variant: "danger",
                            onClick: Jd,
                            disabled: er,
                            children: "归档"
                        }), n.jsx(F, {
                            size: "sm",
                            variant: "ghost",
                            onClick: () => kt(new Set),
                            disabled: er,
                            children: "清空"
                        })]
                    }), n.jsxs("div", {
                        className: "inline-flex border border-[var(--rule)] rounded overflow-hidden",
                        children: [n.jsx("button", {
                            onClick: () => Ct("grid"),
                            className: `px-2 py-1 text-[11px] font-mono uppercase tracking-wider ${Qe==="grid"?"bg-[var(--ink)] text-[var(--bg)]":"text-[var(--ink-2)] hover:bg-[var(--mute-bg)]"}`,
                            children: "卡片"
                        }), n.jsx("button", {
                            onClick: () => Ct("list"),
                            className: `px-2 py-1 text-[11px] font-mono uppercase tracking-wider ${Qe==="list"?"bg-[var(--ink)] text-[var(--bg)]":"text-[var(--ink-2)] hover:bg-[var(--mute-bg)]"}`,
                            children: "列表"
                        })]
                    }), ba === "list" && n.jsxs("div", {
                        className: "relative",
                        children: [n.jsx(F, {
                            variant: "default",
                            size: "sm",
                            onClick: () => jt(U => !U),
                            children: "列"
                        }), rt && n.jsxs("div", {
                            className: "absolute right-0 top-[calc(100%+4px)] z-30 w-[220px] border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] rounded p-2",
                            children: [n.jsx("div", {
                                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] px-1 pb-1",
                                children: "显示列"
                            }), n.jsx("div", {
                                className: "grid grid-cols-1 gap-1",
                                children: uf.filter(U => U !== "select" && U !== "action").map(U => n.jsx(bt, {
                                    label: _ee[U],
                                    checked: ve.includes(U),
                                    disabled: dj.includes(U),
                                    onChange: be => Ve(U, be.target.checked)
                                }, U))
                            })]
                        })]
                    }), n.jsx(F, {
                        variant: "default",
                        size: "sm",
                        onClick: () => Ne(!0),
                        children: "新建账号"
                    })]
                }), !d && n.jsxs(n.Fragment, {
                    children: [n.jsx(F, {
                        variant: "ghost",
                        size: "sm",
                        onClick: () => void Zi(h, {
                            showError: !0
                        }),
                        disabled: tr || xr || Zn || h.length === 0,
                        children: xr ? "本页用量加载中…" : "刷新本页用量"
                    }), n.jsx(F, {
                        variant: "ghost",
                        size: "sm",
                        onClick: () => void xs(),
                        disabled: tr || xr || Zn || ((P == null ? void 0 : P.total_rows) ?? 0) === 0,
                        children: Zn ? "全部用量加载中…" : "刷新全部用量"
                    })]
                }), n.jsx(F, {
                    variant: "default",
                    size: "sm",
                    onClick: () => {
                        Gt(), ki()
                    },
                    disabled: tr,
                    children: "刷新列表"
                })]
            })]
        }), di && n.jsx("div", {
            className: "border border-[var(--err)] text-[var(--err)] p-2 text-[12px] rounded",
            children: di
        }), ba === "grid" ? fi.length === 0 ? n.jsx("div", {
            className: "border border-[var(--rule)] rounded bg-[var(--surface)] p-6 text-[13px] text-[var(--ink-3)] text-center",
            children: tr ? "加载中…" : "没有匹配的账号。"
        }) : n.jsx("div", {
            className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3",
            children: Ri.map(U => n.jsx(Tee, {
                row: U,
                modelUsage: hr == null ? void 0 : hr.accounts[U.id],
                modelUsageGeneratedAt: hr == null ? void 0 : hr.generated_at,
                groups: x,
                onOpen: () => Ei(U.id),
                onReauthorize: R0(e, U) ? () => zt(U) : void 0,
                selectable: o.canEditOwner && U.can_manage !== !1,
                selected: wt.has(U.id),
                onSelect: be => Ae(U.id, be),
                accountPolicyVisible: s
            }, U.id))
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: Ri,
                columns: Yf,
                onRowClick: d ? void 0 : U => Ei(U.id),
                density: d ? "comfortable" : "default",
                emptyLabel: tr ? "加载中…" : "没有匹配的账号。"
            })
        }), !d && Fn.totalRows > pe && n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: ["第 ", Fn.page, " / ", Fn.totalPages, " 页 · 本页 ", Ri.length, " 条 · ", Fn.from, "-", Fn.to, " / ", Fn.totalRows]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(F, {
                    variant: "ghost",
                    size: "sm",
                    disabled: tr || Fn.page <= 1,
                    onClick: () => q(U => Math.max(1, U - 1)),
                    children: "上一页"
                }), n.jsx(F, {
                    variant: "ghost",
                    size: "sm",
                    disabled: tr || Fn.page >= Fn.totalPages,
                    onClick: () => q(U => Math.min(Fn.totalPages, U + 1)),
                    children: "下一页"
                })]
            })]
        }), !d && n.jsxs(n.Fragment, {
            children: [ht && R0(e, ht) && n.jsx(r6, {
                open: !0,
                accountId: ht.id,
                accountName: ht.name,
                provider: ht.provider === "openai" ? "openai" : "anthropic",
                credentialKind: ht.oauth_credential_kind ?? null,
                inferenceBackend: Gi(ht.inference_backend),
                onClose: () => zt(null),
                onSuccess: () => {
                    zt(null), Gt()
                }
            }), pn && n.jsx(JF, {
                accounts: pn,
                mode: "bulk",
                busy: er,
                onClose: () => Be(null),
                onConfirm: Tu
            }), n.jsx(GZ, {
                accountId: it,
                readOnly: ((kc = h.find(U => U.id === it)) == null ? void 0 : kc.can_manage) === !1,
                groups: x,
                open: xt && it !== null,
                onClose: ee,
                onChange: () => void Gt(),
                canSwitchBackend: o.canSwitchBackend,
                groupSelectionRequired: o.groupSelectionRequired
            }), n.jsx(fee, {
                open: Wt,
                onClose: () => Ne(!1),
                onSuccess: () => {
                    Ne(!1), Gt()
                },
                groups: x,
                canSwitchBackend: o.canSwitchBackend,
                groupSelectionRequired: o.groupSelectionRequired,
                vendorLimitedPolicy: r,
                accountPolicyVisible: s,
                accountPolicyEditable: i
            }), n.jsx(ir, {
                open: Tt,
                title: "批量配置 System 重写",
                size: "lg",
                onClose: () => mr(!1),
                footer: n.jsxs(F, {
                    variant: "primary",
                    disabled: er || !ur.length || !!Ed(Nt),
                    onClick: () => void $n(),
                    children: ["保存到 ", ur.length, " 个账号"]
                }),
                children: n.jsxs("div", {
                    className: "space-y-3",
                    children: [n.jsx("p", {
                        className: "text-[12px]",
                        children: "仅更新 System 重写开关和规则，保留每个账号的其他配置。全部校验通过后一起保存。"
                    }), n.jsxs("select", {
                        "aria-label": "批量规则更新方式",
                        value: br,
                        onChange: U => cr(U.target.value),
                        className: "border border-[var(--rule)] rounded p-2 bg-[var(--bg)] text-[12px]",
                        children: [n.jsx("option", {
                            value: "append",
                            children: "追加并去重（保留原有规则）"
                        }), n.jsx("option", {
                            value: "replace",
                            children: "替换规则列表"
                        })]
                    }), n.jsx($4, {
                        enabled: Fr,
                        rules: Nt,
                        onChange: (U, be) => {
                            on(U), Xn(be)
                        }
                    }), gr && n.jsx("p", {
                        role: "alert",
                        className: "text-[var(--err)] text-[12px]",
                        children: gr
                    })]
                })
            }), n.jsx(Aee, {
                open: Yt && i,
                selectedRows: ur,
                authKind: vr,
                backend: mn,
                provider: Cr,
                policy: at,
                options: En,
                busy: er,
                onPolicyChange: Yr,
                onOptionsChange: Ar,
                onClose: () => Bt(!1),
                onSave: () => void qa(),
                groups: x,
                groupOverride: se,
                groupIds: yt,
                groupSelectionRequired: o.groupSelectionRequired,
                groupError: os,
                vendorLimited: r,
                onGroupOverrideChange: U => {
                    Tr(""), st(U)
                },
                onToggleGroup: U => {
                    Tr(""), pr(be => be.includes(U) ? be.filter(qe => qe !== U) : [...be, U])
                }
            }), n.jsx(ir, {
                open: Qn && o.canEditOwner,
                title: "切换供应商",
                onClose: () => Ur(!1),
                footer: n.jsxs(n.Fragment, {
                    children: [n.jsx(F, {
                        variant: "ghost",
                        onClick: () => Ur(!1),
                        disabled: er,
                        children: "取消"
                    }), n.jsx(F, {
                        variant: "primary",
                        onClick: () => void tn(),
                        disabled: er || ur.length === 0 || zr === Bf,
                        children: er ? "保存中…" : `切换 ${ur.length} 个账号`
                    })]
                }),
                children: n.jsx(te, {
                    label: "归属供应商",
                    hint: "选择“平台自有”会收回供应商归属。",
                    children: n.jsx($B, {
                        "aria-label": "搜索归属供应商",
                        value: zr,
                        onChange: Jt,
                        emptyLabel: "平台自有",
                        searchPlaceholder: "搜索供应商",
                        options: cV(B, zr)
                    })
                })
            }), n.jsx(Oee, {
                run: gt,
                onClose: () => ne(null)
            }), n.jsx(WF, {
                open: pt,
                mode: "bulk",
                accountCount: ur.length,
                disabledCount: ur.filter(U => U.status === "disabled").length,
                busy: er,
                onClose: () => Et(!1),
                onConfirm: U => void Jf(U)
            }), n.jsx(mee, {
                run: je,
                onClose: () => Je(null)
            })]
        })]
    })
}

