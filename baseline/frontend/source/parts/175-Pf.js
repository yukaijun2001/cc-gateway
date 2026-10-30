function Pf({
    authKind: e,
    provider: t = "anthropic",
    value: r,
    onChange: s
}) {
    const i = t === "openai",
        a = (b, y) => s({
            ...r,
            validate: {
                ...r.validate,
                [b]: y
            }
        }),
        o = (b, y) => s({
            ...r,
            clean: {
                ...r.clean,
                [b]: y
            }
        }),
        u = b => s({
            ...r,
            clean: {
                ...r.clean,
                thinkingHistoryPolicy: b
            }
        }),
        d = b => s({
            ...r,
            clean: {
                ...r.clean,
                thirdPartyAppCompat: b,
                canonicalizeNonCCTools: b ? !1 : r.clean.canonicalizeNonCCTools
            }
        }),
        h = (b, y) => s({
            ...r,
            billing: {
                ...r.billing,
                [b]: y
            }
        }),
        m = (b, y) => s({
            ...r,
            pool: {
                ...r.pool,
                [b]: y
            }
        }),
        x = (b, y) => s({
            ...r,
            override: {
                ...r.override,
                [b]: y
            }
        }),
        g = JSON.stringify(r.override.extraHeaders, null, 2),
        B = Object.keys(r.override.extraHeaders).find(b => OV.includes(b.toLowerCase())),
        _ = B ? `禁止覆盖敏感头:${B}` : null;
    return n.jsxs("div", {
        className: "flex min-w-0 flex-col gap-5",
        children: [n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "入站校验"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                children: [!i && n.jsx(vn, {
                    label: "消息体完整性",
                    checked: r.validate.body,
                    onChange: b => a("body", b),
                    authKind: e,
                    fieldId: "validate.body"
                }), !i && n.jsx(vn, {
                    label: "请求形状",
                    checked: r.validate.shape,
                    onChange: b => a("shape", b),
                    authKind: e,
                    fieldId: "validate.shape"
                }), !i && n.jsx(vn, {
                    label: "形状放宽 + 自动补齐",
                    checked: r.validate.shapeAutoComplete,
                    onChange: b => a("shapeAutoComplete", b),
                    authKind: e,
                    fieldId: "validate.shapeAutoComplete",
                    disabled: !r.validate.shape,
                    reason: r.validate.shape ? void 0 : "(需先开启请求形状校验)"
                }), !i && n.jsx(vn, {
                    label: "积极伪装 (语义破坏)",
                    checked: r.validate.aggressiveDisguise,
                    onChange: b => a("aggressiveDisguise", b),
                    authKind: e,
                    fieldId: "validate.aggressiveDisguise"
                }), !i && n.jsx(vn, {
                    label: "强制伪装非 CC 客户端",
                    checked: r.validate.forceDisguiseNonCC,
                    onChange: b => a("forceDisguiseNonCC", b),
                    authKind: e,
                    fieldId: "validate.forceDisguiseNonCC"
                }), !i && n.jsx(vn, {
                    label: "temperature 规整到 CC",
                    checked: r.validate.normalizeTemperature,
                    onChange: b => a("normalizeTemperature", b),
                    authKind: e,
                    fieldId: "validate.normalizeTemperature"
                }), n.jsx(vn, {
                    label: "模型白名单",
                    checked: r.validate.model,
                    onChange: b => a("model", b),
                    authKind: e,
                    fieldId: "validate.model"
                }), !i && n.jsx(vn, {
                    label: "拒绝 fast 模式",
                    checked: r.validate.fastMode,
                    onChange: b => a("fastMode", b),
                    authKind: e,
                    fieldId: "validate.fastMode"
                })]
            }), !i && n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)] pt-2",
                children: '(CC 模板绑定不在此显示;由"高级 → CC canonical"派生:开启则要求绑模板,缺模板会立即 503)'
            })]
        }), !i && n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "出站清洗"
            }), n.jsxs(te, {
                label: "思考历史策略",
                hint: "默认不因历史清理删除合法 thinking；只有选定的兼容策略才会清理",
                children: [n.jsxs("select", {
                    value: r.clean.thinkingHistoryPolicy ?? "preserve",
                    onChange: b => u(b.target.value),
                    className: "h-8 w-full max-w-[520px] px-2 border border-[var(--rule)] bg-[var(--surface)] text-[12px] rounded",
                    children: [n.jsx("option", {
                        value: "preserve",
                        children: "完整保留（默认）"
                    }), n.jsx("option", {
                        value: "retry_without_thinking",
                        children: "签名无效时，当次无 thinking 重试"
                    }), n.jsx("option", {
                        value: "legacy_cleanup",
                        children: "兼容旧清理逻辑"
                    })]
                }), n.jsx("div", {
                    className: "pt-1 text-[11px] text-[var(--ink-3)]",
                    children: r.clean.thinkingHistoryPolicy === "retry_without_thinking" ? "首次保留原文；仅上游明确返回 thinking signature 无效时重试一次，不标记账号。" : r.clean.thinkingHistoryPolicy === "legacy_cleanup" ? "启用原有的孤立块删除、畸形块清理、超预算裁剪、账号切换清理与 taint。" : "不因历史清理删除结构合法的 thinking / redacted_thinking；畸形块直接返回 400。“截断 tool_use 后多余块”仍是独立开关。"
                })]
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                children: [n.jsx(vn, {
                    label: "剥离 CC 伪装头",
                    checked: r.clean.ccHeaders,
                    onChange: b => o("ccHeaders", b),
                    authKind: e,
                    fieldId: "clean.ccHeaders"
                }), n.jsx(vn, {
                    label: "剥离 CC beta flag",
                    checked: r.clean.ccBetaFlags,
                    onChange: b => o("ccBetaFlags", b),
                    authKind: e,
                    fieldId: "clean.ccBetaFlags"
                }), n.jsx(vn, {
                    label: "清洗 system 文本",
                    checked: r.clean.systemText,
                    onChange: b => o("systemText", b),
                    authKind: e,
                    fieldId: "clean.systemText"
                }), n.jsx(vn, {
                    label: "移除 metadata",
                    checked: r.clean.metadata,
                    onChange: b => o("metadata", b),
                    authKind: e,
                    fieldId: "clean.metadata"
                }), n.jsx(vn, {
                    label: "截断 tool_use 后多余块",
                    checked: r.clean.toolUseTrailing,
                    onChange: b => o("toolUseTrailing", b),
                    authKind: e,
                    fieldId: "clean.toolUseTrailing"
                }), n.jsx(vn, {
                    label: "cache_control ≤4 兜底",
                    checked: r.clean.capCacheControl,
                    onChange: b => o("capCacheControl", b),
                    authKind: e,
                    fieldId: "clean.capCacheControl"
                }), n.jsx(vn, {
                    label: "强制 cache TTL 5m",
                    checked: r.clean.forceCacheTtl5m === !0,
                    onChange: b => o("forceCacheTtl5m", b),
                    authKind: e,
                    fieldId: "clean.forceCacheTtl5m"
                }), n.jsx(vn, {
                    label: "透传 max_tokens",
                    checked: r.clean.passthroughMaxTokens !== !1,
                    onChange: b => o("passthroughMaxTokens", b),
                    authKind: e,
                    fieldId: "clean.passthroughMaxTokens"
                }), n.jsx(vn, {
                    label: "system 统一为 blocks",
                    checked: r.clean.normalizeSystemToBlocks !== !1,
                    onChange: b => o("normalizeSystemToBlocks", b),
                    authKind: e,
                    fieldId: "clean.normalizeSystemToBlocks"
                }), n.jsx(vn, {
                    label: "非 CC 工具集规整 (opencode 等)",
                    checked: r.clean.canonicalizeNonCCTools,
                    onChange: b => o("canonicalizeNonCCTools", b),
                    authKind: e,
                    fieldId: "clean.canonicalizeNonCCTools",
                    disabled: r.clean.thirdPartyAppCompat === !0,
                    reason: r.clean.thirdPartyAppCompat === !0 ? "(第三方兼容模式已接管工具名)" : void 0
                }), n.jsx(vn, {
                    label: "第三方 App 兼容（保留工具）",
                    checked: r.clean.thirdPartyAppCompat === !0,
                    onChange: d,
                    authKind: e,
                    fieldId: "clean.thirdPartyAppCompat"
                }), n.jsx(vn, {
                    label: "第三方 Tools 名兼容改写",
                    checked: r.clean.thirdPartyToolNameRewrite !== !1,
                    onChange: b => o("thirdPartyToolNameRewrite", b),
                    authKind: e,
                    fieldId: "clean.thirdPartyToolNameRewrite",
                    disabled: r.clean.thirdPartyAppCompat !== !0,
                    reason: r.clean.thirdPartyAppCompat !== !0 ? "(需先开启第三方 App 兼容)" : void 0
                }), n.jsx(vn, {
                    label: "OpenAI function tools 自动转换",
                    checked: r.clean.convertOpenAIFunctionTools !== !1,
                    onChange: b => o("convertOpenAIFunctionTools", b),
                    authKind: e,
                    fieldId: "clean.convertOpenAIFunctionTools"
                })]
            }), n.jsx("div", {
                className: "pt-3",
                children: n.jsx($4, {
                    enabled: r.clean.systemRewriteEnabled,
                    rules: r.clean.systemRewriteRules,
                    onChange: (b, y) => s({
                        ...r,
                        clean: {
                            ...r.clean,
                            systemRewriteEnabled: b,
                            systemRewriteRules: y
                        }
                    })
                })
            }), n.jsx("div", {
                className: "pt-3",
                children: n.jsx(DV, {
                    value: r.clean.blockedAnthropicBetaFlags,
                    onChange: b => s({
                        ...r,
                        clean: {
                            ...r.clean,
                            blockedAnthropicBetaFlags: b
                        }
                    })
                })
            })]
        }), n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "出站覆盖"
            }), n.jsxs("div", {
                className: "flex flex-col gap-2",
                children: [!i && n.jsxs("div", {
                    children: [n.jsx(vn, {
                        label: "请求头透传",
                        checked: r.clean.passthroughHeaders === !0,
                        onChange: b => o("passthroughHeaders", b),
                        authKind: e,
                        fieldId: "clean.passthroughHeaders"
                    }), n.jsx("p", {
                        className: "text-[11px] text-[var(--ink-3)] mt-1",
                        children: "默认关闭。开启后保留客户端业务请求头；鉴权、账号会话和连接信息仍由网关维护，指定的 beta 过滤规则继续生效。"
                    })]
                }), n.jsx(B0, {
                    label: "User-Agent",
                    value: r.override.userAgent,
                    onChange: b => x("userAgent", b),
                    authKind: e,
                    fieldId: "override.userAgent"
                }), !i && n.jsx(B0, {
                    label: "anthropic-version",
                    value: r.override.anthropicVersion,
                    onChange: b => x("anthropicVersion", b),
                    authKind: e,
                    fieldId: "override.anthropicVersion"
                }), !i && n.jsx(B0, {
                    label: "anthropic-beta",
                    value: r.override.anthropicBeta,
                    onChange: b => x("anthropicBeta", b),
                    withAppend: !0,
                    authKind: e,
                    fieldId: "override.anthropicBeta"
                }), n.jsxs(te, {
                    label: '自定义 Header (JSON,如 {"X-Pool-Key": "abc"})',
                    children: [n.jsx("textarea", {
                        className: "w-full px-2 py-1 text-[12px] font-mono border border-[var(--rule)] rounded bg-[var(--bg)] min-h-[80px]",
                        value: g,
                        onChange: b => {
                            try {
                                const y = JSON.parse(b.target.value || "{}");
                                y && typeof y == "object" && !Array.isArray(y) && x("extraHeaders", y)
                            } catch {}
                        }
                    }), _ && n.jsx("div", {
                        className: "text-[11px] text-[var(--err)] pt-1",
                        children: _
                    })]
                })]
            })]
        }), !i && n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] text-[var(--ink-3)] pb-2",
                children: "提示词透传（强制）"
            }), n.jsx("p", {
                className: "text-[12px] text-[var(--ink-2)]",
                children: "所有 Prompt 字段固定透传，Tools 提示词和 System blocks 覆盖已关闭，不允许保存非透传配置。"
            }), n.jsxs("div", {
                className: "text-[11px] text-[var(--ink-3)] mt-2",
                children: [n.jsx("div", {
                    children: "Date"
                }), n.jsx("div", {
                    children: "运行时 UTC 日期 (YYYY-MM-DD)"
                })]
            })]
        }), !i && n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "事件 / 日志"
            }), n.jsx(vn, {
                label: "模拟 CC 发 event_logging 到 Anthropic",
                checked: r.events.emitTengu,
                onChange: b => s({
                    ...r,
                    events: {
                        emitTengu: b
                    }
                }),
                authKind: e,
                fieldId: "events.emitTengu",
                disabled: e === "api_key",
                reason: e === "api_key" ? "(ApiKey 无 OAuth Bearer,event_logging 只接 OAuth)" : void 0
            })]
        }), n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "号池 / 故障处理"
            }), n.jsxs("div", {
                className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                children: [n.jsx(vn, {
                    label: "心跳快捷响应",
                    checked: r.pool.heartbeatShortcut !== !1,
                    onChange: b => m("heartbeatShortcut", b),
                    authKind: e,
                    fieldId: "pool.heartbeatShortcut"
                }), n.jsx(vn, {
                    label: "无视账号报错（不进入冷却）",
                    checked: r.pool.ignoreAccountErrorCooldown === !0,
                    onChange: b => m("ignoreAccountErrorCooldown", b),
                    authKind: e,
                    fieldId: "pool.ignoreAccountErrorCooldown"
                })]
            }), n.jsx("div", {
                className: "pt-1 text-[11px] text-[var(--ink-3)]",
                children: "心跳开启时，符合探针规则的请求由网关本地响应；关闭后走真实上游。报错策略仅禁止累计账号错误和写入冷却，永久认证错误仍会禁用账号。"
            })]
        }), !i && n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "计费 / 响应"
            }), n.jsx("div", {
                className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                children: n.jsx(vn, {
                    label: "账号切换缓存补偿",
                    checked: r.billing.accountSwitchCacheCredit,
                    onChange: b => h("accountSwitchCacheCredit", b),
                    authKind: e,
                    fieldId: "billing.accountSwitchCacheCredit"
                })
            }), n.jsxs("div", {
                className: "grid grid-cols-1 md:grid-cols-3 gap-3 pt-2",
                children: [n.jsx(te, {
                    label: "触发阈值(cache creation tokens)",
                    children: n.jsx(ge, {
                        type: "number",
                        min: 0,
                        step: 1e3,
                        value: r.billing.minCacheCreationTokens,
                        onChange: b => h("minCacheCreationTokens", Math.max(0, Number(b.target.value) || 0))
                    })
                }), n.jsx(te, {
                    label: "单次上限(tokens,空=不限)",
                    children: n.jsx(ge, {
                        type: "number",
                        min: 0,
                        step: 1e3,
                        value: r.billing.maxCreditTokens ?? "",
                        onChange: b => {
                            const y = b.target.value.trim();
                            h("maxCreditTokens", y === "" ? null : Math.max(0, Number(y) || 0))
                        }
                    })
                }), n.jsx(te, {
                    label: "补偿次数(切号后)",
                    children: n.jsx(ge, {
                        type: "number",
                        min: 1,
                        step: 1,
                        value: r.billing.maxCreditsPerSwitch ?? 1,
                        onChange: b => h("maxCreditsPerSwitch", Math.max(1, Math.floor(Number(b.target.value) || 1)))
                    })
                })]
            })]
        }), !i && n.jsxs("section", {
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] pb-2",
                children: "高级"
            }), n.jsx(vn, {
                label: "走 CC canonical 改写 (Anthropic /v1/messages)",
                checked: r.canonicalCcMessages,
                onChange: b => s({
                    ...r,
                    canonicalCcMessages: b
                }),
                authKind: e,
                fieldId: "canonicalCcMessages"
            })]
        })]
    })
}
const Z4 = {
    openai: {
        label: "Codex",
        logoColor: "#2563eb",
        cornerColor: "#111111",
        fillRule: "evenodd",
        path: "M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457zm-.804 7.85a.848.848 0 00-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 001.46.864l1.94-3.272a.849.849 0 00.007-.854l-1.94-3.393zm5.446 6.24a.849.849 0 000 1.695h4.848a.849.849 0 000-1.696h-4.848z"
    },
    anthropic: {
        label: "Claude",
        logoColor: "#d97757",
        cornerColor: "#d94b3d",
        fillRule: "nonzero",
        path: "M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z"
    }
};

