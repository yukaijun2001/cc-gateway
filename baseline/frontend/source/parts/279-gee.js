function gee(e, t, r, s, i = {}) {
    const a = i.vendorLimited ? {
        max_rpm: e.max_rpm,
        max_tpm: e.max_tpm,
        max_concurrent: e.max_concurrent,
        max_sessions: e.max_sessions
    } : {
        ...e,
        options: t
    };
    return r && (a.group_ids = [...s]), a
}
const vee = 800;

function Bee(e) {
    return e.pending ? !1 : e.lastStartedAt <= 0 ? !0 : e.now - e.lastStartedAt >= vee
}
const i6 = "admin-accounts-view-mode",
    a6 = "admin-accounts-visible-columns",
    _ee = {
        select: "选择",
        name: "账号",
        group: "分组",
        status: "状态",
        rpm: "RPM",
        concurrent: "并发",
        today_cost: "今日额度",
        opus_usage: "Opus 已用额度",
        fable_usage: "Fable 已用额度",
        req_24h: "24h 请求",
        success: "24h 成功率",
        limited_24h: "24h 限流",
        slots: "会话",
        disguise: "伪装",
        created_at: "添加时间",
        last_used: "最近使用",
        action: "操作"
    };

function fn(e, t, r) {
    return {
        value: `${e}:${t}`,
        label: r,
        sort: {
            key: e,
            direction: t
        }
    }
}
const Zk = [fn("today_cost", "desc", "今日额度 高到低"), fn("today_cost", "asc", "今日额度 低到高"), fn("five_hour_reset", "asc", "5h 恢复 近到远"), fn("five_hour_reset", "desc", "5h 恢复 远到近"), fn("seven_day_reset", "asc", "7d 恢复 近到远"), fn("seven_day_reset", "desc", "7d 恢复 远到近"), fn("fable5_reset", "asc", "Fable 5 恢复 近到远"), fn("fable5_reset", "desc", "Fable 5 恢复 远到近"), fn("created_at", "desc", "添加时间 新到旧"), fn("created_at", "asc", "添加时间 旧到新"), fn("last_used", "desc", "最近使用 新到旧"), fn("last_used", "asc", "最近使用 旧到新"), fn("rpm", "desc", "RPM 高到低"), fn("rpm", "asc", "RPM 低到高"), fn("concurrent", "desc", "并发 高到低"), fn("concurrent", "asc", "并发 低到高"), fn("req_24h", "desc", "24h 请求 高到低"), fn("req_24h", "asc", "24h 请求 低到高"), fn("success", "desc", "24h 成功率 高到低"), fn("success", "asc", "24h 成功率 低到高"), fn("limited_24h", "desc", "24h 限流 高到低"), fn("limited_24h", "asc", "24h 限流 低到高"), fn("slots", "desc", "会话 高到低"), fn("slots", "asc", "会话 低到高"), fn("name", "asc", "账号 A 到 Z"), fn("name", "desc", "账号 Z 到 A"), fn("status", "asc", "状态 正序"), fn("status", "desc", "状态 倒序")],
    l6 = ["name", "status", "slots", "created_at", "last_used"],
    yee = Zk.filter(e => l6.includes(e.sort.key)),
    Mh = ["viewer_account", "viewer_status", "viewer_operation", "viewer_path", "viewer_sessions", "viewer_time"];

function bee(e) {
    const t = e ?? {
        key: "today_cost",
        direction: "desc"
    };
    return `${t.key}:${t.direction}`
}

function Cee(e) {
    var t;
    return {
        ...((t = Zk.find(r => r.value === e)) == null ? void 0 : t.sort) ?? {
            key: "today_cost",
            direction: "desc"
        }
    }
}

function eS(e) {
    return e === "active" ? "ok" : e === "disabled" ? "mute" : "err"
}

function tS(e) {
    return e === "active" ? "启用" : e === "disabled" ? "已停用" : e === "error" ? "异常" : e
}

function rS(e) {
    return e === "token_error" ? "Token 异常" : e === "revoked" ? "授权已撤销" : e === "identity_verification_required" ? "需身份验证" : e || "unknown"
}

function vT(e) {
    const t = (e ?? "").toLowerCase();
    return (t.includes("access-only") || t.includes("no refresh_token")) && (t.includes("expired") || t.includes("cannot refresh") || t.includes("auto-recovery skipped") || t.includes("not replaced") || t.includes("rejected"))
}

