async function o4(e, t, r) {
    const s = {
        "Content-Type": "application/json",
        ...t.headers
    };
    of && (s.Authorization = `Bearer ${of}`);
    const i = await fetch(`${Zw}${e}`, {
        ...t,
        headers: s,
        credentials: "include"
    });
    if (i.status === 401) {
        if (!i9(e)) throw await a0(i);
        if (await l4()) {
            s.Authorization = `Bearer ${of}`;
            const o = await fetch(`${Zw}${e}`, {
                ...t,
                headers: s,
                credentials: "include"
            });
            if (!o.ok) throw await a0(o);
            return r(o)
        }
        throw io(null), e.includes("/auth/") || s4(), new Ia(401, "session_expired", "Session expired")
    }
    if (!i.ok) throw await a0(i);
    return r(i)
}

function Q(e, t = {}) {
    return runConsoleRequest(() => o4(e, t, r => r.json()), e)
}

function c4(e, t = {}) {
    return runConsoleRequest(() => o4(e, t, r => r.text()), e)
}

function l9() {
    return Q("/admin/license/status")
}

function o9() {
    return Q("/admin/license/refresh", {
        method: "POST"
    })
}

function c9(e) {
    return Q("/admin/license/offline", {
        method: "POST",
        body: JSON.stringify(e)
    })
}

function u9(e) {
    return Q("/admin/license/online", {
        method: "POST",
        body: JSON.stringify(e)
    })
}

function d9() {
    return Q("/admin/system/gateway/workers")
}

function h9(e) {
    return Q("/admin/system/gateway/workers", {
        method: "POST",
        body: JSON.stringify({
            workers: e
        })
    })
}
of && a4(of);
const nA = ["magic_code"],
    Or = dy(e => ({
        user: null,
        loading: !0,
        authMethods: nA,
        fetchAuthMethods: async () => {
            const t = await Q("/auth/methods"),
                r = Array.isArray(t.methods) && t.methods.length > 0 ? t.methods : nA;
            return e({
                authMethods: r
            }), r
        },
        sendCode: async t => ({
            isNewUser: (await Q("/auth/send-code", {
                method: "POST",
                body: JSON.stringify({
                    email: t
                })
            })).is_new_user
        }),
        verifyCode: async (t, r) => {
            const s = await Q("/auth/verify-code", {
                method: "POST",
                body: JSON.stringify({
                    email: t,
                    code: r
                })
            });
            return s.access_token ? (io(s.access_token), e({
                user: s.user
            }), {
                user: s.user
            }) : {
                needsUsername: s.needs_username,
                verifiedToken: s.verified_token
            }
        },
        completeRegister: async (t, r, s, i) => {
            const a = await Q("/auth/complete-register", {
                method: "POST",
                body: JSON.stringify({
                    email: t,
                    username: r,
                    verified_token: s,
                    invite_code: i || void 0
                })
            });
            io(a.access_token), e({
                user: a.user
            })
        },
        passwordLogin: async (t, r) => {
            const s = await Q("/auth/login", {
                method: "POST",
                body: JSON.stringify({
                    email: t,
                    password: r
                })
            });
            io(s.access_token), e({
                user: s.user
            })
        },
        passwordRegister: async (t, r, s, i) => {
            const a = await Q("/auth/register-password", {
                method: "POST",
                body: JSON.stringify({
                    email: t,
                    username: r,
                    password: s,
                    invite_code: i || void 0
                })
            });
            io(a.access_token), e({
                user: a.user
            })
        },
        logout: async () => {
            await Q("/auth/logout", {
                method: "POST"
            }).catch(() => {}), io(null), e({
                user: null
            })
        },
        fetchMe: async () => {
            try {
                const t = await Q("/auth/me");
                e({
                    user: t,
                    loading: !1
                })
            } catch {
                e({
                    user: null,
                    loading: !1
                })
            }
        },
        setUserFromToken: async t => {
            io(t);
            try {
                const r = await Q("/auth/me");
                e({
                    user: r,
                    loading: !1
                })
            } catch {
                e({
                    user: null,
                    loading: !1
                })
            }
        }
    }));

