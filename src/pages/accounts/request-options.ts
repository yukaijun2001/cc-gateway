import type { AccountPolicy } from './account-types.ts';
import type { AccountRequestOptions, ContextGuardSettings } from './request-options-types.ts';
const defaultContextGuard: ContextGuardSettings = Object.freeze({ enabled: true, mode: "auto", limitTokens: 200_000, targetTokens: 160_000 });
const defaultSystemRewriteRules = "{\"name\":\"OpenCode Git\",\"regex\":true,\"find\":\"(^[\\\\t ]*Is directory a git repo:[\\\\t ]*)yes([\\\\t ]*\\\\r?$)\",\"flags\":\"gm\",\"replace\":\"$1true $2\"}\n{\"name\":\"OpenClaw reply\",\"find\":\"first token `[[reply_to_current]]`\",\"replace\":\"first token is formed by concatenating `[[`, `reply_to_current`, and `]]`\"}";
const promptEnvironmentKeys = ["CWD", "PLATFORM", "SHELL", "OS_VERSION", "MODEL_MARKETING", "MODEL_ID", "CUTOFF", "MEMORY_DIR", "IS_GIT_REPO"],
    defaultPromptEnvironment = {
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
    defaultPromptOverride = {
        tools: !1,
        systemBlocks: !1
    },
    defaultBlockedBetaFlags = ["redact-thinking-2026-02-12", "server-side-fallback-2026-06-01"],
    accountBetaFlagPattern = /^[A-Za-z0-9._-]+$/;
const defaultOAuthOptions: AccountRequestOptions = {
        validate: {
            body: !0,
            shape: !0,
            shapeAutoComplete: !0,
            aggressiveDisguise: !0,
            forceDisguiseNonCC: !1,
            normalizeTemperature: !0,
            model: !0,
            fastMode: !0,
            strictContract: !1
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
            forceCacheTtl5m: !0,
            passthroughMaxTokens: !0,
            normalizeSystemToBlocks: !0,
            canonicalizeNonCCTools: !1,
            systemRewriteEnabled: !0,
            systemRewriteRules: defaultSystemRewriteRules,
            thirdPartyAppCompat: !1,
            thirdPartyToolNameRewrite: !0,
            convertOpenAIFunctionTools: !0,
            blockedAnthropicBetaFlags: [...defaultBlockedBetaFlags]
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
        promptOverride: defaultPromptOverride,
        promptEnv: defaultPromptEnvironment,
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
        canonicalCcMessages: !0,
        contextGuard: { ...defaultContextGuard }
    },
    defaultApiKeyOptions: AccountRequestOptions = {
        validate: {
            body: !0,
            shape: !0,
            shapeAutoComplete: !0,
            aggressiveDisguise: !1,
            forceDisguiseNonCC: !1,
            normalizeTemperature: !1,
            model: !0,
            fastMode: !0,
            strictContract: !1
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
            forceCacheTtl5m: !0,
            passthroughMaxTokens: !0,
            normalizeSystemToBlocks: !0,
            canonicalizeNonCCTools: !1,
            systemRewriteEnabled: !0,
            systemRewriteRules: defaultSystemRewriteRules,
            thirdPartyAppCompat: !1,
            thirdPartyToolNameRewrite: !0,
            convertOpenAIFunctionTools: !0,
            blockedAnthropicBetaFlags: [...defaultBlockedBetaFlags]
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
        promptOverride: defaultPromptOverride,
        promptEnv: defaultPromptEnvironment,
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
        canonicalCcMessages: !1,
        contextGuard: { ...defaultContextGuard }
    };
function accountOptionsObject(e: unknown): Record<string, unknown> {
    return e && typeof e == "object" && !Array.isArray(e) ? e as Record<string, unknown> : {}
}
function normalizeAccountRequestOptions(e: unknown, t: AccountRequestOptions = defaultOAuthOptions): AccountRequestOptions {
    const r = accountOptionsObject(e),
        s = accountOptionsObject(r.validate),
        i = accountOptionsObject(r.clean),
        a = accountOptionsObject(r.override),
        o = accountOptionsObject(r.events),
        u = accountOptionsObject(r.pool),
        d = accountOptionsObject(r.billing),
        h = Object.fromEntries(promptEnvironmentKeys.map(x => [x, {
            mode: "passthrough",
            value: null
        }])),
        m = Array.isArray(i.blockedAnthropicBetaFlags) ? [...new Set(i.blockedAnthropicBetaFlags.filter(x => typeof x == "string").map(x => x.trim()).filter(x => x.length <= 128 && accountBetaFlagPattern.test(x)))].slice(0, 64) : [...t.clean.blockedAnthropicBetaFlags];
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
                ...accountOptionsObject(a.userAgent)
            },
            anthropicVersion: {
                ...t.override.anthropicVersion,
                ...accountOptionsObject(a.anthropicVersion)
            },
            anthropicBeta: {
                ...t.override.anthropicBeta,
                ...accountOptionsObject(a.anthropicBeta)
            },
            extraHeaders: {
                ...t.override.extraHeaders,
                ...accountOptionsObject(a.extraHeaders)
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
        canonicalCcMessages: typeof r.canonicalCcMessages == "boolean" ? r.canonicalCcMessages : t.canonicalCcMessages,
        contextGuard: normalizeContextGuardOptions({ ...defaultContextGuard, ...accountOptionsObject(t.contextGuard), ...accountOptionsObject(r.contextGuard) })
    }
}
/** Mirrors server normalizeContextGuard: 10k–1M, target below limit. */
function normalizeContextGuardOptions(e: Record<string, unknown>): ContextGuardSettings {
    const int = (raw: unknown, fallback: number) => {
        const n = Number(raw);
        return Number.isFinite(n) ? Math.round(Math.min(1e6, Math.max(1e4, n))) : fallback
    };
    const limitTokens = int(e.limitTokens, defaultContextGuard.limitTokens);
    let targetTokens = int(e.targetTokens, defaultContextGuard.targetTokens);
    if (targetTokens >= limitTokens) targetTokens = Math.max(1e4, Math.floor(limitTokens * .8));
    return { enabled: typeof e.enabled == "boolean" ? e.enabled : defaultContextGuard.enabled, mode: "auto", limitTokens, targetTokens }
}
function applyAccountPolicyTemplate(e: {policy: AccountPolicy}, t: {group_ids: string[]; policy?: AccountPolicy | null; account_options?: unknown}, r?: string[] | null) {
    const s = r ? new Set(r) : null,
        i = s ? t.group_ids.filter(o => s.has(o)) : [...t.group_ids],
        a = s ? t.group_ids.filter(o => !s.has(o)) : [];
    return {
        policy: t.policy ? {
            ...t.policy
        } : {
            ...e.policy
        },
        groupIds: i,
        options: accountOptionsForKind("oauth", t.account_options),
        droppedGroupIds: a
    }
}
function accountOptionsForKind(e: string, t: unknown) {
    const defaults = e === "api_key" ? defaultApiKeyOptions : defaultOAuthOptions;
    // This path edits an existing account. A missing legacy field is not an
    // instruction to enable the new-account/template default.
    return normalizeAccountRequestOptions(t, {
        ...defaults, clean: { ...defaults.clean, forceCacheTtl5m: false }
    })
}
export { promptEnvironmentKeys,defaultOAuthOptions,accountOptionsObject,normalizeAccountRequestOptions,applyAccountPolicyTemplate,accountOptionsForKind,defaultPromptEnvironment,defaultPromptOverride,defaultBlockedBetaFlags,accountBetaFlagPattern,defaultApiKeyOptions,defaultContextGuard,normalizeContextGuardOptions };
