function H0(e) {
    return e.authKind === "api_key" ? {
        identity: "同厂商、同 API Base URL，且账号名相同（或 API Key 相同）",
        action: "替换原 API Key，保留手动停用状态"
    } : e.oauthMode === "session_key" || e.oauthMode === "session_key_si" ? {
        identity: "Anthropic 组织 UUID 与账号 UUID 同时相同",
        action: "逐条替换重复账号的 OAuth 凭据，保留手动停用状态"
    } : e.provider === "openai" ? {
        identity: "OpenAI Account ID 相同",
        action: "替换原 OAuth 登录凭据，保留手动停用状态"
    } : {
        identity: "Anthropic 组织 UUID 与账号 UUID 同时相同",
        action: e.oauthMode === "import" ? "替换原 Refresh Token / Access Token，保留手动停用状态" : "替换原 OAuth 登录凭据，保留手动停用状态"
    }
}

