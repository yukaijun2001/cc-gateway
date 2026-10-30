function JF({
    accounts: e,
    mode: t,
    busy: r,
    onClose: s,
    onConfirm: i
}) {
    var O;
    const [a, o] = p.useState(!1), [u, d] = p.useState(!1), [h, m] = p.useState(!1), [x, g] = p.useState(null), B = p.useRef(!1), _ = p.useId(), b = t === "bulk" ? e.filter(N => !iV(N)) : [], y = r || h, j = () => {
        !r && !B.current && s()
    }, k = async () => {
        if (!(r || B.current || e.length === 0)) {
            if (b.length > 0 && !u) {
                d(!0);
                return
            }
            B.current = !0, m(!0), g(null);
            try {
                await i(a)
            } catch (N) {
                g(N instanceof Error ? N.message : "归档失败，请重试")
            } finally {
                B.current = !1, m(!1)
            }
        }
    }, D = u ? "确认归档非异常账号" : t === "single" ? `归档账号「${((O=e[0])==null?void 0:O.name)??""}」` : `批量归档 ${e.length} 个账号`;
    return n.jsx(ir, {
        open: !0,
        title: D,
        onClose: j,
        footer: n.jsxs(n.Fragment, {
            children: [n.jsx(F, {
                variant: "ghost",
                disabled: y,
                onClick: j,
                children: "取消"
            }), u && n.jsx(F, {
                disabled: y,
                onClick: () => {
                    d(!1), g(null)
                },
                children: "返回修改"
            }), n.jsx(F, {
                variant: "danger",
                disabled: y || e.length === 0,
                onClick: () => {
                    k()
                },
                children: y ? "归档中…" : b.length > 0 && !u ? "继续" : "确认归档"
            })]
        }),
        children: n.jsxs("div", {
            className: "space-y-4 text-sm",
            children: [n.jsx("p", {
                children: "归档后，账号将停止使用并从账号池列表隐藏。供应商归属、历史记录和 7d/30d 历史统计会保留。"
            }), u ? n.jsxs(n.Fragment, {
                children: [n.jsxs("p", {
                    className: "text-[var(--warn)]",
                    children: ["以下 ", b.length, " 个账号不是异常状态，归档后将立即停止使用，请再次确认。"]
                }), n.jsxs("ul", {
                    className: "max-h-36 overflow-auto list-disc pl-5",
                    children: [b.slice(0, 20).map(N => n.jsx("li", {
                        children: N.name
                    }, N.id)), b.length > 20 && n.jsxs("li", {
                        children: ["另有 ", b.length - 20, " 个非异常账号"]
                    })]
                }), n.jsxs("p", {
                    children: ["绑定 IP：", n.jsx("strong", {
                        children: a ? "释放绑定 IP" : "保留绑定 IP"
                    })]
                })]
            }) : n.jsxs("fieldset", {
                className: "space-y-3",
                disabled: y,
                children: [n.jsx("legend", {
                    className: "mb-3",
                    children: "是否释放账号绑定的 IP？"
                }), n.jsxs("label", {
                    className: "flex items-start gap-2 rounded border border-border p-3",
                    children: [n.jsx("input", {
                        type: "radio",
                        name: _,
                        value: "keep",
                        checked: !a,
                        onChange: () => o(!1)
                    }), n.jsxs("span", {
                        children: [n.jsx("strong", {
                            children: "保留绑定 IP（默认）"
                        }), n.jsx("span", {
                            className: "block text-muted-foreground",
                            children: "保留账号与代理的绑定关系。"
                        })]
                    })]
                }), n.jsxs("label", {
                    className: "flex items-start gap-2 rounded border border-border p-3",
                    children: [n.jsx("input", {
                        type: "radio",
                        name: _,
                        value: "release",
                        checked: a,
                        onChange: () => o(!0)
                    }), n.jsxs("span", {
                        children: [n.jsx("strong", {
                            children: "释放绑定 IP"
                        }), n.jsx("span", {
                            className: "block text-muted-foreground",
                            children: "解除这些账号的代理绑定，释放绑定额度供后续分配；代理本身不会被删除，其他账号的绑定不受影响。"
                        })]
                    })]
                })]
            }), x && n.jsx("div", {
                role: "alert",
                className: "rounded border border-[var(--err)]/30 bg-[var(--err)]/5 p-3 text-[var(--err)]",
                children: x
            })]
        })
    })
}
