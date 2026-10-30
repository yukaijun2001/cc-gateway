function hx({
    value: e,
    onChange: t,
    compact: r = !1,
    provider: s = "anthropic",
    backend: i = "native",
    vendorLimited: a = !1
}) {
    const [o, u] = p.useState(!1), d = s === "openai", h = i === "docker", m = g => t({
        ...e,
        ...g
    }), x = r ? "grid-cols-2" : "grid-cols-2 md:grid-cols-3";
    return a ? n.jsxs("div", {
        className: "flex flex-col gap-4",
        children: [n.jsxs("div", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "可调整的账号参数"
            }), n.jsxs("div", {
                className: `grid ${x} gap-3`,
                children: [n.jsx(Hi, {
                    label: "RPM",
                    hint: "每分钟请求",
                    value: e.max_rpm,
                    onChange: g => m({
                        max_rpm: g
                    })
                }), n.jsx(Hi, {
                    label: "TPM",
                    hint: "每分钟 token",
                    value: e.max_tpm,
                    onChange: g => m({
                        max_tpm: g
                    })
                }), n.jsx(Hi, {
                    label: "并发",
                    hint: "max_concurrent",
                    value: e.max_concurrent,
                    onChange: g => m({
                        max_concurrent: g
                    })
                }), n.jsx(Hi, {
                    label: "最大会话",
                    hint: h ? "Docker 进程上限（1-99）" : "0=不限",
                    value: e.max_sessions,
                    onChange: g => m({
                        max_sessions: h ? Qp(g) : g
                    }),
                    min: h ? 1 : 0,
                    max: h ? 99 : void 0,
                    zeroIsUnlimited: !h
                })]
            })]
        }), n.jsx("p", {
            className: "text-[11px] leading-relaxed text-[var(--ink-3)]",
            children: "账号类型、权重、冷却、重试、额度，以及校验、清洗、覆盖、事件等兼容选项均由所选策略模板带入。"
        })]
    }) : n.jsxs("div", {
        className: "flex flex-col gap-4",
        children: [n.jsxs("div", {
            className: `grid ${x} gap-3`,
            children: [n.jsx(te, {
                label: "账号类型",
                children: n.jsx(nt, {
                    value: e.account_type,
                    onChange: g => m({
                        account_type: g.target.value
                    }),
                    children: SV.map(g => n.jsx("option", {
                        value: g,
                        children: g
                    }, g))
                })
            }), n.jsx(Hi, {
                label: "调度权重",
                hint: "越大越优先",
                value: e.weight,
                onChange: g => m({
                    weight: g
                }),
                min: 0,
                placeholder: "10"
            })]
        }), n.jsxs("div", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "速率上限"
            }), n.jsxs("div", {
                className: `grid ${x} gap-3`,
                children: [n.jsx(Hi, {
                    label: "RPM",
                    hint: "每分钟请求",
                    value: e.max_rpm,
                    onChange: g => m({
                        max_rpm: g
                    })
                }), n.jsx(Hi, {
                    label: "TPM",
                    hint: "每分钟 token",
                    value: e.max_tpm,
                    onChange: g => m({
                        max_tpm: g
                    })
                }), n.jsx(Hi, {
                    label: "并发",
                    hint: "max_concurrent",
                    value: e.max_concurrent,
                    onChange: g => m({
                        max_concurrent: g
                    })
                })]
            })]
        }), n.jsxs("div", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "会话策略"
            }), n.jsxs("div", {
                className: `grid ${x} gap-3`,
                children: [!d && n.jsx(Hi, {
                    label: "最大会话",
                    hint: h ? "Docker 进程上限（1-99）" : "0=不限",
                    value: e.max_sessions,
                    onChange: g => m({
                        max_sessions: h ? Qp(g) : g
                    }),
                    min: h ? 1 : 0,
                    max: h ? 99 : void 0,
                    zeroIsUnlimited: !h
                }), n.jsx(Hi, {
                    label: d ? "账号粘性(秒)" : "会话粘性(秒)",
                    hint: "session_ttl_seconds",
                    value: e.session_ttl_seconds,
                    onChange: g => m({
                        session_ttl_seconds: g
                    })
                })]
            })]
        }), n.jsxs("div", {
            children: [n.jsxs("button", {
                type: "button",
                className: "font-mono text-[11px] text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors",
                onClick: () => u(!o),
                children: [o ? "▼" : "▶", " 高阶（冷却 / 重试 / 日配额）"]
            }), o && n.jsxs("div", {
                className: "mt-3 pl-3 border-l-2 border-[var(--rule)] flex flex-col gap-3",
                children: [n.jsxs("div", {
                    className: `grid ${x} gap-3`,
                    children: [n.jsx(Hi, {
                        label: "冷却(秒)",
                        hint: "错误冷却时长",
                        value: e.cooldown_seconds,
                        onChange: g => m({
                            cooldown_seconds: g
                        })
                    }), n.jsx(Hi, {
                        label: "重试次数",
                        value: e.max_retries,
                        onChange: g => m({
                            max_retries: g
                        })
                    })]
                }), n.jsxs("div", {
                    className: `grid ${x} gap-3`,
                    children: [n.jsx(Hi, {
                        label: "每日请求上限",
                        hint: "0=不限",
                        value: e.max_daily_req,
                        onChange: g => m({
                            max_daily_req: g
                        })
                    }), n.jsx(Hi, {
                        label: "每日 token 上限",
                        hint: "0=不限",
                        value: e.max_daily_tok,
                        onChange: g => m({
                            max_daily_tok: g
                        })
                    }), n.jsx(Hi, {
                        label: "每日花费上限 (USD)",
                        hint: "0=不限",
                        value: e.max_daily_cost,
                        onChange: g => m({
                            max_daily_cost: g
                        }),
                        step: .01
                    })]
                })]
            })]
        })]
    })
}
const kV = ["CWD", "PLATFORM", "SHELL", "OS_VERSION", "MODEL_MARKETING", "MODEL_ID", "CUTOFF", "MEMORY_DIR", "IS_GIT_REPO"],
    V4 = {
        CWD: {
            mode: "passthrough",
            value: null
        },
        PLATFORM: {
            mode: "passthrough",
            value: null
        },
        SHELL: {
            mode: "passthrough",
            value: null
        },
        OS_VERSION: {
            mode: "passthrough",
            value: null
        },
        MODEL_MARKETING: {
            mode: "passthrough",
            value: null
        },
        MODEL_ID: {
            mode: "passthrough",
            value: null
        },
        CUTOFF: {
            mode: "passthrough",
            value: null
        },
        MEMORY_DIR: {
            mode: "passthrough",
            value: null
        },
        IS_GIT_REPO: {
            mode: "passthrough",
            value: null
        }
    },
    Y4 = {
        tools: !1,
        systemBlocks: !1
    },
    X4 = ["redact-thinking-2026-02-12", "server-side-fallback-2026-06-01"],
    Q4 = /^[A-Za-z0-9._-]+$/;

