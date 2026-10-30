function G9() {
    const {
        theme: e,
        setTheme: t
    } = F9();
    return n.jsx("div", {
        className: "flex items-center gap-0.5 rounded p-0.5 bg-muted",
        children: z9.map(({
            value: r,
            icon: s,
            label: i
        }) => n.jsx("button", {
            title: i,
            onClick: () => t(r),
            className: `flex items-center justify-center w-5 h-5 rounded transition-colors ${e===r?"bg-card text-foreground shadow-[var(--shadow-elev)]":"text-muted-foreground hover:text-foreground"}`,
            children: n.jsx(s, {})
        }, r))
    })
}
const q9 = "account_pool_view",
    nj = {
        hidden: "不可见",
        view: "只能查看",
        edit: "可查看和调整"
    };

function si(e) {
    return (e == null ? void 0 : e.role) === "vendor"
}

function Eu(e) {
    return si(e) && (e == null ? void 0 : e.vendor_role) === "admin"
}

function isVendorAgent(e) {
    return si(e) && (e == null ? void 0 : e.vendor_role) === "agent"
}

function wk(e) {
    return (e == null ? void 0 : e.role) === "admin" || Eu(e) || isVendorAgent(e)
}

function K9(e) {
    return !si(e) || (e == null ? void 0 : e.can_view_pool_accounts) === !0
}

function m4(e) {
    return !si(e) || (e == null ? void 0 : e.can_view_account_policy) !== !1
}

function p4(e) {
    return !si(e) || (e == null ? void 0 : e.can_edit_account_policy) === !0
}
const W9 = "account_policy_hidden";

function UB(e) {
    return (e == null ? void 0 : e.code) === W9
}
const J9 = "account_policy_read_only";

function V9(e) {
    return (e == null ? void 0 : e.code) === J9
}

function jk(e) {
    return (e == null ? void 0 : e.account_policy_visible) === !1
}

function fy(e) {
    var t;
    return (e == null ? void 0 : e.role) === "admin" || (e == null ? void 0 : e.role) === "account_viewer" || si(e) || !!((t = e == null ? void 0 : e.permissions) != null && t.includes(q9))
}

function Y9(e) {
    return (e == null ? void 0 : e.role) === "admin" || si(e)
}

function yl(e) {
    return (e == null ? void 0 : e.role) === "admin"
}

function X9(e) {
    return !!e
}
const pA = [{
        title: "概览",
        items: [{
            label: "总览",
            path: "/"
        }, {
            label: "用量",
            path: "/usage"
        }, {
            label: "请求日志",
            path: "/logs"
        }]
    }, {
        title: "接入",
        items: [{
            label: "令牌管理",
            path: "/clients"
        }]
    }, {
        title: "账户",
        items: [{
            label: "套餐",
            path: "/plans"
        }, {
            label: "账单",
            path: "/billing"
        }, {
            label: "设置",
            path: "/settings"
        }]
    }],
    Q9 = [{
        title: "运营",
        items: [{
            label: "总览",
            path: "/admin"
        }, {
            label: "账号池",
            path: "/admin/accounts"
        }, {
            label: "已归档账号",
            path: "/admin/archived-accounts"
        }, {
            label: "策略模板",
            path: "/admin/policy-templates"
        }, {
            label: "自动上号",
            path: "/admin/onboarding"
        }, {
            label: "CC 伪装模板",
            path: "/admin/cc-disguise"
        }, {
            label: "TLS 指纹",
            path: "/admin/tls-profiles"
        }, {
            label: "账号组",
            path: "/admin/groups"
        }, {
            label: "GPT模型映射",
            path: "/admin/claude-openai-model-mappings"
        }, {
            label: "用户与客户端",
            path: "/admin/users"
        }, {
            label: "供应商",
            path: "/admin/vendors"
        }]
    }, {
        title: "计费",
        items: [{
            label: "套餐与价格",
            path: "/admin/plans"
        }, {
            label: "推广活动",
            path: "/admin/campaigns"
        }]
    }, {
        title: "观测",
        items: [{
            label: "请求日志",
            path: "/admin/logs"
        }, {
            label: "日志推送",
            path: "/admin/log-export"
        }, {
            label: "审核日志",
            path: "/admin/moderation-logs"
        }, {
            label: "Key 用量",
            path: "/admin/key-usage"
        }, {
            label: "指标",
            path: "/admin/metrics"
        }, {
            label: "账号生命周期",
            path: "/admin/account-lifecycle"
        }, {
            label: "告警中心",
            path: "/admin/alerts"
        }, {
            label: "审计日志",
            path: "/admin/audit"
        }]
    }, {
        title: "系统",
        items: [{
            label: "代理配置",
            path: "/admin/proxies"
        }, {
            label: "系统",
            path: "/admin/system"
        }, {
            label: "宿主机监控",
            path: "/admin/host-monitor"
        }, {
            label: "系统监控",
            path: "/admin/system-monitor"
        }, {
            label: "系统日志",
            path: "/admin/kibana"
        }]
    }],
    xA = [{
        title: "运营",
        items: [{
            label: "账号池",
            path: "/admin/accounts"
        }, {
            label: "已归档账号",
            path: "/admin/archived-accounts"
        }, {
            label: "代理配置",
            path: "/admin/proxies"
        }]
    }, {
        title: "观测",
        items: [{
            label: "用量",
            path: "/usage"
        }, {
            label: "用量统计",
            path: "/admin/vendor-usage"
        }]
    }],
    Z9 = {
        title: "观察",
        items: [{
            label: "账号池",
            path: "/admin/accounts"
        }]
    };

function eK(e, t) {
    return t.openaiFeaturesEnabled ? e : e.map(r => ({
        ...r,
        items: r.items.filter(s => s.path !== "/admin/claude-openai-model-mappings")
    })).filter(r => r.items.length > 0)
}

function tK(e, t, r = {}) {
    return yl(e) && t === "admin" ? eK(Q9, r) : Eu(e) || isVendorAgent(e) ? xA.map(s => s.title === "运营" ? {
        ...s,
        items: [...s.items, {
            label: isVendorAgent(e) ? "下属供应商管理" : "子账号管理",
            path: "/admin/vendors"
        }]
    } : s) : si(e) ? xA : !yl(e) && fy(e) ? [...pA, Z9] : pA
}

function rK(e, t) {
    return yl(e) && t === "admin" ? "管理员控制台" : isVendorAgent(e) ? "总代理控制台" : Eu(e) ? "供应商管理员控制台" : si(e) ? "供应商控制台" : !yl(e) && fy(e) ? "账号观察员控制台" : "用户控制台"
}
