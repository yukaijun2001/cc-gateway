function o6(e) {
    return e.recovery_state === "scheduled" && vT(e.last_error) ? n.jsx(he, {
        tone: "err",
        children: "OAT 已过期（无 refresh_token）"
    }) : e.recovery_state === "scheduled" ? n.jsxs(he, {
        tone: "warn",
        children: ["等待重试 ", e.recovery_attempts ?? 0, "/3"]
    }) : e.recovery_state === "running" ? n.jsx(he, {
        tone: "warn",
        children: "正在恢复"
    }) : e.recovery_state === "failed" ? n.jsx(he, {
        tone: "err",
        children: vT(e.last_error) ? "OAT 需重新导入" : "异常重试失败"
    }) : null
}

function wee(e) {
    return e === "healthy" ? "ok" : ["degraded", "cooldown", "recovering"].includes(e) ? "warn" : ["failed", "recovery_failed", "unhealthy", "token_error", "revoked", "identity_verification_required"].includes(e) ? "err" : "mute"
}

