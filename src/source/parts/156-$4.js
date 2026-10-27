function $4({
    enabled: e,
    rules: t,
    onChange: r
}) {
    const [s, i] = p.useState(""), [a, o] = p.useState(null), [u, d] = p.useState(""), h = Ed(t);

    function m(g, B) {
        o(null), d(""), r(g, B)
    }

    function x() {
        try {
            const g = e ? ZJ(s, t) : {
                system: s,
                hits: []
            };
            o({
                before: s,
                after: g.system,
                hits: e ? g.hits.map(B => `第 ${B.line} 行 ${B.name}：${B.count} 处`).join("；") || "未命中，原文透传" : "开关已关闭，原文透传"
            }), d("")
        } catch (g) {
            o(null), d(g instanceof Error ? g.message : "预览失败")
        }
    }
    return n.jsxs("div", {
        className: "space-y-2 rounded border border-[var(--rule)] p-3",
        children: [n.jsx(bt, {
            label: "System 自定义重写",
            checked: e,
            onChange: g => m(g.target.checked, t)
        }), n.jsx("p", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "只替换 System 文本中命中的片段，保留工具、消息和块属性。不改响应内容。保存后对新请求生效。"
        }), n.jsxs("div", {
            className: "flex flex-wrap gap-2",
            children: [F4.map(g => n.jsxs(F, {
                type: "button",
                size: "sm",
                variant: "ghost",
                disabled: !!h,
                onClick: () => m(e, QJ(t, JSON.stringify(g))),
                children: ["添加 ", g.name]
            }, g.name)), n.jsx(F, {
                type: "button",
                size: "sm",
                variant: "ghost",
                onClick: () => m(e, xy),
                children: "恢复两条默认规则"
            })]
        }), n.jsx("textarea", {
            "aria-label": "System 重写规则",
            "aria-invalid": !!h,
            spellCheck: !1,
            className: "w-full min-h-[140px] rounded border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-[12px]",
            value: t,
            onChange: g => m(e, g.target.value)
        }), n.jsx("p", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "每行一个 JSON，依次执行一次。find 为匹配文本，replace 为空则删除；regex: true 启用 RE2 正则，flags 支持 g/i/m/s（默认 g），捕获组用 $1–$99，enabled: false 暂停单条。留空不替换。"
        }), n.jsx("code", {
            className: "block whitespace-pre-wrap text-[11px]",
            children: `{"find":"old","replace":"new"}
{"regex":true,"find":"^prefix:.*$","flags":"gm","replace":""}`
        }), h && n.jsxs("p", {
            role: "alert",
            className: "text-[12px] text-[var(--err)]",
            children: [h, "（修正后才能保存）"]
        }), n.jsxs("details", {
            children: [n.jsx("summary", {
                className: "cursor-pointer text-[12px]",
                children: "本地预览（不请求上游）"
            }), n.jsx("textarea", {
                "aria-label": "待预览的 System 文本",
                placeholder: "粘贴 System 文本",
                className: "mt-2 w-full min-h-[80px] rounded border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-[12px]",
                value: s,
                onChange: g => {
                    i(g.target.value), o(null)
                }
            }), n.jsx(F, {
                type: "button",
                size: "sm",
                variant: "ghost",
                disabled: !!h,
                onClick: x,
                children: "预览替换"
            }), u && n.jsx("p", {
                role: "alert",
                className: "text-[var(--err)] text-[12px]",
                children: u
            }), a && n.jsxs("div", {
                className: "space-y-2 text-[12px]",
                "aria-live": "polite",
                children: [n.jsx("p", {
                    children: a.hits
                }), n.jsxs("div", {
                    className: "grid gap-2 sm:grid-cols-2",
                    children: [n.jsxs("div", {
                        children: ["原文", n.jsx("pre", {
                            className: "max-h-[240px] overflow-auto whitespace-pre-wrap border border-[var(--rule)] p-2",
                            children: a.before
                        })]
                    }), n.jsxs("div", {
                        children: ["替换后", n.jsx("pre", {
                            className: "max-h-[240px] overflow-auto whitespace-pre-wrap border border-[var(--rule)] p-2",
                            children: a.after
                        })]
                    })]
                })]
            })]
        })]
    })
}

function hd(e) {
    if (!e || e.plan === "unknown") return "套餐待识别";
    const t = {
        pro: "Pro",
        max: "Max",
        team: "Team",
        enterprise: "Enterprise",
        free: "Free"
    } [e.plan] ?? "套餐待识别";
    return ["team", "enterprise"].includes(e.plan) ? `${t} · ${e.seat_tier==="premium"?"Premium":e.seat_tier==="standard"?"Standard":"席位待识别"}` : t
}

function H4(e, t) {
    if (e != null && e.fable5_cooldown) {
        const r = Math.max(1, Math.ceil((e.fable5_cooldown_remaining_seconds ?? 0) / 60));
        return `${/credits/i.test(e.fable5_cooldown_reason??"")?"需 Usage credits":"冷却中"} · ${r} 分钟`
    }
    return (t == null ? void 0 : t.fable_access) === "credits_required" ? t.extra_usage_enabled === !1 ? "需 Usage credits · 未启用" : "需 Usage credits" : (t == null ? void 0 : t.fable_access) === "unknown" ? "权限待确认" : null
}