function yd() {
    Or.setState(e => e.user && e.user.can_view_account_policy !== !1 ? {
        user: {
            ...e.user,
            can_view_account_policy: !1,
            can_edit_account_policy: !1,
            account_policy_access: "hidden"
        }
    } : e)
}

function f9() {
    Or.setState(e => e.user && e.user.can_edit_account_policy !== !1 ? {
        user: {
            ...e.user,
            can_edit_account_policy: !1,
            account_policy_access: "view"
        }
    } : e)
}
const u4 = dy(e => ({
    enabled: !1,
    load: async () => {
        try {
            const t = await Q("/auth/features");
            e({
                enabled: t.openai_features_enabled === !0
            })
        } catch {
            e({
                enabled: !1
            })
        }
    }
}));

function Bk() {
    return u4(e => e.enabled)
}
const m9 = dy(e => ({
        viewAs: localStorage.getItem("cc.viewAs") || "user",
        sidebarOpen: !1,
        setViewAs: t => {
            localStorage.setItem("cc.viewAs", t), e({
                viewAs: t
            })
        },
        setSidebarOpen: t => e({
            sidebarOpen: t
        }),
        toggleSidebar: () => e(t => ({
            sidebarOpen: !t.sidebarOpen
        }))
    })),
    p9 = {
        "common.loading": "加载中...",
        "common.save": "保存",
        "common.cancel": "取消",
        "common.confirm": "确认",
        "common.delete": "删除",
        "common.edit": "编辑",
        "common.create": "创建",
        "common.search": "搜索",
        "common.optional": "选填",
        "common.required": "必填",
        "common.back": "返回",
        "common.next": "下一步",
        "common.submit": "提交",
        "common.retry": "重试",
        "common.close": "关闭",
        "common.copy": "复制",
        "common.copied": "已复制",
        "common.enabled": "启用",
        "common.disabled": "禁用",
        "common.active": "活跃",
        "common.inactive": "未活跃",
        "common.status": "状态",
        "common.actions": "操作",
        "common.name": "名称",
        "common.type": "类型",
        "common.date": "日期",
        "common.amount": "金额",
        "common.total": "合计",
        "common.none": "无",
        "common.yes": "是",
        "common.no": "否",
        "common.error": "错误",
        "common.success": "成功",
        "auth.signIn": "登录",
        "auth.signInDesc": "输入邮箱继续，我们会发送验证码。",
        "auth.email": "邮箱地址",
        "auth.emailPlaceholder": "you@example.com",
        "auth.password": "密码",
        "auth.passwordPlaceholder": "至少 8 位",
        "auth.passwordTooShort": "密码至少 8 位",
        "auth.magicCode": "验证码",
        "auth.passwordLogin": "密码登录",
        "auth.passwordRegister": "密码注册",
        "auth.signInWithPassword": "登录",
        "auth.createWithPassword": "注册",
        "auth.noAuthMethods": "当前未启用可用的登录方式",
        "auth.needAccount": "还没有账号？",
        "auth.alreadyHaveAccount": "已有账号？",
        "auth.continueWithEmail": "继续",
        "auth.sending": "发送中...",
        "auth.checkInbox": "查看邮箱",
        "auth.codeSentTo": "验证码已发送至",
        "auth.adminLogin": "管理员登录",
        "auth.adminHint": "管理请右上角登录",
        "auth.waitingVerification": "等待验证...",
        "auth.clickLinkOrWait": "点击邮件中的链接即可登录",
        "auth.enterCodeManually": "或手动输入验证码",
        "auth.verificationCode": "输入验证码",
        "auth.verify": "验证",
        "auth.verifying": "验证中...",
        "auth.changeEmail": "更换邮箱",
        "auth.resendCode": "重新发送",
        "auth.resendIn": "重新发送 ({0}s)",
        "auth.welcomeAboard": "即将完成",
        "auth.chooseUsername": "选择一个用户名完成注册",
        "auth.username": "用户名",
        "auth.usernamePlaceholder": "alice",
        "auth.inviteCode": "邀请码",
        "auth.inviteCodePlaceholder": "例如 SPRING-a3f8c2",
        "auth.inviteCodeHint": "填写邀请码，你和邀请人都可获得奖励。",
        "auth.createAccount": "创建账号",
        "auth.creatingAccount": "创建中...",
        "auth.enterEmail": "请输入邮箱",
        "auth.enter6DigitCode": "请输入 6 位验证码",
        "auth.chooseAUsername": "请输入用户名",
        "auth.signingIn": "登录中...",
        "auth.invalidCallback": "无效的回调链接",
        "auth.linkExpired": "链接已过期，请重新获取",
        "auth.accountSuspended": "账号已被暂停",
        "auth.somethingWentWrong": "出错了，请重试",
        "auth.backToSignIn": "返回登录",
        "brand.name": "Claude Gateway",
        "brand.tagline": "管理你的 Claude Code 使用，追踪成本，控制访问。",
        "brand.heroTitle": "你的 Claude Code",
        "brand.heroHighlight": "控制中心。",
        "brand.heroDesc": "追踪用量、管理权限、控制成本 — 一站式管理面板。",
        "brand.featureUsage": "用量分析",
        "brand.featureUsageDesc": "实时 Token 和费用追踪",
        "brand.featureMultiDevice": "多设备管理",
        "brand.featureMultiDeviceDesc": "跨团队管理 API 密钥",
        "brand.featureBilling": "智能计费",
        "brand.featureBillingDesc": "透明的按请求计价",
        "brand.poweredBy": "基于 Anthropic Claude API",
        "nav.dashboard": "仪表盘",
        "nav.usage": "用量",
        "nav.clients": "客户端",
        "nav.plans": "套餐",
        "nav.billing": "账单",
        "nav.invite": "邀请好友",
        "nav.rewards": "奖励",
        "nav.webhooks": "Webhooks",
        "nav.settings": "设置",
        "nav.admin": "管理",
        "nav.adminUsers": "用户管理",
        "nav.adminClients": "客户端管理",
        "nav.adminQuotas": "配额管理",
        "nav.adminCosts": "费用管理",
        "nav.adminPricing": "定价管理",
        "nav.adminCampaigns": "活动管理",
        "nav.adminSystem": "系统设置",
        "nav.adminPlans": "套餐管理",
        "nav.adminAccounts": "OAuth 账号",
        "nav.adminProxies": "出站代理",
        "nav.adminFingerprints": "指纹预设",
        "nav.logout": "退出登录",
        "nav.sectionDashboard": "Dashboard",
        "nav.sectionManage": "管理",
        "nav.sectionFinance": "财务",
        "nav.sectionSocial": "社交",
        "nav.sectionSystem": "系统",
        "nav.sectionAdmin": "管理员",
        "dashboard.title": "仪表盘",
        "dashboard.totalRequests": "总请求数",
        "dashboard.totalCost": "总费用",
        "dashboard.totalTokens": "总 Token",
        "dashboard.avgLatency": "平均延迟",
        "clients.title": "客户端",
        "clients.apiKey": "API 密钥",
        "clients.createClient": "创建客户端",
        "clients.noClients": "暂无客户端",
        "usage.title": "用量统计",
        "usage.period": "时间段",
        "usage.model": "模型",
        "usage.requests": "请求数",
        "usage.tokens": "Token 数",
        "usage.cost": "费用",
        "usage.latency": "延迟",
        "plans.title": "套餐",
        "plans.currentPlan": "当前套餐",
        "plans.subscribe": "订阅",
        "plans.balance": "余额",
        "billing.title": "账单",
        "billing.invoices": "发票",
        "billing.payments": "支付记录",
        "invite.title": "邀请好友",
        "invite.yourCode": "你的邀请码",
        "invite.invited": "已邀请",
        "invite.getCode": "获取邀请码",
        "rewards.title": "奖励记录",
        "rewards.noRewards": "暂无奖励",
        "settings.title": "设置",
        "settings.profile": "个人资料",
        "settings.language": "语言",
        "webhooks.title": "Webhooks",
        "webhooks.createWebhook": "创建 Webhook",
        "webhooks.noWebhooks": "暂无 Webhook",
        "keyUsage.title": "令牌用量查询",
        "keyUsage.subtitle": "输入你的 API 令牌即可查看用量，无需登录。",
        "keyUsage.tokenPlaceholder": "你的 API 令牌",
        "keyUsage.query": "查询",
        "keyUsage.show": "显示",
        "keyUsage.hide": "隐藏",
        "keyUsage.window5h": "近 5 小时",
        "keyUsage.window7d": "近 7 天",
        "keyUsage.windowTotal": "累计",
        "keyUsage.requests": "请求数",
        "keyUsage.tokens": "令牌数",
        "keyUsage.cost": "费用",
        "keyUsage.remaining": "剩余额度",
        "keyUsage.createdAt": "创建时间",
        "keyUsage.status": "状态",
        "keyUsage.unlimited": "无限制",
        "keyUsage.error404": "令牌无效或暂无数据",
        "keyUsage.error429": "请求过于频繁",
        "keyUsage.errorGeneric": "出错了，请稍后重试。",
        "keyUsage.dashboardWindow": "窗口",
        "keyUsage.dashboardMetric": "指标",
        "keyUsage.metricRequests": "请求数",
        "keyUsage.metricTokens": "Token",
        "keyUsage.filterModel": "模型",
        "keyUsage.filterModelAll": "全部",
        "keyUsage.exportCsv": "导出 CSV",
        "keyUsage.loading": "加载中…",
        "keyUsage.noData": "暂无数据",
        "keyUsage.byHour": "按小时",
        "keyUsage.byDay": "按天",
        "keyUsage.tokenBreakdownTitle": "Token 分类 — {0}",
        "keyUsage.entriesCount": "{0} 条",
        "keyUsage.pieTitle": "模型占比",
        "keyUsage.pieByCount": "按请求数",
        "keyUsage.pieByTokens": "按 Token",
        "keyUsage.totalLabel": "合计",
        "keyUsage.detailsTitle": "明细",
        "keyUsage.periodCost": "区间消费",
        "keyUsage.startTime": "开始时间",
        "keyUsage.endTime": "结束时间",
        "keyUsage.search": "搜索",
        "keyUsage.reset": "重置",
        "keyUsage.noDataInRange": "该时间段没有数据。",
        "keyUsage.colTime": "时间",
        "keyUsage.colCacheWrite": "缓存写",
        "keyUsage.colCacheRead": "缓存读",
        "keyUsage.loadMore": "加载更多",
        "keyUsage.firstTokenLatency": "首 Token 延迟",
        "keyUsage.totalLatency": "总请求时间",
        "keyUsage.streaming": "流式",
        "keyUsage.yes": "是",
        "keyUsage.no": "否",
        "keyUsage.notStreaming": "(非流式)",
        "keyUsage.retryCount": "重试",
        "keyUsage.accountRoute": "账号路由",
        "keyUsage.noAccountRoute": "无账号跳转",
        "keyUsage.accountSwitchCount": "切换",
        "keyUsage.billingDetail": "计费明细",
        "keyUsage.noPricingInfo": "该模型暂无定价信息，无法展开公式。",
        "keyUsage.baseSubtotal": "基准小计",
        "keyUsage.groupMultiplier": "分组倍率",
        "keyUsage.costSource": "消费来源",
        "keyUsage.source": "来源",
        "keyUsage.planName": "套餐",
        "keyUsage.thisRequestCost": "本次消费",
        "keyUsage.balanceAfter": "扣款后余额",
        "keyUsage.currentBalanceShort": "当前",
        "keyUsage.payAsYouGo": "按量计费",
        "keyUsage.subscriptionSource": "订阅",
        "keyUsage.balanceSource": "余额",
        "keyUsage.errorLabel": "错误",
        "keyUsage.backToLookup": "重新查询 / 退出",
        "keyUsage.refresh": "刷新"
    },
    x9 = {
        "common.loading": "Loading...",
        "common.save": "Save",
        "common.cancel": "Cancel",
        "common.confirm": "Confirm",
        "common.delete": "Delete",
        "common.edit": "Edit",
        "common.create": "Create",
        "common.search": "Search",
        "common.optional": "Optional",
        "common.required": "Required",
        "common.back": "Back",
        "common.next": "Next",
        "common.submit": "Submit",
        "common.retry": "Retry",
        "common.close": "Close",
        "common.copy": "Copy",
        "common.copied": "Copied",
        "common.enabled": "Enabled",
        "common.disabled": "Disabled",
        "common.active": "Active",
        "common.inactive": "Inactive",
        "common.status": "Status",
        "common.actions": "Actions",
        "common.name": "Name",
        "common.type": "Type",
        "common.date": "Date",
        "common.amount": "Amount",
        "common.total": "Total",
        "common.none": "None",
        "common.yes": "Yes",
        "common.no": "No",
        "common.error": "Error",
        "common.success": "Success",
        "auth.signIn": "Sign in",
        "auth.signInDesc": "Enter your email to continue. We'll send you a verification code.",
        "auth.email": "Email address",
        "auth.emailPlaceholder": "you@example.com",
        "auth.password": "Password",
        "auth.passwordPlaceholder": "At least 8 characters",
        "auth.passwordTooShort": "Password must be at least 8 characters",
        "auth.magicCode": "Verification code",
        "auth.passwordLogin": "Password login",
        "auth.passwordRegister": "Password signup",
        "auth.signInWithPassword": "Sign in",
        "auth.createWithPassword": "Sign up",
        "auth.noAuthMethods": "No sign-in methods are enabled",
        "auth.needAccount": "Need an account?",
        "auth.alreadyHaveAccount": "Already have an account?",
        "auth.continueWithEmail": "Continue with email",
        "auth.sending": "Sending...",
        "auth.checkInbox": "Check your inbox",
        "auth.codeSentTo": "We sent a code to",
        "auth.adminLogin": "Admin login",
        "auth.adminHint": "Admins, please log in at the top right",
        "auth.waitingVerification": "Waiting for verification...",
        "auth.clickLinkOrWait": "Click the link in the email to sign in instantly",
        "auth.enterCodeManually": "Or enter code manually",
        "auth.verificationCode": "Enter verification code",
        "auth.verify": "Verify",
        "auth.verifying": "Verifying...",
        "auth.changeEmail": "Change email",
        "auth.resendCode": "Resend code",
        "auth.resendIn": "Resend in {0}s",
        "auth.welcomeAboard": "Welcome aboard",
        "auth.chooseUsername": "Choose a username to complete your account",
        "auth.username": "Username",
        "auth.usernamePlaceholder": "alice",
        "auth.inviteCode": "Invite code",
        "auth.inviteCodePlaceholder": "e.g. SPRING-a3f8c2",
        "auth.inviteCodeHint": "Have an invite code? Both you and your inviter will receive rewards.",
        "auth.createAccount": "Create account",
        "auth.creatingAccount": "Creating...",
        "auth.enterEmail": "Please enter your email",
        "auth.enter6DigitCode": "Please enter the 6-digit code",
        "auth.chooseAUsername": "Please choose a username",
        "auth.signingIn": "Signing in...",
        "auth.invalidCallback": "Invalid callback",
        "auth.linkExpired": "Link expired, please try again",
        "auth.accountSuspended": "Account suspended",
        "auth.somethingWentWrong": "Something went wrong",
        "auth.backToSignIn": "Back to sign in",
        "brand.name": "Claude Gateway",
        "brand.tagline": "Manage your Claude Code usage, track costs, control access.",
        "brand.heroTitle": "Your Claude Code",
        "brand.heroHighlight": "command center.",
        "brand.heroDesc": "Track usage, manage access, control costs — all from one dashboard.",
        "brand.featureUsage": "Usage analytics",
        "brand.featureUsageDesc": "Real-time token & cost tracking",
        "brand.featureMultiDevice": "Multi-device",
        "brand.featureMultiDeviceDesc": "Manage API keys across teams",
        "brand.featureBilling": "Smart billing",
        "brand.featureBillingDesc": "Transparent per-request pricing",
        "brand.poweredBy": "Powered by Anthropic Claude API",
        "nav.dashboard": "Dashboard",
        "nav.usage": "Usage",
        "nav.clients": "Clients",
        "nav.plans": "Plans",
        "nav.billing": "Billing",
        "nav.invite": "Invite Friends",
        "nav.rewards": "Rewards",
        "nav.webhooks": "Webhooks",
        "nav.settings": "Settings",
        "nav.admin": "Admin",
        "nav.adminUsers": "Users",
        "nav.adminClients": "Clients",
        "nav.adminQuotas": "Quotas",
        "nav.adminCosts": "Costs",
        "nav.adminPricing": "Pricing",
        "nav.adminCampaigns": "Campaigns",
        "nav.adminSystem": "System",
        "nav.adminPlans": "Plans",
        "nav.adminAccounts": "OAuth Accounts",
        "nav.adminProxies": "Outbound Proxies",
        "nav.adminFingerprints": "Fingerprint Presets",
        "nav.logout": "Logout",
        "nav.sectionDashboard": "Dashboard",
        "nav.sectionManage": "Manage",
        "nav.sectionFinance": "Finance",
        "nav.sectionSocial": "Social",
        "nav.sectionSystem": "System",
        "nav.sectionAdmin": "Admin",
        "dashboard.title": "Dashboard",
        "dashboard.totalRequests": "Total Requests",
        "dashboard.totalCost": "Total Cost",
        "dashboard.totalTokens": "Total Tokens",
        "dashboard.avgLatency": "Avg Latency",
        "clients.title": "Clients",
        "clients.apiKey": "API Key",
        "clients.createClient": "Create Client",
        "clients.noClients": "No clients yet",
        "usage.title": "Usage",
        "usage.period": "Period",
        "usage.model": "Model",
        "usage.requests": "Requests",
        "usage.tokens": "Tokens",
        "usage.cost": "Cost",
        "usage.latency": "Latency",
        "plans.title": "Plans",
        "plans.currentPlan": "Current Plan",
        "plans.subscribe": "Subscribe",
        "plans.balance": "Balance",
        "billing.title": "Billing",
        "billing.invoices": "Invoices",
        "billing.payments": "Payments",
        "invite.title": "Invite Friends",
        "invite.yourCode": "Your invite code",
        "invite.invited": "Invited",
        "invite.getCode": "Get invite code",
        "rewards.title": "Rewards",
        "rewards.noRewards": "No rewards yet",
        "settings.title": "Settings",
        "settings.profile": "Profile",
        "settings.language": "Language",
        "webhooks.title": "Webhooks",
        "webhooks.createWebhook": "Create Webhook",
        "webhooks.noWebhooks": "No webhooks yet",
        "keyUsage.title": "Token Usage Lookup",
        "keyUsage.subtitle": "Enter your API token to view its usage. No login required.",
        "keyUsage.tokenPlaceholder": "Your API token",
        "keyUsage.query": "Query",
        "keyUsage.show": "Show",
        "keyUsage.hide": "Hide",
        "keyUsage.window5h": "Last 5 hours",
        "keyUsage.window7d": "Last 7 days",
        "keyUsage.windowTotal": "All time",
        "keyUsage.requests": "Requests",
        "keyUsage.tokens": "Tokens",
        "keyUsage.cost": "Cost",
        "keyUsage.remaining": "Remaining",
        "keyUsage.createdAt": "Created",
        "keyUsage.status": "Status",
        "keyUsage.unlimited": "Unlimited",
        "keyUsage.error404": "Invalid token or no data",
        "keyUsage.error429": "Too many requests",
        "keyUsage.errorGeneric": "Something went wrong. Please try again.",
        "keyUsage.dashboardWindow": "Window",
        "keyUsage.dashboardMetric": "Metric",
        "keyUsage.metricRequests": "Requests",
        "keyUsage.metricTokens": "Tokens",
        "keyUsage.filterModel": "Model",
        "keyUsage.filterModelAll": "All",
        "keyUsage.exportCsv": "Export CSV",
        "keyUsage.loading": "Loading…",
        "keyUsage.noData": "No data",
        "keyUsage.byHour": "By hour",
        "keyUsage.byDay": "By day",
        "keyUsage.tokenBreakdownTitle": "Token breakdown — {0}",
        "keyUsage.entriesCount": "{0} entries",
        "keyUsage.pieTitle": "Share by model",
        "keyUsage.pieByCount": "By requests",
        "keyUsage.pieByTokens": "By tokens",
        "keyUsage.totalLabel": "Total",
        "keyUsage.detailsTitle": "Details",
        "keyUsage.periodCost": "Period cost",
        "keyUsage.startTime": "Start time",
        "keyUsage.endTime": "End time",
        "keyUsage.search": "Search",
        "keyUsage.reset": "Reset",
        "keyUsage.noDataInRange": "No data in this time range.",
        "keyUsage.colTime": "Time",
        "keyUsage.colCacheWrite": "Cache write",
        "keyUsage.colCacheRead": "Cache read",
        "keyUsage.loadMore": "Load more",
        "keyUsage.firstTokenLatency": "First token latency",
        "keyUsage.totalLatency": "Total latency",
        "keyUsage.streaming": "Streaming",
        "keyUsage.yes": "Yes",
        "keyUsage.no": "No",
        "keyUsage.notStreaming": "(non-streaming)",
        "keyUsage.retryCount": "Retries",
        "keyUsage.accountRoute": "Account route",
        "keyUsage.noAccountRoute": "No account switch",
        "keyUsage.accountSwitchCount": "Switches",
        "keyUsage.billingDetail": "Billing detail",
        "keyUsage.noPricingInfo": "No pricing data for this model; cannot expand the formula.",
        "keyUsage.baseSubtotal": "Base subtotal",
        "keyUsage.groupMultiplier": "Group multiplier",
        "keyUsage.costSource": "Cost source",
        "keyUsage.source": "Source",
        "keyUsage.planName": "Plan",
        "keyUsage.thisRequestCost": "This request",
        "keyUsage.balanceAfter": "Balance after",
        "keyUsage.currentBalanceShort": "Current",
        "keyUsage.payAsYouGo": "Pay as you go",
        "keyUsage.subscriptionSource": "Subscription",
        "keyUsage.balanceSource": "Balance",
        "keyUsage.errorLabel": "Error",
        "keyUsage.backToLookup": "Look up another token",
        "keyUsage.refresh": "Refresh"
    },
    sA = {
        zh: p9,
        en: x9
    };

function g9() {
    const e = localStorage.getItem("locale");
    return e === "zh" || e === "en" ? e : navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en"
}
const _k = p.createContext(null);

