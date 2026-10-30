function Uee({
    onToast: e
}) {
    var gt;
    const t = Or(ne => ne.user),
        r = Mk(t),
        s = si(t),
        i = (t == null ? void 0 : t.role) === "admin",
        a = ai(),
        [o, u] = p.useState([]),
        [d, h] = p.useState(1),
        [m, x] = p.useState(0),
        [g, B] = p.useState(!0),
        [_, b] = p.useState(""),
        [y, j] = p.useState(""),
        [k, D] = p.useState(""),
        [O, N] = p.useState(""),
        [S, E] = p.useState(""),
        [M, A] = p.useState(!1),
        [z, G] = p.useState(""),
        [R, K] = p.useState(!1),
        [P, I] = p.useState([]),
        [$, Y] = p.useState(() => new Set),
        [V, W] = p.useState(null),
        X = p.useRef(!1),
        [L, H] = p.useState(!1),
        [re, ue] = p.useState([]),
        [ye, Me] = p.useState(0),
        [Re, We] = p.useState(() => new Set),
        [_e, Te] = p.useState(!1),
        [De, Z] = p.useState([]),
        [le, Ue] = p.useState(() => new Set),
        [Ze, $e] = p.useState(!1),
        [Qe, Ct] = p.useState("0"),
        [ve, dt] = p.useState("0"),
        [Ut, ct] = p.useState(!1),
        [mt, q] = p.useState(!1),
        [pe, ke] = p.useState(null),
        [wt, kt] = p.useState([]),
        [it, Cn] = p.useState([]),
        [xt, Hr] = p.useState(!1),
        [ht, zt] = p.useState(!1),
        [Wt, Ne] = p.useState(!1),
        [rt, jt] = p.useState(!1),
        [Yt, Bt] = p.useState([]),
        at = p.useRef(0),
        Yr = ne => !s || ne.is_owner === !0,
        Tt = o,
        mr = re,
        Nt = mr.length > 0 && mr.every(ne => Re.has(ne.proxy_id)),
        Xn = (ne, je = 0) => {
            ue(ne), Me(je), We(new Set(ne.filter(Je => Je.state !== "slow").map(Je => Je.proxy_id))), H(ne.length > 0)
        },
        Fr = p.useCallback(async () => {
            var je;
            const ne = ++at.current;
            B(!0);
            try {
                const Je = new URLSearchParams({
                    page: String(d),
                    limit: String(BT)
                });
                y.trim() && Je.set("q", y.trim()), k && Je.set("status", k), O && Je.set("health_status", O), S && Je.set("scheme", S);
                const [tr, sr] = await Promise.all([Q(`/admin/outbound-proxies?${Je.toString()}`), r.canToggleGlobalProxySwitch ? Q("/admin/settings") : Promise.resolve([])]);
                if (ne !== at.current) return;
                const xr = ((je = sr.find(lr => lr.key === _T)) == null ? void 0 : je.value) ?? "0";
                u(tr.proxies ?? []), x(tr.total ?? 0), Ct(xr), dt(xr)
            } catch (Je) {
                if (ne !== at.current) return;
                e == null || e({
                    message: Je instanceof Error ? Je.message : "加载失败",
                    tone: "err"
                }), u([]), x(0)
            } finally {
                ne === at.current && B(!1)
            }
        }, [r.canToggleGlobalProxySwitch, O, e, d, S, y, k]);
    p.useEffect(() => {
        Fr()
    }, [Fr]);
    const on = p.useCallback(async ne => {
            try {
                Xn(await JZ(ne.id), ne.disabled)
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "加载问题代理失败",
                    tone: "err"
                })
            }
        }, [e]),
        br = p.useCallback(ne => {
            e == null || e({
                message: Jk(ne),
                tone: ne.failed + ne.slow + ne.disabled > 0 ? "err" : "ok"
            }), Fr();
            const je = X.current || ne.disable_failed;
            X.current = !1, je && ne.failed + ne.slow + ne.disabled > 0 && on(ne)
        }, [Fr, e, on]),
        cr = Vk({
            onFinished: br
        }),
        gr = cr.active || cr.starting,
        Zt = gr && ((gt = cr.run) == null ? void 0 : gt.disable_failed) === !0;
    p.useEffect(() => {
        const ne = window.setTimeout(() => {
            j(_.trim()), h(1)
        }, 300);
        return () => window.clearTimeout(ne)
    }, [_]), p.useEffect(() => {
        Ue(new Set)
    }, [O, S, y, k]);
    const En = () => {
            b(""), j(""), D(""), N(""), E(""), h(1)
        },
        Ar = ne => {
            Ue(je => {
                if (!ne.some(tr => je.has(tr))) return je;
                const Je = new Set(je);
                for (const tr of ne) Je.delete(tr);
                return Je
            })
        },
        vr = ne => {
            Ue(je => {
                const Je = new Set(je);
                return Je.has(ne) ? Je.delete(ne) : Je.add(ne), Je
            })
        },
        kr = async ne => {
            const je = ne.status === "active" ? "disabled" : "active";
            if (!(je === "disabled" && ne.bound_account_count > 0 && !await At.confirm(`停用代理「${ne.name}」？
当前绑定的 ${ne.bound_account_count} 个账号会立即停止入池，直到代理重新启用。`, {
                    danger: !0
                }))) try {
                await Q(`/admin/outbound-proxies/${ne.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: je
                    })
                }), e == null || e({
                    message: je === "active" ? "已启用" : "已停用",
                    tone: "ok"
                }), await Fr()
            } catch (Je) {
                e == null || e({
                    message: Je instanceof Error ? Je.message : "更新失败",
                    tone: "err"
                })
            }
        }, mn = async ne => {
            Z([ne.id])
        }, Xt = async ne => {
            Ne(!1), jt(!1), ke(ne), q(!0), Hr(!0);
            try {
                const [je, Je] = await Promise.all([Q("/admin/vendors"), Q(`/admin/outbound-proxies/${ne.id}/vendor-grants`)]);
                kt(je.items ?? []), Cn(Je.vendor_ids ?? []), Bt(Je.vendor_ids ?? []), jt(Je.assignment_locked)
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "加载供应商授权失败",
                    tone: "err"
                }), q(!1), ke(null)
            } finally {
                Hr(!1)
            }
        }, Cr = async () => {
            var ne;
            if (pe) {
                zt(!0);
                try {
                    const je = await Q(`/admin/outbound-proxies/${pe.id}/vendor-grants`, {
                        method: "PUT",
                        body: JSON.stringify({
                            vendor_ids: it,
                            proxy_assign_once: Wt
                        })
                    });
                    Cn(je.vendor_ids ?? []), e == null || e({
                        message: `已分配给 ${((ne=je.vendor_ids)==null?void 0:ne.length)??0} 个供应商`,
                        tone: "ok"
                    }), q(!1), ke(null)
                } catch (je) {
                    e == null || e({
                        message: je instanceof Error ? je.message : "保存供应商授权失败",
                        tone: "err"
                    })
                } finally {
                    zt(!1)
                }
            }
        }, Qt = () => {
            const ne = Tt.map(Je => Je.id),
                je = ne.length > 0 && ne.every(Je => le.has(Je));
            Ue(Je => {
                const tr = new Set(Je);
                for (const sr of ne) je ? tr.delete(sr) : tr.add(sr);
                return tr
            })
        }, se = async () => {
            Z(Array.from(le))
        }, st = async ne => {
            const je = [...De];
            if (je.length) {
                $e(!0), Te(!0);
                try {
                    const Je = await Q("/admin/outbound-proxies/delete-batch", {
                        method: "POST",
                        body: JSON.stringify({
                            ids: je,
                            account_action: ne
                        })
                    });
                    e == null || e({
                        message: `已删除 ${Je.deleted} 个代理，归档 ${Je.archived_accounts} 个账号，重新分配 ${Je.reassigned_accounts} 个账号`,
                        tone: "ok"
                    });
                    const tr = new Set(je);
                    Ar(je);
                    const sr = re.filter(xr => !tr.has(xr.proxy_id));
                    ue(sr), We(xr => new Set([...xr].filter(lr => !tr.has(lr)))), sr.length || H(!1), Z([]), o.length > 0 && o.every(xr => tr.has(xr.id)) && d > 1 ? h(xr => xr - 1) : await Fr()
                } finally {
                    $e(!1), Te(!1)
                }
            }
        }, yt = ne => {
            We(je => {
                const Je = new Set(je);
                return Je.has(ne) ? Je.delete(ne) : Je.add(ne), Je
            })
        }, pr = () => {
            const ne = mr.map(je => je.proxy_id);
            We(Nt ? new Set : new Set(ne))
        }, os = async () => {
            const ne = new Set(mr.map(je => je.proxy_id));
            Z([...Re].filter(je => ne.has(je)))
        }, Tr = async ne => {
            Y(je => new Set(je).add(ne.id));
            try {
                const je = await Q(`/admin/outbound-proxies/${ne.id}/test`, {
                    method: "POST",
                    body: JSON.stringify({})
                });
                if (je.ok) {
                    const Je = je.latency_ms === null ? "—" : `${je.latency_ms}ms`,
                        tr = je.observed_ip ? `，出口 ${je.observed_ip}` : "",
                        sr = je.cloudflare_ok ? `，Cloudflare ${je.cloudflare_colo??"已连通"}` : "",
                        xr = je.upstream_latency_ms != null ? `，上游延迟 ${je.upstream_latency_ms}ms` : "",
                        lr = je.upload_kbps != null ? `，上传 ${je.upload_kbps} KB/s` : "",
                        Zn = je.quality_error ? `（${je.quality_error}）` : "";
                    e == null || e({
                        message: `代理测试通过：${Je}${tr}${sr}${xr}${lr}${Zn}`,
                        tone: "ok"
                    })
                } else e == null || e({
                    message: `代理测试失败：${je.error??"未知错误"}`,
                    tone: "err"
                });
                await Fr()
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "测试失败",
                    tone: "err"
                })
            } finally {
                Y(je => {
                    const Je = new Set(je);
                    return Je.delete(ne.id), Je
                })
            }
        }, Qn = ne => {
            m !== 0 && W({
                mode: "connectivity",
                scope: le.size > 0 ? "selected" : "all",
                concurrency: 20,
                markSlow: !1,
                cleanup: ne
            })
        }, Ur = async () => {
            if (!V) return;
            const ne = V;
            W(null), X.current = ne.cleanup;
            try {
                await cr.start({
                    mode: ne.mode,
                    scope: ne.scope,
                    proxy_ids: ne.scope === "selected" ? Array.from(le) : void 0,
                    concurrency: ne.concurrency,
                    mark_slow_unhealthy: ne.mode === "quality" && ne.markSlow
                })
            } catch (je) {
                X.current = !1, e == null || e({
                    message: je instanceof Error ? je.message : "一键测试失败",
                    tone: "err"
                })
            }
        }, zr = async () => {
            try {
                await cr.stop()
            } catch (ne) {
                e == null || e({
                    message: ne instanceof Error ? ne.message : "停止测试失败",
                    tone: "err"
                })
            }
        }, Jt = async () => {
            if (!(m === 0 || !await At.confirm("将通过 Cloudflare 逐个测试全部启用代理；失败的代理会在 2 秒后进行二次确认测试，只有连续两次失败才会自动停用。测试在后台进行，可随时停止，是否继续？", {
                    danger: !0
                }))) try {
                await cr.start({}, "/admin/outbound-proxies/test-all-disable-failed")
            } catch (je) {
                e == null || e({
                    message: je instanceof Error ? je.message : "测试并禁用失败代理失败",
                    tone: "err"
                })
            }
        }, er = async () => {
            const ne = z.trim();
            if (ne) {
                K(!0), I([]);
                try {
                    const je = await Q("/admin/outbound-proxies/import", {
                        method: "POST",
                        body: JSON.stringify({
                            text: ne
                        })
                    });
                    I(je.errors ?? []), e == null || e({
                        message: `导入 ${je.imported} 条，失败 ${je.failed} 条`,
                        tone: je.failed ? "err" : "ok"
                    }), je.failed || (A(!1), G("")), await Fr()
                } catch (je) {
                    e == null || e({
                        message: je instanceof Error ? je.message : "导入失败",
                        tone: "err"
                    })
                } finally {
                    K(!1)
                }
            }
        }, Rt = async () => {
            if (!r.canToggleGlobalProxySwitch) return;
            const ne = Qe.trim(),
                je = ne === "" ? 0 : Number(ne);
            if (!Number.isFinite(je) || je < 0) {
                e == null || e({
                    message: "单代理绑定上限必须是大于等于 0 的整数",
                    tone: "err"
                });
                return
            }
            const Je = String(Math.min(1e5, Math.round(je)));
            ct(!0);
            try {
                await Q(`/admin/settings/${_T}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        value: Je
                    })
                }), e == null || e({
                    message: Je === "0" ? "已取消单代理账号数限制" : `已限制为每个代理最多 ${Je} 个账号`,
                    tone: "ok"
                }), Ct(Je), dt(Je), await Fr()
            } catch (tr) {
                e == null || e({
                    message: tr instanceof Error ? tr.message : "保存失败",
                    tone: "err"
                })
            } finally {
                ct(!1)
            }
        }, pn = Tt.map(ne => ne.id), Be = pn.length > 0 && pn.every(ne => le.has(ne)), pt = [{
            key: "select",
            header: n.jsx(bt, {
                checked: Be,
                disabled: Tt.length === 0,
                onChange: Qt,
                "aria-label": "全选当前页"
            }),
            className: "w-[36px]",
            render: ne => n.jsx(bt, {
                checked: le.has(ne.id),
                onChange: () => vr(ne.id),
                onClick: je => je.stopPropagation(),
                "aria-label": `选择 ${ne.name}`
            })
        }, {
            key: "name",
            header: "名称",
            render: ne => n.jsx("span", {
                className: "font-medium text-[var(--ink)]",
                children: ne.name
            })
        }, {
            key: "scheme",
            header: "协议",
            render: ne => n.jsx(he, {
                tone: "info",
                children: ne.scheme
            })
        }, {
            key: "access",
            header: "归属",
            render: ne => s && ne.is_owner === !1 ? n.jsx(he, {
                tone: "info",
                children: "已分配"
            }) : n.jsx(he, {
                tone: "mute",
                children: s ? "自有" : "可管理"
            })
        }, {
            key: "endpoint",
            header: "出口",
            render: ne => ne.address_hidden ? n.jsx("span", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: "已隐藏"
            }) : n.jsxs("span", {
                className: "font-mono text-[11px] text-[var(--ink-2)]",
                children: [ne.host, ":", ne.port]
            })
        }, {
            key: "status",
            header: "状态",
            render: ne => {
                const je = ne.status === "active";
                return ne.cooldown_until && new Date(ne.cooldown_until).getTime() > Date.now() ? n.jsx(he, {
                    tone: "warn",
                    children: "冷却中"
                }) : n.jsxs("div", {
                    className: "flex items-center gap-1.5",
                    children: [n.jsx(he, {
                        tone: je ? "ok" : "mute",
                        children: je ? "启用" : "停用"
                    }), !je && ne.health_status === "healthy" && n.jsx(he, {
                        tone: "warn",
                        children: "测试可用但未启用"
                    })]
                })
            }
        }, {
            key: "health",
            header: "健康",
            render: ne => $.has(ne.id) ? n.jsx(he, {
                tone: "info",
                children: "测试中"
            }) : n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(he, {
                    tone: $ee(ne.health_status),
                    children: Fee(ne.health_status)
                }), ne.last_health_latency_ms !== null && n.jsxs("span", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: [ne.last_health_latency_ms, "ms"]
                }), ne.last_quality_checked_at && n.jsxs("span", {
                    className: `font-mono text-[11px] ${ne.last_quality_error?"text-[var(--warn)]":"text-[var(--ink-3)]"}`,
                    title: `测速 ${yT(ne.last_quality_checked_at)}${ne.last_quality_error?`：${ne.last_quality_error}`:""}`,
                    children: [ne.last_quality_upload_kbps != null ? `↑${Math.round(ne.last_quality_upload_kbps)}KB/s` : "测速", ne.last_quality_error ? " ⚠" : ""]
                })]
            })
        }, {
            key: "counts",
            header: "成功 / 失败",
            render: ne => n.jsxs("span", {
                className: "font-mono text-[11px] tabular-nums text-[var(--ink-2)]",
                children: [ne.success_count, " / ", ne.fail_count]
            })
        }, {
            key: "bound",
            header: "绑定",
            render: ne => n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "font-mono text-[11px] tabular-nums text-[var(--ink-2)]",
                    children: Hee(ne)
                }), ne.at_bound_account_limit && n.jsx(he, {
                    tone: "warn",
                    children: "已满"
                })]
            })
        }, {
            key: "last_used",
            header: "最近使用",
            render: ne => n.jsx("span", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: yT(ne.last_used_at)
            })
        }, {
            key: "actions",
            header: "",
            render: ne => n.jsxs("div", {
                className: "flex items-center gap-1 justify-end",
                children: [n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    disabled: gr || Zt || Ze || _e || $.has(ne.id),
                    onClick: je => {
                        je.stopPropagation(), Tr(ne)
                    },
                    children: $.has(ne.id) ? "测试中" : "测试"
                }), i && n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    title: "查看该代理的详细错误日志",
                    onClick: je => {
                        je.stopPropagation(), a(d6(ne.id), {
                            state: {
                                name: ne.name,
                                endpoint: ne.address_hidden ? null : `${ne.host}:${ne.port}`
                            }
                        })
                    },
                    children: "错误日志"
                }), Yr(ne) ? n.jsxs(n.Fragment, {
                    children: [n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        disabled: gr || Zt || Ze,
                        onClick: je => {
                            je.stopPropagation(), kr(ne)
                        },
                        children: ne.status === "active" ? "停用" : "启用"
                    }), i && n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        disabled: gr || Zt || Ze,
                        onClick: je => {
                            je.stopPropagation(), Xt(ne)
                        },
                        children: "分配供应商"
                    })]
                }) : n.jsx("span", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: "仅可绑定、测试、删除"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    disabled: gr || Zt || Ze,
                    onClick: je => {
                        je.stopPropagation(), mn(ne)
                    },
                    children: "删除"
                })]
            })
        }], Et = Math.max(1, Math.ceil(m / BT));
    return n.jsxs("div", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between",
            children: [n.jsxs("div", {
                className: "flex items-center gap-3 text-[11px] text-[var(--ink-3)]",
                children: [n.jsx("span", {
                    children: g ? "加载中…" : `共 ${m} 个出站代理（本页 ${o.length}）`
                }), le.size > 0 && n.jsxs("span", {
                    className: "flex items-center gap-2 text-[var(--ink-2)]",
                    children: [n.jsxs("span", {
                        className: "tabular-nums",
                        children: ["已选 ", le.size, " 个"]
                    }), n.jsx("button", {
                        className: "text-[var(--ink-3)] underline hover:text-[var(--ink)]",
                        onClick: () => Ue(new Set),
                        children: "清空选择"
                    })]
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(F, {
                    variant: "danger",
                    disabled: Ze || gr || Zt || le.size === 0,
                    onClick: se,
                    children: Ze ? "删除中…" : `一键删除${le.size>0?` (${le.size})`:""}`
                }), n.jsx(F, {
                    variant: "default",
                    disabled: gr || Zt || Ze || _e || m === 0,
                    onClick: () => {
                        Qn(!1)
                    },
                    children: gr ? "测试中…" : "一键测试"
                }), n.jsx(F, {
                    variant: "default",
                    disabled: gr || Zt || Ze || _e || m === 0,
                    onClick: () => {
                        Qn(!0)
                    },
                    children: gr ? "测试中…" : "测试并清理失败"
                }), r.canToggleGlobalProxySwitch && n.jsx(F, {
                    variant: "danger",
                    disabled: gr || Zt || Ze || m === 0,
                    onClick: Jt,
                    children: Zt ? "测试并禁用中…" : "一键测试所有并禁用失败代理"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: gr || Zt || Ze,
                    onClick: () => {
                        G(""), I([]), A(!0)
                    },
                    children: "导入代理"
                })]
            })]
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "搜索",
                className: "min-w-[220px] flex-1",
                children: n.jsx(ge, {
                    value: _,
                    onChange: ne => b(ne.target.value),
                    placeholder: "名称 / IP / 用户名",
                    "aria-label": "搜索代理"
                })
            }), n.jsx(te, {
                label: "状态",
                className: "w-[120px]",
                children: n.jsxs(nt, {
                    value: k,
                    onChange: ne => {
                        D(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "active",
                        children: "启用"
                    }), n.jsx("option", {
                        value: "disabled",
                        children: "停用"
                    })]
                })
            }), n.jsx(te, {
                label: "健康",
                className: "w-[120px]",
                children: n.jsxs(nt, {
                    value: O,
                    onChange: ne => {
                        N(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "healthy",
                        children: "可用"
                    }), n.jsx("option", {
                        value: "unhealthy",
                        children: "异常"
                    }), n.jsx("option", {
                        value: "untested",
                        children: "未测"
                    })]
                })
            }), n.jsx(te, {
                label: "协议",
                className: "w-[120px]",
                children: n.jsxs(nt, {
                    value: S,
                    onChange: ne => {
                        E(ne.target.value), h(1)
                    },
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "http",
                        children: "HTTP"
                    }), n.jsx("option", {
                        value: "https",
                        children: "HTTPS"
                    }), n.jsx("option", {
                        value: "socks4",
                        children: "SOCKS4"
                    }), n.jsx("option", {
                        value: "socks4a",
                        children: "SOCKS4A"
                    }), n.jsx("option", {
                        value: "socks5",
                        children: "SOCKS5"
                    }), n.jsx("option", {
                        value: "socks5h",
                        children: "SOCKS5H"
                    })]
                })
            }), n.jsx("div", {
                className: "ml-auto self-end",
                children: n.jsx(F, {
                    size: "sm",
                    variant: "ghost",
                    disabled: !_ && !k && !O && !S,
                    onClick: En,
                    children: "重置筛选"
                })
            })]
        }), r.canToggleGlobalProxySwitch && n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] p-3",
            children: n.jsxs("div", {
                className: "flex flex-wrap items-end gap-3",
                children: [n.jsx(te, {
                    label: "单代理最多绑定账号数",
                    hint: "0 表示不限；自动/手动选择代理时会过滤已满代理。",
                    children: n.jsx("input", {
                        type: "number",
                        min: 0,
                        max: 1e5,
                        step: 1,
                        value: Qe,
                        onChange: ne => Ct(ne.target.value),
                        className: "w-40 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]"
                    })
                }), n.jsx(F, {
                    variant: "default",
                    disabled: Ut || Qe.trim() === ve,
                    onClick: Rt,
                    children: Ut ? "保存中…" : "保存限制"
                })]
            })
        }), cr.run && n.jsx(Yk, {
            run: cr.run,
            stopping: cr.stopping,
            onStop: () => {
                zr()
            },
            onDismiss: cr.dismiss,
            onShowProblems: () => {
                cr.run && on(cr.run)
            }
        }), n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: o,
                columns: pt,
                emptyLabel: "暂无出站代理。"
            })
        }), Et > 1 && n.jsxs("div", {
            className: "flex items-center justify-center gap-3",
            children: [n.jsx(F, {
                size: "sm",
                variant: "default",
                disabled: d <= 1 || g,
                onClick: () => h(ne => Math.max(1, ne - 1)),
                children: "上一页"
            }), n.jsxs("span", {
                className: "text-[12px] text-[var(--ink-3)] tabular-nums",
                children: [d, " / ", Et]
            }), n.jsx(F, {
                size: "sm",
                variant: "default",
                disabled: d >= Et || g,
                onClick: () => h(ne => Math.min(Et, ne + 1)),
                children: "下一页"
            })]
        }), n.jsx(ir, {
            open: M,
            title: "导入出站代理",
            onClose: () => A(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => A(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: R || !z.trim(),
                    onClick: er,
                    children: R ? "导入中…" : "导入"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(te, {
                    label: "代理列表",
                    hint: "每行一个。支持 ip:port、ip:port:username:password、或 socks5h / http / https URL（socks5 不再支持）。导入前会测试延迟和上传速度，未通过的不会导入。",
                    children: n.jsx("textarea", {
                        rows: 10,
                        value: z,
                        onChange: ne => G(ne.target.value),
                        className: "w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]",
                        placeholder: `66.17.66.129:443:user:pass
socks5h://user:pass@1.2.3.4:1080
http://user:pass@4.5.6.7:8080`
                    })
                }), P.length > 0 && n.jsxs("div", {
                    className: "border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[11px] text-[var(--warn)] space-y-1",
                    children: [n.jsx("div", {
                        className: "font-medium",
                        children: "导入错误："
                    }), P.map(ne => n.jsxs("div", {
                        className: "font-mono",
                        children: ["第 ", ne.line, " 行：", ne.error, "（", ne.input, "）"]
                    }, `${ne.line}-${ne.input}`))]
                })]
            })
        }), n.jsxs(ir, {
            open: mt,
            title: `分配供应商 · ${(pe==null?void 0:pe.name)??""}`,
            onClose: () => {
                ht || (q(!1), ke(null))
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: ht,
                    onClick: () => {
                        q(!1), ke(null)
                    },
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: xt || ht,
                    onClick: Cr,
                    children: ht ? "保存中…" : "保存分配"
                })]
            }),
            children: [n.jsx(te, {
                label: `供应商 · 已选 ${it.length}`,
                hint: "同一代理可分配给多个供应商。取消勾选只移除共享使用授权，不会删除代理或影响代理原所有者。",
                children: xt ? n.jsx("div", {
                    className: "py-4 text-[12px] text-[var(--ink-3)]",
                    children: "加载中…"
                }) : wt.length === 0 ? n.jsx("div", {
                    className: "py-4 text-[12px] text-[var(--ink-3)]",
                    children: "暂无可分配供应商。"
                }) : n.jsx("div", {
                    className: "max-h-[50vh] space-y-2 overflow-y-auto pr-1",
                    children: wt.map(ne => n.jsx(bt, {
                        label: `${ne.username}${ne.status==="suspended"?" · 已暂停":""}`,
                        checked: it.includes(ne.id),
                        disabled: ht || rt && !Yt.includes(ne.id),
                        onChange: je => Cn(Je => je.target.checked ? [...Je, ne.id] : Je.filter(tr => tr !== ne.id))
                    }, ne.id))
                })
            }), rt ? n.jsx("p", {
                className: "mt-3 text-[12px] text-[var(--ink-3)]",
                children: "该代理已完成一次性分配，只能调整现有授权，不能新增供应商。"
            }) : n.jsx(bt, {
                label: "本次分配后，不再出现在管理员可分配列表",
                checked: Wt,
                disabled: xt || ht,
                onChange: ne => Ne(ne.target.checked)
            })]
        }), n.jsx(ir, {
            open: V !== null,
            title: V != null && V.cleanup ? "测试并清理失败" : "一键测试",
            onClose: () => W(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => W(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: cr.starting,
                    onClick: () => {
                        Ur()
                    },
                    children: cr.starting ? "启动中…" : "开始测试"
                })]
            }),
            children: V && n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsx(te, {
                    label: "测试内容",
                    hint: V.mode === "quality" ? "先测 Cloudflare 连通性，再经代理测上游延迟（≤3 秒）和 512KB 上传速度（≥80 KB/s）。每个约 3–25 秒，会占用上传带宽，建议低并发或串行。" : "只测 Cloudflare 连通性，每个最多 5 秒。",
                    children: n.jsxs(nt, {
                        value: V.mode,
                        onChange: ne => {
                            const je = ne.target.value;
                            W({
                                ...V,
                                mode: je,
                                concurrency: je === "quality" ? 4 : 20
                            })
                        },
                        children: [n.jsx("option", {
                            value: "connectivity",
                            children: "连通性（快）"
                        }), n.jsx("option", {
                            value: "quality",
                            children: "连通性 + 延迟和上传测速"
                        })]
                    })
                }), n.jsx(te, {
                    label: "测试范围",
                    children: n.jsxs(nt, {
                        value: V.scope,
                        onChange: ne => W({
                            ...V,
                            scope: ne.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "all",
                            children: "全部代理"
                        }), n.jsx("option", {
                            value: "active",
                            children: "仅启用的代理"
                        }), n.jsx("option", {
                            value: "bound",
                            children: "仅已绑定账号的启用代理"
                        }), le.size > 0 && n.jsxs("option", {
                            value: "selected",
                            children: ["仅已选的 ", le.size, " 个代理"]
                        })]
                    })
                }), n.jsx(te, {
                    label: "并发",
                    hint: "测试在后台逐个进行，可随时停止；关闭页面不影响，回来后可继续查看进度。",
                    children: n.jsx(nt, {
                        value: String(V.concurrency),
                        onChange: ne => W({
                            ...V,
                            concurrency: Number(ne.target.value)
                        }),
                        children: (V.mode === "quality" ? [1, 2, 4, 8] : [1, 5, 10, 20, 50]).map(ne => n.jsx("option", {
                            value: ne,
                            children: ne === 1 ? "串行（1 个）" : `${ne} 个同时`
                        }, ne))
                    })
                }), V.mode === "quality" && n.jsx(bt, {
                    label: "测速未通过的代理标记为异常（绑定账号暂停调度约 10 分钟，之后自动复测）",
                    checked: V.markSlow,
                    onChange: ne => W({
                        ...V,
                        markSlow: ne.target.checked
                    })
                }), V.mode === "quality" && V.markSlow && n.jsx("p", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: "若测速未通过比例超过 30%（疑似本机上行或测速站点受限），会自动停止标记，只记录结果。"
                })]
            })
        }), n.jsx(ir, {
            open: L,
            title: ye > 0 ? "失败代理（已禁用）" : "失败代理",
            size: "lg",
            onClose: () => {
                _e || H(!1)
            },
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: _e,
                    onClick: () => H(!1),
                    children: "关闭"
                }), n.jsx(F, {
                    variant: "danger",
                    disabled: _e || Re.size === 0,
                    onClick: os,
                    children: _e ? "删除中…" : `删除选中 (${Re.size})`
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between gap-3 text-[12px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["本次测试有问题的代理 ", re.length, " 个（Cloudflare 连通失败 ", re.filter(ne => ne.state === "failed").length, "，测速未通过 ", re.filter(ne => ne.state === "slow").length, "）", ye > 0 ? `，已禁用 ${ye} 个` : "", "；可删除 ", mr.length, " 个。"]
                    }), mr.length > 0 && n.jsx("button", {
                        className: "shrink-0 underline hover:text-[var(--ink)]",
                        onClick: pr,
                        children: Nt ? "取消全选" : "全选可删除项"
                    })]
                }), n.jsx("div", {
                    className: "max-h-[60vh] overflow-y-auto space-y-2 pr-1",
                    children: re.map(ne => n.jsxs("div", {
                        className: "flex items-start gap-3 border border-[var(--rule)] bg-[var(--surface)] p-3",
                        children: [n.jsx(bt, {
                            checked: Re.has(ne.proxy_id),
                            disabled: _e,
                            onChange: () => yt(ne.proxy_id),
                            "aria-label": `选择失败代理 ${ne.name??ne.proxy_id}`
                        }), n.jsxs("div", {
                            className: "min-w-0 flex-1",
                            children: [n.jsxs("div", {
                                className: "flex items-start justify-between gap-3",
                                children: [n.jsxs("div", {
                                    className: "min-w-0",
                                    children: [n.jsx("div", {
                                        className: "text-[12px] font-medium text-[var(--ink)]",
                                        children: ne.name ?? ne.proxy_id
                                    }), ne.display_url && n.jsx("div", {
                                        className: "mt-1 break-all font-mono text-[11px] text-[var(--ink-3)]",
                                        children: ne.display_url
                                    })]
                                }), n.jsxs("div", {
                                    className: "flex shrink-0 items-center gap-2",
                                    children: [ne.upload_kbps != null && n.jsxs("span", {
                                        className: "font-mono text-[11px] text-[var(--ink-3)]",
                                        children: ["↑", ne.upload_kbps, "KB/s"]
                                    }), n.jsx(he, {
                                        tone: ne.state === "slow" ? "warn" : "err",
                                        children: Iee[ne.state]
                                    })]
                                })]
                            }), n.jsx("div", {
                                className: `mt-2 break-words text-[11px] ${ne.state==="slow"?"text-[var(--warn)]":"text-[var(--err)]"}`,
                                children: ne.error ?? "未知错误"
                            })]
                        })]
                    }, ne.proxy_id))
                })]
            })
        }), n.jsx(Ree, {
            open: De.length > 0,
            count: De.length,
            busy: Ze,
            onClose: () => Z([]),
            onConfirm: st
        })]
    })
}
const bT = [{
    value: "basic",
    label: "普通记录"
}, {
    value: "detailed",
    label: "详细记录"
}];

function zee(e) {
    const t = `${e.proxy_host}:${e.proxy_port}`;
    return e.proxy_name ? `${e.proxy_name} · ${t}` : t
}

