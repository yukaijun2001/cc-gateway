function Mte() {
    const [e, t] = p.useState(!0), [r, s] = p.useState([]), [i, a] = p.useState(null), [o, u] = p.useState(!1), [d, h] = p.useState("create"), [m, x] = p.useState(null), [g, B] = p.useState(""), [_, b] = p.useState(""), [y, j] = p.useState(!1), [k, D] = p.useState(!1), [O, N] = p.useState(!1), [S, E] = p.useState($T), [M, A] = p.useState(!1), [z, G] = p.useState(""), R = p.useCallback(async () => {
        try {
            const X = await Q("/admin/tls-profiles");
            s(X.profiles ?? [])
        } catch {
            s([])
        }
    }, []);
    p.useEffect(() => {
        R().finally(() => t(!1))
    }, [R]);

    function K(X) {
        a(X), setTimeout(() => a(null), 3e3)
    }

    function P() {
        h("create"), x(null), B(""), b(""), j(!1), D(!1), N(!1), E($T), G(""), u(!0)
    }

    function I(X) {
        h("edit"), x(X.id), B(X.name), b(X.description ?? ""), j(X.enable_grease), D(X.is_default), N(!1), G(""), E({
            cipher_suites: JSON.stringify(X.cipher_suites, null, 2),
            curves: JSON.stringify(X.curves, null, 2),
            point_formats: JSON.stringify(X.point_formats, null, 2),
            signature_algorithms: JSON.stringify(X.signature_algorithms, null, 2),
            alpn_protocols: JSON.stringify(X.alpn_protocols, null, 2),
            supported_versions: JSON.stringify(X.supported_versions, null, 2),
            key_share_groups: JSON.stringify(X.key_share_groups, null, 2),
            psk_modes: JSON.stringify(X.psk_modes, null, 2),
            extensions: JSON.stringify(X.extensions, null, 2)
        }), u(!0)
    }
    async function $() {
        try {
            const L = ((await Q("/admin/tls-profiles")).profiles ?? []).find(H => H.is_builtin);
            if (!L) {
                await At.alert("没有可克隆的内置 profile");
                return
            }
            h("create"), x(null), B(`${L.name} 副本`), b(L.description ?? ""), j(L.enable_grease), D(!1), E({
                cipher_suites: JSON.stringify(L.cipher_suites, null, 2),
                curves: JSON.stringify(L.curves, null, 2),
                point_formats: JSON.stringify(L.point_formats, null, 2),
                signature_algorithms: JSON.stringify(L.signature_algorithms, null, 2),
                alpn_protocols: JSON.stringify(L.alpn_protocols, null, 2),
                supported_versions: JSON.stringify(L.supported_versions, null, 2),
                key_share_groups: JSON.stringify(L.key_share_groups, null, 2),
                psk_modes: JSON.stringify(L.psk_modes, null, 2),
                extensions: JSON.stringify(L.extensions, null, 2)
            }), N(!0)
        } catch {
            await At.alert("加载内置 profile 失败")
        }
    }
    async function Y() {
        const X = z.trim();
        if (!X) {
            await At.alert("请先粘贴配置内容");
            return
        }
        const L = Pte(X),
            H = L.name !== void 0,
            re = L.enableGrease !== void 0,
            ue = Object.keys(L.arrays).length > 0;
        if (!H && !re && !ue) {
            await At.alert("未能从文本中解析出任何字段，请检查格式");
            return
        }
        H && B(L.name), L.description !== void 0 && b(L.description), re && j(L.enableGrease), ue && E(ye => {
            const Me = {
                ...ye
            };
            for (const [Re, We] of Object.entries(L.arrays)) Me[Re] = JSON.stringify(We, null, 2);
            return Me
        }), N(!0), K("已解析并填充表单")
    }
    async function V() {
        const X = g.trim();
        if (!X) {
            await At.alert("请填写名称");
            return
        }
        const L = {};
        for (const {
                key: re,
                label: ue
            }
            of FT) {
            const ye = S[re].trim();
            if (!ye || ye === "[]") {
                L[re] = [];
                continue
            }
            let Me;
            try {
                Me = JSON.parse(ye)
            } catch {
                await At.alert(`字段「${ue}」不是合法 JSON 数组`);
                return
            }
            if (!Array.isArray(Me)) {
                await At.alert(`字段「${ue}」必须是 JSON 数组`);
                return
            }
            L[re] = Me
        }
        const H = {
            name: X,
            description: _.trim() || null,
            enable_grease: y,
            ...L
        };
        A(!0);
        try {
            if (d === "create") {
                const re = await Q("/admin/tls-profiles", {
                    method: "POST",
                    body: JSON.stringify(H)
                });
                k && re.id && await Q(`/admin/tls-profiles/${re.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        is_default: !0
                    })
                }), K(`已创建 profile「${X}」`)
            } else H.is_default = k, await Q(`/admin/tls-profiles/${m}`, {
                method: "PATCH",
                body: JSON.stringify(H)
            }), K(`已更新 profile「${X}」`);
            u(!1), await R()
        } catch (re) {
            await At.alert(re instanceof Error ? re.message : "保存失败")
        } finally {
            A(!1)
        }
    }
    async function W(X) {
        var L;
        if (await At.confirm(`删除 profile「${X.name}」？`, {
                danger: !0
            })) try {
            await Q(`/admin/tls-profiles/${X.id}`, {
                method: "DELETE"
            }), K(`已删除 profile「${X.name}」`), await R()
        } catch (H) {
            if (H instanceof Ia && H.code === "cannot_delete_builtin") await At.alert("内置 profile 不可删除");
            else if (H instanceof Ia && H.code === "profile_in_use") {
                const re = ((L = H.detail) == null ? void 0 : L.count) ?? "?";
                await At.alert(`该 profile 正被 ${re} 个模板引用，无法删除`)
            } else await At.alert(H instanceof Error ? H.message : "删除失败")
        }
    }
    return e ? n.jsx("div", {
        className: "flex items-center justify-center h-64 text-muted-foreground text-[13px]",
        children: "加载中..."
    }) : n.jsxs("div", {
        className: "space-y-6",
        children: [n.jsxs("div", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[22px] font-semibold tracking-tight text-foreground",
                    children: "TLS 指纹"
                }), n.jsx("p", {
                    className: "text-[13px] text-muted-foreground mt-0.5",
                    children: "管理出站 TLS 指纹 profile。内置 profile 可编辑但不可删除；自定义 profile 可自由删除（被引用时除外）。"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-3",
                children: [i && n.jsx("span", {
                    className: "text-[12px] text-[var(--color-green)] font-medium",
                    children: i
                }), n.jsx("button", {
                    onClick: P,
                    className: IT,
                    children: "新建 profile"
                })]
            })]
        }), o && n.jsxs("div", {
            className: RT,
            children: [n.jsxs("div", {
                className: "flex items-center justify-between mb-4",
                children: [n.jsx("div", {
                    className: "text-[15px] font-semibold text-foreground",
                    children: d === "create" ? "新建 TLS 指纹 profile" : "编辑 TLS 指纹 profile"
                }), n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [d === "create" && n.jsx("button", {
                        onClick: $,
                        className: Gv,
                        children: "从内置克隆"
                    }), n.jsx("button", {
                        onClick: () => u(!1),
                        className: Gv,
                        children: "取消"
                    }), n.jsx("button", {
                        onClick: V,
                        disabled: M || !g.trim(),
                        className: IT,
                        children: M ? "保存中..." : "保存"
                    })]
                })]
            }), n.jsxs("div", {
                className: "space-y-4",
                children: [n.jsxs("div", {
                    className: "border border-border rounded-lg p-4 space-y-2",
                    children: [n.jsx("p", {
                        className: "text-[12px] text-muted-foreground",
                        children: "粘贴 YAML 风格的指纹配置，点击解析自动填充下方字段"
                    }), n.jsx("textarea", {
                        rows: 8,
                        value: z,
                        onChange: X => G(X.target.value),
                        placeholder: `# 在此粘贴指纹配置文本
# 支持 YAML 风格，含 name / enable_grease / cipher_suites 等字段
# extensions 字段写在注释行也可识别`,
                        className: zv + " font-mono text-[12px] resize-vertical",
                        spellCheck: !1
                    }), n.jsx("button", {
                        type: "button",
                        onClick: Y,
                        className: Gv,
                        children: "解析并填充"
                    })]
                }), n.jsxs("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 gap-4",
                    children: [n.jsxs("div", {
                        children: [n.jsxs("label", {
                            className: "block text-[12px] font-medium text-foreground mb-1",
                            children: ["名称 ", n.jsx("span", {
                                className: "text-[var(--color-red)]",
                                children: "*"
                            })]
                        }), n.jsx("input", {
                            type: "text",
                            value: g,
                            onChange: X => B(X.target.value),
                            placeholder: "profile 名称",
                            className: zv
                        })]
                    }), n.jsxs("div", {
                        children: [n.jsx("label", {
                            className: "block text-[12px] font-medium text-foreground mb-1",
                            children: "描述"
                        }), n.jsx("input", {
                            type: "text",
                            value: _,
                            onChange: X => b(X.target.value),
                            placeholder: "可选描述",
                            className: zv
                        })]
                    })]
                }), n.jsxs("div", {
                    className: "flex items-center gap-6",
                    children: [n.jsxs("label", {
                        className: "flex items-center gap-2 cursor-pointer text-[13px] text-foreground",
                        children: [n.jsx("input", {
                            type: "checkbox",
                            checked: y,
                            onChange: X => j(X.target.checked),
                            className: "w-4 h-4 rounded border-border accent-[var(--color-blue)]"
                        }), "启用 GREASE"]
                    }), n.jsxs("label", {
                        className: "flex items-center gap-2 cursor-pointer text-[13px] text-foreground",
                        children: [n.jsx("input", {
                            type: "checkbox",
                            checked: k,
                            onChange: X => D(X.target.checked),
                            className: "w-4 h-4 rounded border-border accent-[var(--color-blue)]"
                        }), "设为默认"]
                    })]
                }), n.jsxs("div", {
                    className: "border border-border rounded-lg overflow-hidden",
                    children: [n.jsxs("button", {
                        type: "button",
                        onClick: () => N(X => !X),
                        className: "w-full flex items-center justify-between px-4 py-3 text-[13px] font-medium text-foreground hover:bg-muted/40 transition-colors",
                        children: [n.jsx("span", {
                            children: "高级设置（数组字段）"
                        }), n.jsx("span", {
                            className: "text-muted-foreground text-[11px]",
                            children: O ? "收起 ▲" : "展开 ▼"
                        })]
                    }), O && n.jsx("div", {
                        className: "p-4 space-y-4 border-t border-border",
                        children: FT.map(({
                            key: X,
                            label: L
                        }) => n.jsxs("div", {
                            children: [n.jsx("label", {
                                className: "block text-[12px] font-medium text-foreground mb-1",
                                children: L
                            }), n.jsx("textarea", {
                                rows: 4,
                                value: S[X],
                                onChange: H => E(re => ({
                                    ...re,
                                    [X]: H.target.value
                                })),
                                className: zv + " font-mono text-[12px] resize-vertical",
                                spellCheck: !1
                            })]
                        }, X))
                    })]
                })]
            })]
        }), n.jsxs("div", {
            className: RT,
            children: [n.jsxs("div", {
                className: "flex items-center justify-between mb-4",
                children: [n.jsx("div", {
                    className: "text-[15px] font-semibold text-foreground",
                    children: "Profile 列表"
                }), n.jsxs("div", {
                    className: "text-[12px] text-muted-foreground",
                    children: [r.length, " 个 profile"]
                })]
            }), r.length === 0 ? n.jsx("div", {
                className: "text-center text-muted-foreground text-[13px] py-10",
                children: "暂无 TLS 指纹 profile"
            }) : n.jsx("div", {
                className: "space-y-3",
                children: r.map(X => n.jsx("div", {
                    className: "rounded-xl border border-border p-4",
                    children: n.jsxs("div", {
                        className: "flex items-start justify-between gap-4",
                        children: [n.jsxs("div", {
                            className: "min-w-0 flex-1",
                            children: [n.jsxs("div", {
                                className: "flex items-center gap-2 flex-wrap",
                                children: [n.jsx("span", {
                                    className: "text-[14px] font-semibold text-foreground",
                                    children: X.name
                                }), X.is_builtin && n.jsx("span", {
                                    className: "px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground",
                                    children: "内置"
                                }), X.is_default && n.jsx("span", {
                                    className: "px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-blue)]/10 text-[var(--color-blue)]",
                                    children: "默认"
                                })]
                            }), X.ja3 && n.jsxs("div", {
                                className: "mt-1 font-mono text-[12px] text-muted-foreground truncate max-w-[560px]",
                                title: X.ja3,
                                children: ["JA3: ", X.ja3]
                            }), n.jsxs("div", {
                                className: "mt-1 text-[12px] text-muted-foreground",
                                children: ["被 ", X.ref_count, " 个模板引用"]
                            })]
                        }), n.jsxs("div", {
                            className: "flex items-center gap-2 shrink-0",
                            children: [n.jsx("button", {
                                onClick: () => I(X),
                                className: Gv,
                                children: "编辑"
                            }), n.jsx("button", {
                                onClick: () => W(X),
                                className: Ate,
                                children: "删除"
                            })]
                        })]
                    })
                }, X.id))
            })]
        })]
    })
}

function W0(e) {
    if (e == null || e === "") return "1.000";
    const t = typeof e == "number" ? e : Number(e);
    return Number.isFinite(t) ? t.toFixed(3) : "1.000"
}

