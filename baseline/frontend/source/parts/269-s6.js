function s6(e) {
    const t = new Set,
        r = [];
    return Qk(e).forEach((s, i) => {
        const a = s.trim();
        if (!a) return;
        const o = t.has(a);
        t.add(a), r.push({
            sourceIndex: i,
            lineNumber: i + 1,
            value: a,
            duplicate: o
        })
    }), r
}

function XZ(e) {
    return s6(e).filter(t => !t.duplicate).map(t => t.value)
}

function QZ(e, t, r) {
    const s = Qk(e);
    return t < 0 || t >= s.length ? e : (s[t] = r.replace(/[\r\n]+/g, "").trim(), s.join(`
`))
}

function ZZ(e, t) {
    const r = Qk(e);
    return t < 0 || t >= r.length ? e : (r.splice(t, 1), r.join(`
`))
}

function df(e) {
    return e === "pending" ? "待上号" : e === "running" ? "处理中" : e === "imported" ? "已导入" : e === "duplicate" ? "重复" : e === "proxy_failed" ? "代理失败" : e === "quota_blocked" ? "额度阻塞" : e === "sk_invalid" ? "SK 异常" : e === "reauth_required" ? "需要重新登录" : e === "paused" ? "暂停" : "失败"
}

function Zj(e) {
    return e === "pending" ? "warn" : e === "running" ? "mute" : e === "imported" ? "ok" : "err"
}

