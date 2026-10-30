function zd(e, t = La) {
    const r = Ol(e),
        s = Ol(r.validate),
        i = Ol(r.clean),
        a = Ol(r.override),
        o = Ol(r.events),
        u = Ol(r.pool),
        d = Ol(r.billing),
        h = Object.fromEntries(kV.map(x => [x, {
            mode: "passthrough",
            value: null
        }])),
        m = Array.isArray(i.blockedAnthropicBetaFlags) ? [...new Set(i.blockedAnthropicBetaFlags.filter(x => typeof x == "string").map(x => x.trim()).filter(x => x.length <= 128 && Q4.test(x)))].slice(0, 64) : [...t.clean.blockedAnthropicBetaFlags];
    return {
        ...t,
        ...r,
        validate: {
            ...t.validate,
            ...s
        },
        clean: {
            ...t.clean,
            ...i,
            blockedAnthropicBetaFlags: m
        },
        override: {
            ...t.override,
            ...a,
            userAgent: {
                ...t.override.userAgent,
                ...Ol(a.userAgent)
            },
            anthropicVersion: {
                ...t.override.anthropicVersion,
                ...Ol(a.anthropicVersion)
            },
            anthropicBeta: {
                ...t.override.anthropicBeta,
                ...Ol(a.anthropicBeta)
            },
            extraHeaders: {
                ...t.override.extraHeaders,
                ...Ol(a.extraHeaders)
            }
        },
        promptOverride: {
            tools: !1,
            systemBlocks: !1
        },
        promptEnv: h,
        events: {
            ...t.events,
            ...o
        },
        pool: {
            ...t.pool,
            ...u
        },
        billing: {
            ...t.billing,
            ...d
        },
        canonicalCcMessages: typeof r.canonicalCcMessages == "boolean" ? r.canonicalCcMessages : t.canonicalCcMessages
    }
}
const YB = {
    "validate.body": "关闭后,thinking signature 异常请求会直接出站,可能触发反作弊",
    "validate.shape": "关闭后,empty-tools / side-query 请求会直接出站,Anthropic 可能识别为非 CC",
    "validate.shapeAutoComplete": "Tier 1 零副作用补齐:(1) 接受 CC 源码确认但 HAR Pending 的 profile;(2) 缺 temperature 自动补 1 (=上游默认值,响应语义不变)。不动 tools / messages / context_management 等会改变响应语义的字段。",
    "validate.aggressiveDisguise": "Tier 2 主动语义破坏伪装:(1) 客户端非 CC tools (如小写 read/edit) 替换为 template.tools;(2) body.context_management 用 CC 真实形态覆盖;(3) system 整体重置为 [billing + template prompt],丢弃客户端塞的所有 block (含 OpenClaw 等第三方身份泄露 block 和 'You are Claude Code' 诱饵)。代价:客户端 tool_use 失效、自定义 compact 失效、客户端 system 业务指令失效 (template 取代)。Anthropic 风控识别风险接近 0,但客户端业务可能断。",
    "validate.forceDisguiseNonCC": '跳过 baseline 拒非 CC 校验,但强制走 disguiseBody 全套清洗。旧用法通常搭配 aggressive/canonicalize,会牺牲部分工具语义。Hermes / ZIOS / OpenClaw / OpenCode 这类客户端优先使用"第三方 App 兼容（保留工具）"，并按需配置 Tools 名兼容改写。',
    "validate.normalizeTemperature": "temperature 规整到 CC 真实分布:thinking active (enabled/adaptive) → 删 temperature;否则 → temperature=1。让 IDE agent (Roo Code / Cline 等默认 temperature=0) 的请求经修正后命中 agentic_*_t1_like profile,自动通过 shape 校验。OAuth 通道默认开,APIKEY 通道默认关 (透传客户端原值)。关闭后 OAuth 通道客户端发 temperature≠1 会被 shape 校验拦下 (unknown_messages_shape)。",
    "validate.model": "关闭后,任意模型字段会被透传,可能触发账户限制",
    "clean.ccHeaders": "OAuth 启用清洗会剥掉自己的 CC 伪装头,反而暴露身份",
    "clean.ccBetaFlags": "同上",
    "clean.systemText": "同上",
    "clean.metadata": "同上",
    "clean.toolUseTrailing": "关闭后,客户端 SDK 重组 streaming 产生的 [text, tool_use, text(重复)] 畸形会原样发到上游;Anthropic 会以 `tool_use ids found without tool_result blocks immediately after` 报 400 (字面是配对缺失,实际是 block 顺序违规)。仅在 APIKEY 透传到第三方 provider 不期望网关改 body 时关闭。",
    "clean.capCacheControl": '关闭后,body 中累计 cache_control 块超过 4 时会被 Anthropic 上游回 400 "A maximum of 4 blocks with cache_control"。开启时 gateway 在 disguiseBody 之后做最终兜底,按 messages → tools → system 倒序 strip 多余的。OAuth 路径关闭=可能 400;ApiKey 直连第三方 provider 时若上游无此限制可关。',
    "clean.forceCacheTtl5m": '开启后,出站请求中显式 ttl="1h" 的 cache_control 会被降为 ttl="5m",并跳过 5m→1h 顺序升级。可降低 1h cache write 成本,但长会话缓存更容易提前失效。',
    "clean.passthroughMaxTokens": "默认透传客户端 max_tokens。没传时仍走旧规整:补模型默认上限(32k/64k/128k),低于 1024/1025 会抬楼,超过则封顶。关闭后即使客户端传了也按旧规整处理。探活/分类器等小 max_tokens 请保持开启。",
    "clean.normalizeSystemToBlocks": '把 top-level system 统一成 Anthropic text block 数组:string → [{type:"text",text}],数组内 string block → text block。默认开,避免部分上游/中转只透传数组 system 而静默忽略字符串 system。关闭后保留旧的字符串 system 行为。',
    "clean.canonicalizeNonCCTools": "把非 CC 风格的 tools (opencode/crush 的 snake_case 命名如 read/exec/sessions_*) 改写成 CC 风格 (Read/Bash/SessionsSpawn) 让请求过 validateCCRequest baseline;tool input_schema 的 camelCase keys 同时改成 snake_case。响应 SSE 阶段反向还原 (tool_use.name + input keys → 客户端约定的命名)。仅在愿意服务非 CC TUI agent 的账号开;主流量请关闭。风险:tool input_schema 字段虽规整,但语义仍是客户端约定的,若 Anthropic 反作弊算 tool schema 指纹可能被识别。",
    "clean.thirdPartyAppCompat": '第三方 App 兼容（保留工具）:给 Hermes / ZIOS / OpenClaw / OpenCode 等客户端用。后端自动跳过 baseline 并使用 aggressive system/header/context 清洗,但不替换客户端 tools,不改 input_schema keys。工具名是否临时改写由"第三方 Tools 名兼容改写"单独控制。与"非 CC 工具集规整"互斥,开启后后端忽略 canonicalize。高风险:没有官方 CC 模式会在 cli UA / cli 指纹下保留第三方 schema。新 OAuth 账号默认关闭;存量账号若已打开则保持打开。打开等于接受上游 fingerprint 抽样把该账号标成第三方。',
    "clean.thirdPartyToolNameRewrite": "开启时把第三方 tool.name 临时改写为 Compat* 并在响应中还原；关闭时保留原始名称，可让 /count_tokens 与实际请求的工具名计数一致，但会暴露第三方工具命名指纹。",
    "clean.convertOpenAIFunctionTools": "把 OpenAI function-calling 工具格式 {type:function,function:{name,description,parameters}} 自动转成 Anthropic custom tool schema。默认开;关闭后 Hermes/OpenClaw/OpenCode 等客户端若发送 function tools,上游会直接 400 schema tag mismatch。",
    "pool.ignoreAccountErrorCooldown": "开启后,上游 429/5xx、网络错误和 token 刷新的临时失败不会让该账号进入冷却,可能导致新请求持续命中故障账号。无效凭证、refresh token 失效、组织封禁等永久错误仍会禁用账号。",
    "billing.accountSwitchCacheCredit": '账号切换缓存补偿:同一 client/session 切到本账号后的前 N 次响应,把 cache_creation 等量转为 cache_read。客户端扣费会降低,差额在账号侧边栏"缓存补偿损失"单独展示;不降低上下文 token 总量。',
    "override.userAgent": "OAuth 必须保持 CC 客户端 UA,覆盖会破坏指纹",
    canonicalCcMessages: "关闭后 OAuth 以原始客户端身份出站,Anthropic 立即识别异常"
};

