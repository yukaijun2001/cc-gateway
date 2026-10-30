function fK() {
    const [e, t] = p.useState(""), [r, s] = p.useState(""), [i, a] = p.useState(""), [o, u] = p.useState(!1), d = ai(), h = async m => {
        m.preventDefault(), a(""), u(!0);
        try {
            const x = await Q("/auth/admin-login", {
                method: "POST",
                body: JSON.stringify({
                    identifier: e,
                    email: e,
                    password: r
                })
            });
            io(x.access_token), Or.setState({
                user: x.user,
                loading: !1
            }), d(x.user.role === "vendor" ? "/admin/accounts" : "/admin")
        } catch (x) {
            a(x instanceof Error ? x.message : "Login failed")
        } finally {
            u(!1)
        }
    };
    return n.jsx("div", {
        className: "min-h-screen flex items-center justify-center bg-background",
        children: n.jsxs("div", {
            className: "w-full max-w-sm px-8 py-10 bg-card rounded-2xl border border-[var(--color-gray-6)] shadow-sm",
            children: [n.jsx("div", {
                className: "w-10 h-10 rounded-xl bg-[var(--primary)] flex items-center justify-center mb-6",
                children: n.jsx("svg", {
                    width: "18",
                    height: "18",
                    viewBox: "0 0 24 24",
                    fill: "none",
                    stroke: "var(--primary-foreground)",
                    strokeWidth: "2.5",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    children: n.jsx("path", {
                        d: "M13 2L3 14h9l-1 8 10-12h-9l1-8z"
                    })
                })
            }), n.jsx("h1", {
                className: "text-[18px] font-semibold text-[var(--color-gray-1)] mb-7",
                children: "后台登录"
            }), n.jsxs("form", {
                onSubmit: h,
                className: "flex flex-col gap-4",
                children: [n.jsxs("div", {
                    children: [n.jsx("label", {
                        className: "block text-[12px] font-medium text-[var(--color-gray-2)] mb-1.5",
                        children: "邮箱或用户名"
                    }), n.jsx("input", {
                        type: "text",
                        autoFocus: !0,
                        value: e,
                        onChange: m => t(m.target.value),
                        placeholder: "admin@example.com / admin",
                        required: !0,
                        className: "w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all bg-background focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_25%,transparent)] placeholder:text-[var(--color-gray-4)]"
                    })]
                }), n.jsxs("div", {
                    children: [n.jsx("label", {
                        className: "block text-[12px] font-medium text-[var(--color-gray-2)] mb-1.5",
                        children: "密码"
                    }), n.jsx("input", {
                        type: "password",
                        value: r,
                        onChange: m => s(m.target.value),
                        placeholder: "••••••••",
                        required: !0,
                        className: "w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all bg-background focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_25%,transparent)] placeholder:text-[var(--color-gray-4)]"
                    })]
                }), i && n.jsx("p", {
                    className: "text-[13px] text-[var(--err)] bg-[var(--err-weak)] rounded-lg px-3 py-2",
                    children: i
                }), n.jsx("button", {
                    type: "submit",
                    disabled: o,
                    className: "w-full py-2.5 rounded-xl text-[14px] font-semibold text-[var(--primary-foreground)] transition-all",
                    style: {
                        background: o ? "var(--color-gray-4)" : "var(--primary)",
                        cursor: o ? "not-allowed" : "pointer"
                    },
                    children: o ? "登录中…" : "登录"
                })]
            })]
        })
    })
}
const Sk = ["username", "role", "email", "status", "account_count", "creation_counts", "proxy_count", "today_cost", "cost_7d", "cost_30d", "opus_usage", "fable_usage", "created_at", "action"],
    gf = [...Sk],
    sj = ["username", "action"],
    mK = {
        username: "用户名",
        role: "身份 / 上级",
        email: "邮箱",
        status: "状态",
        account_count: "名下账号数",
        creation_counts: "累计创建（含归档）",
        proxy_count: "名下代理数",
        today_cost: "今日消耗",
        cost_7d: "7d 消耗",
        cost_30d: "30d 消耗",
        opus_usage: "Opus 已用额度",
        fable_usage: "Fable 已用额度",
        created_at: "创建时间",
        action: "操作"
    },
    v4 = "admin.vendors.visible-columns.v1";

function pK(e) {
    return Sk.includes(e)
}

function gA(e) {
    const t = Array.isArray(e) ? e.filter(s => typeof s == "string") : gf,
        r = new Set(sj);
    for (const s of t) pK(s) && r.add(s);
    return Sk.filter(s => r.has(s))
}

function ij(e) {
    return e && typeof e == "object" && "version" in e && (e.version === 1 || e.version === 2) && "columns" in e && Array.isArray(e.columns) ? gA(e.version === 1 ? [...e.columns, "creation_counts"] : e.columns) : Array.isArray(e) ? gA(e) : gf
}

function my(e) {
    return e === "agent" ? "总代理" : e === "admin" ? "供应商管理员" : "普通供应商"
}

function xK(e) {
    return e ? `上级：${e}` : "无上级"
}

function vendorOwnershipLine(e) {
    return e.vendor_role === "agent" ? `名下 ${e.agent_member_count ?? 0} 个供应商` : e.agent_name ? `归属：${e.agent_name}` : "未归属总代理"
}

function py(e) {
    const t = e.vendor_role === "admin" || e.vendor_role === "standard" || e.vendor_role === "agent" ? e.vendor_role : void 0;
    return {
        value: e.id,
        label: e.status && e.status !== "active" ? `${e.username}（已停用）` : e.username,
        hint: e.email ?? void 0,
        identity: t ? my(t) : void 0,
        parent: t === "agent" ? "无上级" : t ? xK(e.parent_vendor_name) : void 0
    }
}

function gK(e) {
    return e === "active" ? "正常" : "已停用"
}

function vK(e) {
    return [e.username, e.email ?? "", my(e.vendor_role), e.parent_vendor_name ? `上级：${e.parent_vendor_name}` : "无上级", e.agent_name ? `归属：${e.agent_name}` : "", gK(e.status)].join(" ").toLowerCase()
}

function BK(e, t) {
    const r = t.trim().toLowerCase();
    return r ? e.filter(s => vK(s).includes(r)) : e
}

function _K(e, t) {
    return t === "all" ? e : e.filter(r => r.vendor_role === t)
}

function yK(e, t, r = "all") {
    return BK(_K(e, r), t)
}

function bK(e) {
    return e >= gf.length ? 1600 : Math.max(720, e * 140)
}
const ox = 20,
    kk = [20, 50];
