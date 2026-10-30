function _be() {
    const e = ai(),
        [t, r] = Ud(),
        s = p.useMemo(() => Nk(t.toString()), [t]),
        i = Or(ce => ce.user),
        a = Eu(i),
        ag = isVendorAgent(i),
        vendorPlatform = a || ag,
        [o, u] = p.useState("standard"),
        [d, h] = p.useState(""),
        [assignAgentId, setAssignAgentId] = p.useState(""),
        [applyToMembers, setApplyToMembers] = p.useState(!1),
        [assignOpen, setAssignOpen] = p.useState(!1),
        [ownerFilter, setOwnerFilter] = p.useState(""),
        [m, x] = p.useState([]),
        [g, B] = p.useState(null),
        [_, b] = p.useState(),
        [y, j] = p.useState(null),
        [k, D] = p.useState(!0),
        [O, N] = p.useState(!1),
        [S, E] = p.useState(""),
        [M, A] = p.useState(""),
        [z, G] = p.useState(""),
        [R, K] = p.useState(""),
        [P, I] = p.useState(!1),
        [$, Y] = p.useState(null),
        [V, W] = p.useState(null),
        [X, L] = p.useState(null),
        [H, re] = p.useState(s.selected),
        [ue, ye] = p.useState(s.page),
        [Me, Re] = p.useState(s.pageSize),
        [We, _e] = p.useState(!1),
        [Te, De] = p.useState(qw),
        [Z, le] = p.useState("day"),
        [Ue, Ze] = p.useState(qw),
        [$e, Qe] = p.useState(qw),
        [Ct, ve] = p.useState("0"),
        [dt, Ut] = p.useState("24"),
        [ct, mt] = p.useState(!1),
        [q, pe] = p.useState(""),
        [ke, wt] = p.useState(""),
        [kt, it] = p.useState(""),
        [Cn, xt] = p.useState("active"),
        [Hr, ht] = p.useState(!0),
        [zt, Wt] = p.useState("inherit"),
        [Ne, rt] = p.useState(!1),
        [jt, Yt] = p.useState(null),
        [Bt, at] = p.useState([]),
        [Yr, Tt] = p.useState([]),
        [mr, Nt] = p.useState([]),
        [Xn, Fr] = p.useState([]),
        [on, br] = p.useState([]),
        [cr, gr] = p.useState([]),
        [Zt, En] = p.useState(null),
        [Ar, vr] = p.useState([]),
        [kr, mn] = p.useState([]),
        [Xt, Cr] = p.useState(0),
        [Qt, se] = p.useState(1),
        [st, yt] = p.useState(""),
        [pr, os] = p.useState(""),
        [Tr, Qn] = p.useState(!1),
        [Ur, zr] = p.useState(""),
        [Jt, er] = p.useState(!1),
        [Rt, pn] = p.useState(!0),
        [Be, pt] = p.useState(""),
        [Et, gt] = p.useState(s.q),
        [ne, je] = p.useState(s.role),
        [Je, tr] = p.useState(gbe),
        [sr, xr] = p.useState(!1),
        lr = p.useRef(0),
        Zn = p.useRef(0),
        Ps = p.useCallback(async (ce = !1, Ot = !1) => {
            const Ft = ++Zn.current;
            if (ce || D(!0), E(""), A(""), G(""), K(""), !ce) try {
                const Ht = await Q("/admin/vendors");
                if (Ft !== Zn.current) return;
                B(Ht.creation_summary ?? null), b(Ht.creation_history_unknown), Yt(Ht.account_policy_manage ?? null), x(In => {
                    const ya = new Map(In.map(Rs => [Rs.id, Rs]));
                    return (Ht.items ?? []).map(Rs => {
                        var jn, fi;
                        return {
                            ...Rs,
                            usage: (jn = ya.get(Rs.id)) == null ? void 0 : jn.usage,
                            model_usage: (fi = ya.get(Rs.id)) == null ? void 0 : fi.model_usage
                        }
                    })
                })
            } catch (Ht) {
                Ft === Zn.current && A(Yo(Ht, "供应商加载失败"));
                return
            } finally {
                Ft === Zn.current && D(!1)
            }
            try {
                N(!0);
                const Ht = await Q(`/admin/vendors?include_usage=true${Ot?"&model_refresh=1":""}`);
                if (Ft !== Zn.current) return;
                x(Ht.items ?? []), B(Ht.creation_summary ?? null), b(Ht.creation_history_unknown), Yt(Ht.account_policy_manage ?? null), j(Ht.model_usage_generated_at ?? null), Ot && K("已获取可用统计，数据时间见下方。")
            } catch (Ht) {
                if (Ft !== Zn.current) return;
                Ot ? G(Yo(Ht, "用量获取失败，请稍后手动重试")) : E(Yo(Ht, "用量获取失败，请稍后手动重试"))
            } finally {
                Ft === Zn.current && N(!1)
            }
        }, []),
        di = p.useCallback(async () => {
            if (vendorPlatform) {
                pn(!1);
                return
            }
            pn(!0), pt("");
            try {
                const [ce, Ot, Ft] = await Promise.all([Q("/admin/account-policy-templates"), Q("/admin/cc-disguise-templates"), Q("/admin/groups")]);
                at(ce.items ?? []), Tt(Ot.items ?? []), Nt(Ft.items ?? [])
            } catch (ce) {
                at([]), Tt([]), Nt([]);
                const Ot = Yo(ce, "策略模板、CC 伪装模板或分组加载失败");
                pt(Ot), Y({
                    message: Ot,
                    tone: "err"
                })
            } finally {
                pn(!1)
            }
        }, [vendorPlatform]);
    p.useEffect(() => {
        Ps(), di()
    }, [Ps, di]), p.useEffect(() => {
        typeof window > "u" || window.localStorage.setItem(v4, JSON.stringify({
            version: 2,
            columns: Je
        }))
    }, [Je]);
    const wn = p.useCallback(() => {
        P || (W(null), L(null), pe(""), wt(""), it(""), xt("active"), ht(!0), Wt("inherit"), rt(!1), Fr([]), br([]), gr([]))
    }, [P]);

    function Zr() {
        u("standard"), h(""), setAssignAgentId(""), setApplyToMembers(!1), L(null), pe(""), wt(""), it(""), xt("active"), ht(!0), Fr([]), br(Yr.filter(ce => ce.is_default).map(ce => ce.id)), gr([]), W("create")
    }

    function Pr(ce) {
        u(ce.vendor_role ?? "standard"), h(ce.parent_vendor_id ?? ""), setAssignAgentId(ce.agent_id ?? ""), setApplyToMembers(!1), L(ce), wt(ce.email ?? ""), xt(ce.status), ht(ce.can_view_pool_accounts === !0), Wt(hbe(ce.account_policy_access)), rt(ce.account_policy_delegate === !0), Fr(Array.isArray(ce.policy_template_ids) ? [...ce.policy_template_ids] : []), br(Array.isArray(ce.cc_template_ids) ? [...ce.cc_template_ids] : []), gr(Array.isArray(ce.group_ids) ? [...ce.group_ids] : []), W("edit")
    }

    function Nr(ce) {
        L(ce), it(""), W("password")
    }
    const xn = p.useCallback(async (ce, Ot) => {
        const Ft = ++lr.current;
        Qn(!0), zr("");
        try {
            const Ht = new URLSearchParams({
                page: String(ce),
                limit: String(Op),
                available_for_vendor_assignment: "true"
            });
            Ot.trim() && Ht.set("q", Ot.trim());
            const In = await Q(`/admin/outbound-proxies?${Ht.toString()}`);
            if (Ft !== lr.current) return;
            mn(In.proxies ?? []), Cr(In.total ?? 0)
        } catch (Ht) {
            if (Ft !== lr.current) return;
            mn([]), Cr(0), zr(Yo(Ht, "代理列表加载失败"))
        } finally {
            Ft === lr.current && Qn(!1)
        }
    }, []);

    function Ms(ce) {
        En(ce), er(!1), vr(Array.isArray(ce.proxy_ids) ? [...ce.proxy_ids] : []), yt(""), os(""), se(1), xn(1, "")
    }

    function ps() {
        P || (lr.current += 1, En(null), vr([]), mn([]), Cr(0), zr(""))
    }

    function Si(ce) {
        ce.preventDefault();
        const Ot = pr.trim();
        yt(Ot), se(1), xn(1, Ot)
    }

    function Zi(ce) {
        ce < 1 || ce > Math.max(1, Math.ceil(Xt / Op)) || (se(ce), xn(ce, st))
    }

    function xs(ce) {
        const Ot = kr.map(Ft => Ft.id);
        vr(Ft => fbe(Ft, Ot, ce))
    }
    async function Ls() {
        var ce;
        if (Zt) {
            if (Tr || Ur) {
                Y({
                    message: "请先等待代理列表加载成功",
                    tone: "err"
                });
                return
            }
            I(!0);
            try {
                const Ot = await Q(`/admin/vendors/${Zt.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        proxy_ids: Ar,
                        proxy_assign_once: Jt
                    })
                });
                Y({
                    message: `已向 ${Zt.username} 分配 ${((ce=Ot.proxy_ids)==null?void 0:ce.length)??0} 个代理`,
                    tone: "ok"
                }), En(null), vr([]), await Ps()
            } catch (Ot) {
                Y({
                    message: Yo(Ot, "代理分配保存失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    async function _a(ce) {
        if (ce.preventDefault(), !!V) {
            if ((V === "create" || V === "edit") && (Rt || Be.length > 0)) {
                Y({
                    message: "请先等待授权选项加载成功",
                    tone: "err"
                });
                return
            }
            I(!0);
            try {
                V === "create" ? (await Q("/admin/vendors", {
                    method: "POST",
                    body: JSON.stringify({
                        username: q.trim(),
                        email: ke.trim(),
                        password: kt,
                        ...vendorPlatform ? ag ? {
                            vendor_role: o === "admin" ? "admin" : "standard"
                        } : {} : {
                            vendor_role: o,
                            parent_vendor_id: o === "standard" && d || null,
                            ...o !== "agent" && (o === "admin" || !d) ? {
                                agent_id: assignAgentId || null
                            } : {},
                            policy_template_ids: Xn,
                            cc_template_ids: on,
                            group_ids: cr,
                            can_view_pool_accounts: Hr
                        },
                        ...OI({
                            actor: ag ? "agent" : a ? "vendor_admin" : "admin",
                            choice: zt,
                            delegate: Ne,
                            vendorRole: o,
                            manage: jt
                        })
                    })
                }), Y({
                    message: vendorPlatform ? `${ag ? "下属供应商" : "子账号"}已创建，已复制当前可用的资源授权` : "供应商已创建；可在列表中点击“分配代理”授权",
                    tone: "ok"
                })) : V === "edit" && X ? (await Q(`/admin/vendors/${X.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        email: ke.trim(),
                        status: Cn,
                        ...vendorPlatform ? ag ? {
                            vendor_role: o === "admin" ? "admin" : "standard"
                        } : {} : {
                            vendor_role: o,
                            parent_vendor_id: o === "standard" && d || null,
                            ...o !== "agent" && (o === "admin" || !d) ? {
                                agent_id: assignAgentId || null
                            } : {},
                            policy_template_ids: Xn,
                            cc_template_ids: on,
                            group_ids: cr,
                            can_view_pool_accounts: Hr
                        },
                        ...!vendorPlatform && (X == null ? void 0 : X.vendor_role) === "agent" && applyToMembers && Cn !== X.status ? {
                            apply_status_to_members: !0
                        } : {},
                        ...OI({
                            actor: ag ? "agent" : a ? "vendor_admin" : "admin",
                            choice: zt,
                            delegate: Ne,
                            vendorRole: o,
                            manage: jt
                        })
                    })
                }), Y({
                    message: "供应商信息已保存",
                    tone: "ok"
                })) : V === "password" && X && (await Q(`/admin/vendors/${X.id}/password`, {
                    method: "POST",
                    body: JSON.stringify({
                        password: kt
                    })
                }), Y({
                    message: "登录密码已重置",
                    tone: "ok"
                })), W(null), L(null), it(""), Fr([]), gr([]), await Ps()
            } catch (Ot) {
                Y({
                    message: Yo(Ot, "操作失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    async function assignSelectedToAgent() {
        if (H.length === 0) return;
        I(!0);
        try {
            const ce = await Q("/admin/vendors/agent-assignment", {
                method: "POST",
                body: JSON.stringify({
                    vendor_ids: H,
                    agent_id: assignAgentId || null
                })
            });
            Y({
                message: `已调整 ${ce.changed} 个供应商的归属，${ce.children_followed} 个子供应商随上级一起调整`,
                tone: "ok"
            }), setAssignOpen(!1), await Ps()
        } catch (ce) {
            Y({
                message: Yo(ce, "调整归属失败"),
                tone: "err"
            })
        } finally {
            I(!1)
        }
    }
    async function ea(ce) {
        if (window.confirm(`确认删除供应商“${ce.username}”？

该供应商名下的账号与代理将收归平台，不会被删除。`)) {
            I(!0);
            try {
                await Q(`/admin/vendors/${ce.id}`, {
                    method: "DELETE"
                }), Y({
                    message: "供应商已删除，名下资源已收归平台",
                    tone: "ok"
                }), await Ps()
            } catch (Ft) {
                Y({
                    message: Yo(Ft, "删除失败"),
                    tone: "err"
                })
            } finally {
                I(!1)
            }
        }
    }
    const ki = V === "create" ? ag ? "新建下属供应商" : a ? "新建子账号" : "新建供应商" : V === "edit" ? `编辑 ${(X==null?void 0:X.username)??""}` : `重置 ${(X==null?void 0:X.username)??""} 的密码`,
        gs = kr.map(ce => ce.id),
        ta = mbe(Ar, gs),
        Vs = p.useMemo(() => yK(m, Et, ne).filter(ce => !ownerFilter || (ownerFilter === "none" ? !ce.agent_id && ce.vendor_role !== "agent" : ce.agent_id === ownerFilter || ce.id === ownerFilter)), [m, Et, ne, ownerFilter]),
        Gt = p.useMemo(() => wK(Vs, ue, Me), [Vs, ue, Me]),
        Dn = p.useMemo(() => Ek({
            q: Et,
            role: ne,
            page: Gt.page,
            pageSize: Gt.pageSize,
            selected: H
        }), [Et, ne, Gt.page, Gt.pageSize, H]),
        Ni = gf.filter(ce => !sj.includes(ce));
    const ownerAgentLabel = p.useMemo(() => {
        if (ag) return i && i.username ? i.username : "不归属总代理";
        if (o === "standard" && d) {
            const ce = m.find(Ot => Ot.id === d);
            return ce && ce.agent_name ? ce.agent_name : "不归属总代理";
        }
        const ce = m.find(Ot => Ot.id === assignAgentId);
        return ce ? ce.username : "不归属总代理";
    }, [ag, i, o, d, assignAgentId, m]);
    p.useEffect(() => {
        const ce = Dn.startsWith("?") ? Dn.slice(1) : Dn;
        t.toString() !== ce && r(ce, {
            replace: !0
        })
    }, [Dn, t, r]), p.useEffect(() => {
        Gt.page !== ue && ye(Gt.page)
    }, [ue, Gt.page]);
    async function hi(ce) {
        if (H.length === 0) {
            Y({
                message: "请先勾选要导出的供应商",
                tone: "err"
            });
            return
        }
        mt(!0);
        try {
            const Ot = await c4("/admin/vendors/export", {
                method: "POST",
                body: JSON.stringify({
                    kind: ce,
                    vendor_ids: H,
                    ...Z === "all" ? {
                        range: "all"
                    } : Z === "custom" ? {
                        from: Ue,
                        to: $e
                    } : {
                        date: Te,
                        start_hour: Number(Ct),
                        end_hour: Number(dt)
                    }
                })
            });
            vbe(`vendor-${ce}-${Z==="all"?"all":Z==="custom"?`${Ue}-${$e}`:Te}.csv`, Ot), Y({
                message: ce === "details" ? "时间段明细已导出" : "供应商额度已导出",
                tone: "ok"
            }), _e(!1)
        } catch (Ot) {
            Y({
                message: Yo(Ot, "导出失败"),
                tone: "err"
            })
        } finally {
            mt(!1)
        }
    }

    function Mi(ce, Ot) {
        sj.includes(ce) || tr(Ft => ij(Ot ? [...Ft, ce] : Ft.filter(Ht => Ht !== ce)))
    }

    function ar(ce) {
        return Je.includes(ce)
    }
    return n.jsxs("div", {
        className: "mx-auto w-full min-w-0 max-w-[1200px] space-y-6",
        children: [O && n.jsx("div", {
            className: "sticky top-0 z-40 -mx-4 mb-1 h-0.5 overflow-hidden bg-[var(--rule)] sm:-mx-6",
            children: n.jsx("div", {
                className: "h-full w-full origin-left animate-pulse bg-[var(--accent)]"
            })
        }), n.jsxs("header", {
            className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: ag ? "下属供应商管理" : a ? "子账号管理" : "供应商管理"
                }), n.jsxs("p", {
                    className: "mt-1 text-[13px] text-[var(--mute)]",
                    children: [ag ? "管理归属你的供应商管理员、独立供应商及其子供应商；身份、上级和归属由平台管理员调整，下方统计只汇总下属" : a ? "管理直属普通供应商；下方统计仅汇总子账号，含自身的总用量请查看用量统计" : "管理供应商身份、上下级关系、归属总代理及资源授权", " · ", Et.trim() || ne !== "all" ? `筛选 ${Vs.length} / 全部 ${m.length}` : `共 ${m.length} 个`, O ? " · 金额加载中" : ""]
                })]
            }), n.jsxs("div", {
                className: "flex flex-wrap gap-2",
                children: [n.jsx(F, {
                    disabled: k || O,
                    onClick: () => void Ps(),
                    children: "刷新列表"
                }), n.jsxs(F, {
                    variant: "default",
                    disabled: H.length === 0,
                    onClick: () => _e(!0),
                    children: ["批量导出", H.length ? ` · ${H.length}` : ""]
                }), !vendorPlatform && n.jsxs(F, {
                    variant: "default",
                    disabled: H.length === 0,
                    onClick: () => {
                        setAssignAgentId(""), setAssignOpen(!0)
                    },
                    children: ["更改归属", H.length ? ` · ${H.length}` : ""]
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: Zr,
                    children: ag ? "新建下属供应商" : a ? "新建子账号" : "新建供应商"
                })]
            })]
        }), n.jsxs("div", {
            className: "rounded border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-2",
            children: [n.jsx("p", {
                className: "text-[12px]",
                children: "累计创建包含已归档账号，按首次创建时的供应商和母账号归属统计；转移或删除子账号不改变历史数量。"
            }), vendorPlatform && n.jsxs(n.Fragment, {
                children: [n.jsx("p", {
                    className: "text-[12px] text-[var(--mute)]",
                    children: "我的累计创建"
                }), n.jsx(ck, {
                    counts: g
                })]
            }), _ && (_.owner_unknown > 0 || _.parent_unknown > 0) && n.jsxs("p", {
                className: "text-[12px] text-[var(--warn)]",
                children: ["全站历史归属未知 ", _.owner_unknown.toLocaleString(), " 个 · 母账号归属待核实 ", _.parent_unknown.toLocaleString(), " 个。未核实的归属不计入对应统计。"]
            })]
        }), M && n.jsxs("p", {
            role: "alert",
            className: "text-xs text-[var(--err)]",
            children: [M, "；已保留当前列表，请手动刷新。"]
        }), S && n.jsxs("div", {
            role: "alert",
            className: "flex items-center gap-3 text-xs text-[var(--err)]",
            children: [n.jsxs("span", {
                children: [S, "；已保留供应商列表和上次成功的统计，未获取的金额显示为 —。"]
            }), n.jsx(F, {
                size: "sm",
                disabled: k || O,
                onClick: () => void Ps(!0),
                children: "重试用量统计"
            })]
        }), n.jsx(dx, {
            usage: y ? BV(m.map(ce => ce.model_usage)) : null,
            generatedAt: y,
            loading: k || O,
            error: z,
            message: R,
            scopeLabel: "全部已加载供应商（不随分页或搜索变化）",
            onRefresh: () => void Ps(!0, !0)
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "搜索",
                children: n.jsx(ge, {
                    "aria-label": "搜索供应商",
                    value: Et,
                    onChange: ce => {
                        gt(ce.target.value), ye(1)
                    },
                    placeholder: "用户名 / 邮箱 / 身份 / 上级…"
                })
            }), !vendorPlatform && n.jsx(te, {
                label: "身份",
                children: n.jsxs(nt, {
                    "aria-label": "筛选供应商身份",
                    value: ne,
                    onChange: ce => {
                        je(ce.target.value), ye(1)
                    },
                    children: [n.jsx("option", {
                        value: "all",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "agent",
                        children: "总代理"
                    }), n.jsx("option", {
                        value: "admin",
                        children: "供应商管理员"
                    }), n.jsx("option", {
                        value: "standard",
                        children: "普通供应商"
                    })]
                })
            }), !vendorPlatform && n.jsx(te, {
                label: "归属",
                children: n.jsxs(nt, {
                    "aria-label": "筛选归属总代理",
                    value: ownerFilter,
                    onChange: ce => {
                        setOwnerFilter(ce.target.value), ye(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部归属"
                    }), n.jsx("option", {
                        value: "none",
                        children: "未归属总代理"
                    }), m.filter(ce => ce.vendor_role === "agent").map(ce => n.jsx("option", {
                        value: ce.id,
                        children: ce.username
                    }, ce.id))]
                })
            }), n.jsx(te, {
                label: "每页",
                children: n.jsx(nt, {
                    "aria-label": "每页条数",
                    value: String(Me),
                    onChange: ce => {
                        Re(Number(ce.target.value) || ox), ye(1)
                    },
                    children: kk.map(ce => n.jsx("option", {
                        value: ce,
                        children: ce
                    }, ce))
                })
            }), n.jsxs("div", {
                className: "ml-auto flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: Et.trim() || ne !== "all" ? `${Vs.length} / ${m.length}` : `${m.length} 条`
                }), n.jsxs("div", {
                    className: "relative",
                    children: [n.jsx(F, {
                        variant: "default",
                        size: "sm",
                        onClick: () => xr(ce => !ce),
                        children: "列"
                    }), sr && n.jsxs("div", {
                        className: "absolute right-0 top-[calc(100%+4px)] z-30 w-[220px] border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] rounded p-2",
                        children: [n.jsx("div", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] px-1 pb-1",
                            children: "显示列"
                        }), n.jsx("div", {
                            className: "grid grid-cols-1 gap-1",
                            children: Ni.map(ce => n.jsx(bt, {
                                label: mK[ce],
                                checked: Je.includes(ce),
                                onChange: Ot => Mi(ce, Ot.target.checked)
                            }, ce))
                        })]
                    })]
                })]
            })]
        }), n.jsx("div", {
            className: "w-full min-w-0 overflow-x-auto overscroll-x-contain rounded border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsxs("table", {
                className: "w-full whitespace-nowrap border-collapse text-[12px]",
                style: {
                    minWidth: bK(Je.length)
                },
                children: [n.jsx("thead", {
                    children: n.jsxs("tr", {
                        className: "border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: [n.jsx("th", {
                            className: "px-3 py-2",
                            children: n.jsx(bt, {
                                "aria-label": "全选当前页",
                                checked: Gt.items.length > 0 && Gt.items.every(ce => H.includes(ce.id)),
                                onChange: ce => {
                                    const Ot = Gt.items.map(Ft => Ft.id);
                                    re(Ft => ce.target.checked ? [...new Set([...Ft, ...Ot])] : Ft.filter(Ht => !Ot.includes(Ht)))
                                }
                            })
                        }), ar("username") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "用户名"
                        }), ar("role") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "身份 / 上级"
                        }), ar("email") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "邮箱"
                        }), ar("status") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "状态"
                        }), ar("account_count") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "名下账号数"
                        }), ar("creation_counts") && n.jsx("th", {
                            className: "px-3 py-2 text-left",
                            children: "累计创建（含归档）"
                        }), ar("proxy_count") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "名下代理数"
                        }), ar("today_cost") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "今日消耗"
                        }), ar("cost_7d") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "7d 消耗"
                        }), ar("cost_30d") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "30d 消耗"
                        }), ar("opus_usage") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "Opus 已用额度"
                        }), ar("fable_usage") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "Fable 已用额度"
                        }), ar("created_at") && n.jsx("th", {
                            className: "px-3 py-2",
                            children: "创建时间"
                        }), ar("action") && n.jsx("th", {
                            className: "px-3 py-2 text-right",
                            children: "操作"
                        })]
                    })
                }), n.jsxs("tbody", {
                    children: [Gt.items.map(ce => {
                        var Ot, Ft, Ht;
                        return n.jsxs("tr", {
                            className: "border-b border-[var(--rule)] last:border-b-0",
                            children: [n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(bt, {
                                    "aria-label": `选择 ${ce.username}`,
                                    checked: H.includes(ce.id),
                                    onChange: () => re(In => jK(In, ce.id))
                                })
                            }), ar("username") && n.jsx("td", {
                                className: "px-3 py-3 font-medium text-[var(--ink)]",
                                children: n.jsx("button", {
                                    type: "button",
                                    className: "hover:underline",
                                    onClick: () => e(vA(ce.id, Dn)),
                                    children: ce.username
                                })
                            }), ar("role") && n.jsxs("td", {
                                className: "px-3 py-3",
                                children: [my(ce.vendor_role), n.jsx("div", {
                                    className: "text-[11px] text-[var(--ink-3)]",
                                    children: ce.parent_vendor_name ? `上级：${ce.parent_vendor_name}` : "无上级"
                                    }), (!vendorPlatform || ce.vendor_role === "agent") && n.jsx("div", {
                                    className: "text-[11px] text-[var(--ink-3)]",
                                    children: vendorOwnershipLine(ce)
                                })]
                            }), ar("email") && n.jsx("td", {
                                className: "px-3 py-3 font-mono text-[var(--ink-2)]",
                                children: ce.email || "—"
                            }), ar("status") && n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(he, {
                                    tone: ce.status === "active" ? "ok" : "warn",
                                    children: ce.status === "active" ? "正常" : "已停用"
                                })
                            }), ar("account_count") && n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono tabular-nums",
                                children: ce.account_count
                            }), ar("creation_counts") && n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(ck, {
                                    counts: ce.creation_counts
                                })
                            }), ar("proxy_count") && n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono tabular-nums",
                                children: ce.proxy_count
                            }), ar("today_cost") && n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono tabular-nums",
                                children: Gw((Ot = ce.usage) == null ? void 0 : Ot.today_cost)
                            }), ar("cost_7d") && n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono tabular-nums",
                                children: Gw((Ft = ce.usage) == null ? void 0 : Ft.cost_7d)
                            }), ar("cost_30d") && n.jsx("td", {
                                className: "px-3 py-3 text-right font-mono tabular-nums",
                                children: Gw((Ht = ce.usage) == null ? void 0 : Ht.cost_30d)
                            }), ar("opus_usage") && n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(_f, {
                                    usage: ce.model_usage,
                                    model: "opus",
                                    generatedAt: y
                                })
                            }), ar("fable_usage") && n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsx(_f, {
                                    usage: ce.model_usage,
                                    model: "fable",
                                    generatedAt: y
                                })
                            }), ar("created_at") && n.jsx("td", {
                                className: "px-3 py-3 font-mono text-[var(--ink-3)]",
                                children: xbe(ce.created_at)
                            }), ar("action") && n.jsx("td", {
                                className: "px-3 py-3",
                                children: n.jsxs("div", {
                                    className: "flex justify-end gap-1",
                                    children: [n.jsx(F, {
                                        size: "sm",
                                        variant: "ghost",
                                        disabled: P,
                                        onClick: () => e(vA(ce.id, Dn)),
                                        children: "详情"
                                    }), n.jsx(F, {
                                        size: "sm",
                                        variant: "ghost",
                                        disabled: P,
                                        onClick: () => e(_4(ce.id, Dn)),
                                        children: "查看用量"
                                    }), !vendorPlatform && n.jsx(F, {
                                        size: "sm",
                                        variant: "ghost",
                                        disabled: P,
                                        onClick: () => Ms(ce),
                                        children: "分配代理"
                                    }), n.jsx(F, {
                                        size: "sm",
                                        variant: "ghost",
                                        disabled: P,
                                        onClick: () => Pr(ce),
                                        children: "编辑"
                                    }), n.jsx(F, {
                                        size: "sm",
                                        variant: "ghost",
                                        disabled: P,
                                        onClick: () => Nr(ce),
                                        children: "重置密码"
                                    }), n.jsx(F, {
                                        size: "sm",
                                        variant: "danger",
                                        disabled: P,
                                        onClick: () => void ea(ce),
                                        children: "删除"
                                    })]
                                })
                            })]
                        }, ce.id)
                    }), !k && m.length === 0 && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: Je.length + 1,
                            className: "px-3 py-10 text-center text-[var(--ink-3)]",
                            children: "还没有供应商。新建后即可为其分配账号与代理。"
                        })
                    }), !k && m.length > 0 && Vs.length === 0 && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: Je.length + 1,
                            className: "px-3 py-10 text-center text-[var(--ink-3)]",
                            children: "没有匹配的供应商"
                        })
                    }), k && n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: Je.length + 1,
                            className: "px-3 py-10 text-center text-[var(--ink-3)]",
                            children: "加载中…"
                        })
                    })]
                })]
            })
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--ink-3)]",
            children: [n.jsxs("span", {
                children: ["第 ", Gt.page, " / ", Gt.totalPages, " 页 · ", Gt.total, " 条"]
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    disabled: Gt.page <= 1,
                    onClick: () => ye(Gt.page - 1),
                    children: "上一页"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    disabled: Gt.page >= Gt.totalPages,
                    onClick: () => ye(Gt.page + 1),
                    children: "下一页"
                })]
            })]
        }), n.jsx(ir, {
            open: We,
            title: "批量导出",
            onClose: () => {
                ct || _e(!1)
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: ct,
                    onClick: () => _e(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "default",
                    disabled: ct,
                    onClick: () => void hi("summary"),
                    children: "导出供应商额度"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: ct,
                    onClick: () => void hi("details"),
                    children: "导出时间段明细"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("p", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: ["已选 ", H.length, " 个供应商，可导出全部历史或自定义日期范围。"]
                }), n.jsx(te, {
                    label: "导出范围",
                    children: n.jsxs(nt, {
                        value: Z,
                        onChange: ce => le(ce.target.value),
                        children: [n.jsx("option", {
                            value: "day",
                            children: "单日／小时"
                        }), n.jsx("option", {
                            value: "custom",
                            children: "自定义日期"
                        }), n.jsx("option", {
                            value: "all",
                            children: "全部历史"
                        })]
                    })
                }), Z === "custom" && n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "开始日期",
                        children: n.jsx(ge, {
                            type: "date",
                            value: Ue,
                            onChange: ce => Ze(ce.target.value)
                        })
                    }), n.jsx(te, {
                        label: "结束日期",
                        children: n.jsx(ge, {
                            type: "date",
                            value: $e,
                            onChange: ce => Qe(ce.target.value)
                        })
                    })]
                }), Z === "day" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "导出日期",
                        children: n.jsx(ge, {
                            type: "date",
                            value: Te,
                            onChange: ce => De(ce.target.value)
                        })
                    }), n.jsxs("div", {
                        className: "grid grid-cols-2 gap-3",
                        children: [n.jsx(te, {
                            label: "开始小时",
                            children: n.jsx(ge, {
                                type: "number",
                                min: 0,
                                max: 23,
                                value: Ct,
                                onChange: ce => ve(ce.target.value)
                            })
                        }), n.jsx(te, {
                            label: "结束小时",
                            children: n.jsx(ge, {
                                type: "number",
                                min: 1,
                                max: 24,
                                value: dt,
                                onChange: ce => Ut(ce.target.value)
                            })
                        })]
                    })]
                })]
            })
        }), n.jsx(ir, {
            open: assignOpen,
            title: "更改归属总代理",
            onClose: () => {
                P || setAssignOpen(!1)
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: P,
                    onClick: () => setAssignOpen(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: P,
                    onClick: () => void assignSelectedToAgent(),
                    children: P ? "保存中…" : "确认调整"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("p", {
                    className: "text-[13px] text-[var(--ink-2)]",
                    children: ["已选 ", H.length, " 个供应商。供应商管理员的子供应商会一起调整；子供应商和总代理不能单独调整归属，选中它们时整批不会保存。"]
                }), n.jsx(te, {
                    label: "归属总代理",
                    children: n.jsxs(nt, {
                        value: assignAgentId,
                        onChange: ce => setAssignAgentId(ce.target.value),
                        children: [n.jsx("option", {
                            value: "",
                            children: "移出总代理（不归属）"
                        }), m.filter(ce => ce.vendor_role === "agent" && ce.status === "active").map(ce => n.jsx("option", {
                            value: ce.id,
                            children: ce.username
                        }, ce.id))]
                    })
                })]
            })
        }), n.jsx(ir, {
            open: V !== null,
            title: ki,
            onClose: wn,
            size: V === "create" || V === "edit" ? "lg" : "md",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: P,
                    onClick: wn,
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    type: "submit",
                    form: "vendor-form",
                    disabled: P || (V === "create" || V === "edit") && (Rt || Be.length > 0),
                    children: P ? "保存中…" : V === "password" ? "重置密码" : "保存"
                })]
            }),
            children: n.jsxs("form", {
                id: "vendor-form",
                className: "space-y-4",
                onSubmit: ce => void _a(ce),
                children: [V === "create" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "用户名",
                        children: n.jsx(ge, {
                            required: !0,
                            autoFocus: !0,
                            value: q,
                            onChange: ce => pe(ce.target.value),
                            placeholder: "vendor-name"
                        })
                    }), n.jsx(te, {
                        label: "邮箱",
                        children: n.jsx(ge, {
                            required: !0,
                            type: "email",
                            value: ke,
                            onChange: ce => wt(ce.target.value),
                            placeholder: "vendor@example.com"
                        })
                    }), n.jsx(te, {
                        label: "初始密码",
                        hint: "至少 8 个字符",
                        children: n.jsx(ge, {
                            required: !0,
                            type: "password",
                            minLength: 8,
                            value: kt,
                            onChange: ce => it(ce.target.value),
                            autoComplete: "new-password"
                        })
                    })]
                }), V === "edit" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "用户名",
                        hint: "供应商用户名创建后不可修改",
                        children: n.jsx(ge, {
                            value: (X == null ? void 0 : X.username) ?? "",
                            disabled: !0
                        })
                    }), n.jsx(te, {
                        label: "邮箱",
                        children: n.jsx(ge, {
                            required: !0,
                            autoFocus: !0,
                            type: "email",
                            value: ke,
                            onChange: ce => wt(ce.target.value)
                        })
                    }), n.jsx(te, {
                        label: "状态",
                        children: n.jsxs(nt, {
                            value: Cn,
                            onChange: ce => xt(ce.target.value),
                            children: [n.jsx("option", {
                                value: "active",
                                children: "正常"
                            }), n.jsx("option", {
                                value: "suspended",
                                children: "停用"
                            })]
                        })
                    }), !vendorPlatform && (X == null ? void 0 : X.vendor_role) === "agent" && Cn !== X.status && n.jsx(te, {
                        label: "名下供应商",
                        hint: `名下共 ${X.agent_member_count ?? 0} 个供应商（含子供应商）。不勾选时只${Cn === "suspended" ? "停用" : "启用"}总代理自己，名下供应商照常工作。`,
                        children: n.jsx(bt, {
                            label: `同时${Cn === "suspended" ? "停用" : "启用"}名下全部供应商`,
                            checked: applyToMembers,
                            onChange: ce => setApplyToMembers(ce.target.checked)
                        })
                    })]
                }), a && V === "create" && n.jsx("p", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "子账号身份为普通供应商。创建时复制你当前可用的分组、策略模板、CC 模板及代理授权；后续授权由平台管理员调整。子账号只能查看和管理自己上的号，不能创建下级。"
                }), ag && V === "create" && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "供应商身份",
                        hint: "新建的供应商自动归属你。供应商管理员可以再建自己的子供应商。",
                        children: n.jsxs(nt, {
                            value: o === "admin" ? "admin" : "standard",
                            onChange: ce => u(ce.target.value),
                            children: [n.jsx("option", {
                                value: "standard",
                                children: "普通供应商"
                            }), n.jsx("option", {
                                value: "admin",
                                children: "供应商管理员"
                            })]
                        })
                    }), n.jsx("p", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: "创建时复制你当前可用的分组、策略模板、CC 模板及代理授权；后续授权、身份和归属由平台管理员调整。"
                    })]
                }), !a && !ag && (V === "create" || V === "edit") && n.jsxs(n.Fragment, {
                    children: [n.jsx(te, {
                        label: "供应商身份",
                        children: n.jsxs(nt, {
                            value: o,
                            onChange: ce => {
                                u(ce.target.value), h(""), ce.target.value === "agent" && setAssignAgentId("")
                            },
                            children: [n.jsx("option", {
                                value: "standard",
                                children: "普通供应商"
                            }), n.jsx("option", {
                                value: "admin",
                                children: "供应商管理员"
                            }), n.jsx("option", {
                                value: "agent",
                                children: "总代理"
                            })]
                        })
                    }), o !== "agent" && (o === "standard" && d ? n.jsx(te, {
                            label: "归属总代理",
                            hint: "子供应商跟随上级的归属；要调整请修改它的供应商管理员。",
                            children: n.jsx(ge, {
                                value: ownerAgentLabel,
                                disabled: !0
                            })
                        }) : n.jsx(te, {
                            label: "归属总代理",
                            hint: o === "admin" ? "可选；改归属时他的子供应商会一起过去。总代理可以查看并管理名下全部供应商。" : "可选；总代理可以查看并管理名下全部供应商。",
                            children: n.jsxs(nt, {
                                value: assignAgentId,
                                onChange: ce => setAssignAgentId(ce.target.value),
                                children: [n.jsx("option", {
                                    value: "",
                                    children: "不归属总代理"
                                }), m.filter(ce => ce.vendor_role === "agent" && (ce.status === "active" || ce.id === assignAgentId)).map(ce => n.jsxs("option", {
                                    value: ce.id,
                                    children: [ce.username, ce.status !== "active" ? "（已停用）" : ""]
                                }, ce.id))]
                            })
                    })), o === "standard" && n.jsx(te, {
                        label: "上级供应商",
                        hint: "可选；上级可以查看该供应商的账号与用量，并管理其登录信息和状态",
                        children: n.jsxs(nt, {
                            value: d,
                            onChange: ce => h(ce.target.value),
                            children: [n.jsx("option", {
                                value: "",
                                children: "无上级（独立供应商）"
                            }), m.filter(ce => ce.vendor_role === "admin" && ce.id !== (X == null ? void 0 : X.id)).map(ce => n.jsx("option", {
                                value: ce.id,
                                children: ce.username
                            }, ce.id))]
                        })
                        }), n.jsx(te, {
                        label: "账号池可见范围",
                        hint: "勾选后可查看全平台可用账号、总池 RPM 和总池并发；不勾选只看自己的。供应商管理员即使不勾选也能看子账号的可用账号。",
                        children: n.jsx(bt, {
                            label: "查看总可用账号",
                            checked: Hr,
                            onChange: ce => ht(ce.target.checked)
                        })
                    }), n.jsx(te, {
                        label: "账号策略权限",
                        hint: `看不到 / 只能查看 / 可查看和调整 RPM、TPM、并发与会话上限。${o==="standard"&&d?"子供应商永远不超过上级。":""}${V==="edit"&&(X!=null&&X.effective_account_policy_access)?`当前实际：${BB(X.effective_account_policy_access)}`:""}`,
                        children: n.jsx(nt, {
                            value: zt,
                            onChange: ce => Wt(ce.target.value),
                            children: DI({
                                actor: "admin",
                                hasParent: o === "standard" && !!d
                            }).map(ce => n.jsx("option", {
                                value: ce.value,
                                children: ce.label
                            }, ce.value))
                        })
                        }), (o === "admin" || o === "agent") && n.jsx(te, {
                            label: o === "agent" ? "下属权限" : "子供应商权限",
                            hint: o === "agent" ? "勾选后，他可以给名下供应商设置账号策略权限（不能超过他自己的档位），并能把这项授权下放给名下的供应商管理员。" : "勾选后，他可以给自己的子供应商单独设置账号策略权限（不能超过他自己的档位）；不勾选时子供应商跟随他或由平台管理员设置。",
                        children: n.jsx(bt, {
                                label: o === "agent" ? "允许他给名下供应商配置账号策略权限" : "允许他给子供应商配置账号策略权限",
                            checked: Ne,
                            onChange: ce => rt(ce.target.checked)
                        })
                    })]
                }), vendorPlatform && (V === "create" || V === "edit") && (jt != null && jt.can_delegate ? n.jsxs(te, {
                    label: "账号策略权限",
                    hint: `不能超过你自己的权限（${BB(jt.ceiling)}）。${V==="edit"&&(X!=null&&X.effective_account_policy_access)?`当前实际：${BB(X.effective_account_policy_access)}`:""}`,
                    children: [n.jsx(nt, {
                        value: zt,
                        onChange: ce => Wt(ce.target.value),
                        children: DI({
                            actor: ag ? "agent" : "vendor_admin",
                            hasParent: ag ? !!(X && X.parent_vendor_id) : !0,
                            ceiling: jt.ceiling,
                            current: V === "edit" ? zt : void 0
                        }).map(ce => n.jsx("option", {
                            value: ce.value,
                            children: ce.label
                        }, ce.value))
                    }), ag && o === "admin" && n.jsx(bt, {
                        label: "允许他给子供应商配置账号策略权限",
                        checked: Ne,
                        onChange: ce => rt(ce.target.checked)
                    })]
                }) : V === "edit" && (X != null && X.effective_account_policy_access) ? n.jsxs("p", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: ["账号策略权限：", BB(X.effective_account_policy_access), "（由平台管理员配置）"]
                }) : null), !a && !ag && (V === "create" || V === "edit") && n.jsxs("div", {
                    className: "grid gap-4 border-t border-[var(--rule)] pt-4 sm:grid-cols-2",
                    children: [Be && n.jsxs("div", {
                        className: "flex items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[11px] text-[var(--err)] sm:col-span-2",
                        children: [n.jsxs("span", {
                            children: ["授权选项加载失败：", Be]
                        }), n.jsx(F, {
                            type: "button",
                            size: "sm",
                            variant: "ghost",
                            onClick: () => void di(),
                            children: "重试"
                        })]
                    }), n.jsx(te, {
                        label: `策略模板 · 已选 ${Xn.length}`,
                        hint: "选中后供应商即可见并可使用；创建、编辑时均可调整，支持多选",
                        children: Rt ? n.jsx(yB, {}) : Bt.length === 0 ? n.jsx(bB, {
                            children: "暂无可选策略模板"
                        }) : n.jsx(_B, {
                            children: Bt.map(ce => n.jsx(bt, {
                                label: ce.name,
                                checked: Xn.includes(ce.id),
                                onChange: Ot => Fr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id)),
                                title: ce.description ?? void 0
                            }, ce.id))
                        })
                    }), n.jsx(te, {
                        label: `CC 伪装模板 · 已选 ${on.length}`,
                        hint: "供应商上号时只能从已授权模板中选择；新建供应商默认勾选系统默认模板，支持多选",
                        children: Rt ? n.jsx(yB, {}) : Yr.length === 0 ? n.jsx(bB, {
                            children: "暂无可选 CC 伪装模板"
                        }) : n.jsx(_B, {
                            children: Yr.map(ce => n.jsx(bt, {
                                label: `${ce.name}${ce.is_default?" · 默认":""}`,
                                checked: on.includes(ce.id),
                                onChange: Ot => br(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id)),
                                title: ce.description ?? void 0
                            }, ce.id))
                        })
                    }), n.jsx(te, {
                        label: `账号分组 · 已选 ${cr.length}`,
                        hint: "新增授权会自动开放；已授权但全局暂停的分组需在分组管理中恢复，支持多选",
                        children: Rt ? n.jsx(yB, {}) : mr.length === 0 ? n.jsx(bB, {
                            children: "暂无可选账号分组"
                        }) : n.jsx(_B, {
                            children: mr.map(ce => n.jsx(bt, {
                                label: `${ce.name}${ce.vendor_assignable?"":" · 全局暂停"}`,
                                className: ce.vendor_assignable ? "" : "text-[var(--warn)]",
                                checked: cr.includes(ce.id),
                                onChange: Ot => gr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id))
                            }, ce.id))
                        })
                    })]
                }), V === "password" && n.jsx(te, {
                    label: "新密码",
                    hint: "至少 8 个字符；保存后旧密码立即失效",
                    children: n.jsx(ge, {
                        required: !0,
                        autoFocus: !0,
                        type: "password",
                        minLength: 8,
                        value: kt,
                        onChange: ce => it(ce.target.value),
                        autoComplete: "new-password"
                    })
                })]
            })
        }), n.jsx(ir, {
            open: Zt !== null,
            title: `分配代理 · ${(Zt==null?void 0:Zt.username)??""}`,
            onClose: ps,
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: P,
                    onClick: ps,
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: P || Tr || Ur.length > 0,
                    onClick: () => void Ls(),
                    children: P ? "保存中…" : "保存代理分配"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("p", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: ["按名称、IP 或端口检索代理；每页只加载 ", Op, " 条。同一代理 IP 可分配给多个供应商，供应商自行导入的代理不在此处显示。"]
                }), n.jsxs("form", {
                    className: "flex gap-2",
                    onSubmit: Si,
                    children: [n.jsx(ge, {
                        "aria-label": "搜索可分配代理",
                        value: pr,
                        onChange: ce => os(ce.target.value),
                        placeholder: "名称、IP 或端口"
                    }), n.jsx(F, {
                        type: "submit",
                        variant: "ghost",
                        disabled: Tr,
                        children: "搜索"
                    })]
                }), Ur && n.jsxs("div", {
                    className: "flex items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[11px] text-[var(--err)]",
                    children: [n.jsxs("span", {
                        children: ["代理列表加载失败：", Ur]
                    }), n.jsx(F, {
                        type: "button",
                        size: "sm",
                        variant: "ghost",
                        disabled: Tr,
                        onClick: () => void xn(Qt, st),
                        children: "重试"
                    })]
                }), n.jsxs("div", {
                    className: "flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["匹配 ", Xt, " 个代理 · 第 ", Qt, " / ", Math.max(1, Math.ceil(Xt / Op)), " 页"]
                    }), n.jsxs("div", {
                        className: "flex items-center gap-3",
                        children: [n.jsx(bt, {
                            label: `全选当页（${gs.length}）`,
                            "aria-label": "全选当页 IP",
                            checked: ta,
                            disabled: P || Tr || gs.length === 0,
                            onChange: ce => xs(ce.target.checked)
                        }), n.jsx(F, {
                            size: "sm",
                            variant: "ghost",
                            disabled: P || Ar.length === 0,
                            onClick: () => vr([]),
                            children: "清空已选"
                        })]
                    })]
                }), n.jsx(bt, {
                    label: "本次新增代理分配后，不再出现在管理员可分配列表",
                    checked: Jt,
                    disabled: P,
                    onChange: ce => er(ce.target.checked)
                }), n.jsx("p", {
                    className: "text-xs text-muted-foreground",
                    children: "已做一次性分配的代理不会再次出现；撤销授权后也不重新开放分配。现有授权保持不变。"
                }), n.jsx(te, {
                    label: `共享代理 · 已选 ${Ar.length}`,
                    children: Tr ? n.jsx(yB, {}) : kr.length === 0 ? n.jsx(bB, {
                        children: "没有匹配的出站代理"
                    }) : n.jsx(_B, {
                        children: kr.map(ce => n.jsx(bt, {
                            label: ce.name,
                            checked: Ar.includes(ce.id),
                            onChange: Ot => vr(Ft => Ot.target.checked ? [...Ft, ce.id] : Ft.filter(Ht => Ht !== ce.id)),
                            title: ce.display_url
                        }, ce.id))
                    })
                }), n.jsxs("div", {
                    className: "flex justify-end gap-2",
                    children: [n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        disabled: Tr || Qt <= 1,
                        onClick: () => Zi(Qt - 1),
                        children: "上一页"
                    }), n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        disabled: Tr || Qt >= Math.max(1, Math.ceil(Xt / Op)),
                        onClick: () => Zi(Qt + 1),
                        children: "下一页"
                    })]
                })]
            })
        }), n.jsx(pbe, {
            toast: $,
            onClose: () => Y(null)
        })]
    })
}

function _B({
    children: e
}) {
    return n.jsx("div", {
        className: "grid max-h-44 gap-2 overflow-y-auto rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] p-3 sm:grid-cols-2",
        children: e
    })
}

function yB() {
    return n.jsx("div", {
        className: "rounded-[4px] border border-dashed border-[var(--rule)] px-3 py-4 text-center text-[11px] text-[var(--ink-3)]",
        children: "加载中…"
    })
}

function bB({
    children: e
}) {
    return n.jsx("div", {
        className: "rounded-[4px] border border-dashed border-[var(--rule)] px-3 py-4 text-center text-[11px] text-[var(--ink-3)]",
        children: e
    })
}

function Kw(e) {
    const t = Number(e);
    return `$${(Number.isFinite(t)?t:0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`
}

function ybe(e) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    })
}