function NV(e) {
    return [...new Set(e.split(/[\n,]/).map(t => t.trim()).filter(t => t.length <= 128 && Q4.test(t)))].slice(0, 64)
}
const La = {
        validate: {
            body: !0,
            shape: !0,
            shapeAutoComplete: !0,
            aggressiveDisguise: !0,
            forceDisguiseNonCC: !1,
            normalizeTemperature: !0,
            model: !0,
            fastMode: !0
        },
        clean: {
            ccHeaders: !0,
            passthroughHeaders: !1,
            ccBetaFlags: !0,
            systemText: !0,
            metadata: !0,
            thinkingHistoryPolicy: "preserve",
            toolUseTrailing: !0,
            capCacheControl: !0,
            forceCacheTtl5m: !1,
            passthroughMaxTokens: !0,
            normalizeSystemToBlocks: !0,
            canonicalizeNonCCTools: !1,
            systemRewriteEnabled: !0,
            systemRewriteRules: xy,
            thirdPartyAppCompat: !1,
            thirdPartyToolNameRewrite: !0,
            convertOpenAIFunctionTools: !0,
            blockedAnthropicBetaFlags: [...X4]
        },
        override: {
            userAgent: {
                mode: "omit",
                value: null
            },
            anthropicVersion: {
                mode: "omit",
                value: null
            },
            anthropicBeta: {
                mode: "omit",
                value: null
            },
            extraHeaders: {}
        },
        promptOverride: Y4,
        promptEnv: V4,
        events: {
            emitTengu: !0
        },
        pool: {
            ignoreAccountErrorCooldown: !1,
            heartbeatShortcut: !0
        },
        billing: {
            accountSwitchCacheCredit: !1,
            minCacheCreationTokens: 1e4,
            maxCreditTokens: null,
            maxCreditsPerSwitch: 1
        },
        canonicalCcMessages: !0
    },
    VB = {
        validate: {
            body: !0,
            shape: !0,
            shapeAutoComplete: !0,
            aggressiveDisguise: !1,
            forceDisguiseNonCC: !1,
            normalizeTemperature: !1,
            model: !0,
            fastMode: !0
        },
        clean: {
            ccHeaders: !0,
            passthroughHeaders: !1,
            ccBetaFlags: !0,
            systemText: !0,
            metadata: !0,
            thinkingHistoryPolicy: "preserve",
            toolUseTrailing: !0,
            capCacheControl: !0,
            forceCacheTtl5m: !1,
            passthroughMaxTokens: !0,
            normalizeSystemToBlocks: !0,
            canonicalizeNonCCTools: !1,
            systemRewriteEnabled: !0,
            systemRewriteRules: xy,
            thirdPartyAppCompat: !1,
            thirdPartyToolNameRewrite: !0,
            convertOpenAIFunctionTools: !0,
            blockedAnthropicBetaFlags: [...X4]
        },
        override: {
            userAgent: {
                mode: "omit",
                value: null
            },
            anthropicVersion: {
                mode: "omit",
                value: null
            },
            anthropicBeta: {
                mode: "omit",
                value: null
            },
            extraHeaders: {}
        },
        promptOverride: Y4,
        promptEnv: V4,
        events: {
            emitTengu: !1
        },
        pool: {
            ignoreAccountErrorCooldown: !1,
            heartbeatShortcut: !0
        },
        billing: {
            accountSwitchCacheCredit: !1,
            minCacheCreationTokens: 1e4,
            maxCreditTokens: null,
            maxCreditsPerSwitch: 1
        },
        canonicalCcMessages: !1
    };

function Ol(e) {
    return e && typeof e == "object" && !Array.isArray(e) ? e : {}
}

