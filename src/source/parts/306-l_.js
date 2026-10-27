function l_({
    hint: e,
    rows: t,
    className: r = ""
}) {
    const s = p.useRef(null),
        i = p.useRef(null),
        a = p.useId(),
        [o, u] = p.useState(!1),
        [d, h] = p.useState(!1),
        [m, x] = p.useState({
            left: au,
            top: au,
            width: NT,
            above: !1
        }),
        g = o || d,
        B = p.useCallback(() => {
            var O;
            const _ = s.current;
            if (!_) return;
            const b = _.getBoundingClientRect(),
                y = Math.min(NT, Math.max(0, window.innerWidth - au * 2)),
                j = ((O = i.current) == null ? void 0 : O.offsetHeight) ?? 240,
                k = Math.min(Math.max(au, b.left), Math.max(au, window.innerWidth - y - au)),
                D = window.innerHeight - b.bottom < j + Hv + au && b.top > j + Hv + au;
            x({
                left: k,
                top: D ? b.top - Hv : b.bottom + Hv,
                width: y,
                above: D
            })
        }, []);
    return p.useLayoutEffect(() => {
        if (g) return B(), window.addEventListener("resize", B), window.addEventListener("scroll", B, !0), () => {
            window.removeEventListener("resize", B), window.removeEventListener("scroll", B, !0)
        }
    }, [B, g]), n.jsxs(n.Fragment, {
        children: [n.jsxs("button", {
            ref: s,
            type: "button",
            "aria-describedby": g ? a : void 0,
            "aria-label": `查看 ${e} 详情`,
            onMouseEnter: () => u(!0),
            onMouseLeave: () => u(!1),
            onFocus: () => h(!0),
            onBlur: () => h(!1),
            className: `inline-flex max-w-full cursor-help items-center gap-1 border-b border-dotted border-[var(--ink-3)] text-left font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:ring-2 focus-visible:ring-[var(--ink)]/30 ${r}`,
            children: [n.jsx("span", {
                className: "truncate",
                children: e
            }), n.jsx(ete, {
                size: 11,
                className: "shrink-0 text-[var(--ink-3)]"
            })]
        }), g && uy.createPortal(n.jsxs("div", {
            ref: i,
            id: a,
            role: "tooltip",
            style: {
                left: m.left,
                top: m.top,
                width: m.width,
                transform: m.above ? "translateY(-100%)" : void 0
            },
            className: "pointer-events-none fixed z-[100] overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-pop)]",
            children: [n.jsxs("div", {
                className: "border-b border-[var(--rule)] bg-[var(--mute-bg)] px-3 py-2",
                children: [n.jsx("div", {
                    className: "text-[10px] text-[var(--ink-3)]",
                    children: "Session Key 详情"
                }), n.jsx("div", {
                    className: "mt-1 break-all font-mono text-[12px] text-[var(--ink)]",
                    children: e
                })]
            }), n.jsx("dl", {
                className: "grid grid-cols-[76px_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-3 py-2.5 text-[10px]",
                children: t.map(_ => n.jsxs("div", {
                    className: "contents",
                    children: [n.jsx("dt", {
                        className: "text-[var(--ink-3)]",
                        children: _.label
                    }), n.jsx("dd", {
                        className: `min-w-0 break-words font-mono ${_.tone==="error"?"text-[var(--err)]":_.tone==="success"?"text-[var(--ok)]":"text-[var(--ink-2)]"}`,
                        children: _.value ?? "-"
                    })]
                }, _.label))
            })]
        }), document.body)]
    })
}
const tN = ["pending", "running", "imported", "failed", "duplicate", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required", "paused"],
    g6 = new Set(["failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required"]),
    np = new Set(["failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required", "paused"]),
    ET = {
        all: "全部失败状态",
        failed: "一般失败",
        proxy_failed: "代理失败",
        quota_blocked: "额度阻塞",
        sk_invalid: "SK 异常",
        reauth_required: "需要重新登录"
    },
    DT = {
        all: "全部",
        pending: "待处理",
        running: "处理中",
        failed: "失败",
        duplicate: "重复",
        imported: "已导入"
    },
    OT = Object.fromEntries(tN.map(e => [e, 0]));

function yte(e, t) {
    return e === "all" ? tN : e !== "failed" ? [e] : t === "all" ? [...g6] : [t]
}

function G0(e, t) {
    return t === "all" ? tN.reduce((r, s) => r + (e[s] ?? 0), 0) : t === "failed" ? [...g6].reduce((r, s) => r + (e[s] ?? 0), 0) : e[t] ?? 0
}

function q0(e) {
    return e === "lt" ? "<" : ">"
}

function AT(e) {
    return e === "created" ? "等待执行" : e === "running" ? "执行中" : e === "succeeded" ? "成功" : e === "cancelled" ? "已取消" : "失败"
}

function TT(e) {
    return e === "succeeded" ? "ok" : e === "failed" ? "err" : e === "created" ? "warn" : "mute"
}

function Ml(e) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "-"
}

function v6(e) {
    return e === "auto" ? "自动代理" : e === "manual" ? "指定代理" : "直连"
}

function K0(e) {
    const t = e.config && typeof e.config == "object" ? e.config : {},
        r = [e.task_name ? `规则：${e.task_name}` : "未关联规则", v6(t.proxy_mode)],
        s = Array.isArray(t.group_ids) ? t.group_ids : [];
    return s.length > 0 && r.push(`${s.length} 个分组`), t.cc_template_id && r.push("指定模板"), r.join(" · ")
}

function Up(e) {
    return (e.config && typeof e.config == "object" ? e.config : {}).proxy_mode === "direct" ? "直连" : e.bound_proxy_display ? e.bound_proxy_display : e.status === "proxy_failed" ? "绑定失败" : "待预绑定"
}

function PT(e) {
    return (e.config && typeof e.config == "object" ? e.config.proxy_mode : null) !== "direct" && (e.status === "pending" || e.status === "proxy_failed")
}

