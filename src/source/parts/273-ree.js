function ree(e, t, r) {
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
        options: zd(t.account_options),
        droppedGroupIds: a
    }
}

function Yh(e) {
    return e.trim() || void 0
}

function nee(e, t) {
    const r = Yh(e);
    return r ? t.some(s => s.id === r) : t.some(s => s.is_default)
}

function see(e) {
    const t = e.find(r => r.is_default);
    return t ? `使用默认模板（当前：${t.name}）` : "尚未设置默认模板"
}

function Zm(e) {
    const t = XF(e);
    t && At.alert(t, {
        title: "订阅校验未通过"
    })
}

function F0(e) {
    const t = OZ(e);
    t && At.alert(t, {
        title: "订阅校验未通过"
    })
}
const $0 = "该回调来自旧授权链接，请使用页面最新生成的授权链接重新授权",
    iee = {
        1: "基础",
        2: "凭证",
        3: "模板",
        4: "策略",
        5: "结果"
    },
    aee = ["imported", "duplicate", "failed", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required"];

function lee(e) {
    return e === "healthy" ? "可用" : e === "unhealthy" ? "异常" : "未测"
}

function oee(e) {
    return e === "healthy" ? "border-[var(--ok)] text-[var(--ok)]" : e === "unhealthy" ? "border-[var(--err)] text-[var(--err)]" : "border-[var(--rule)] text-[var(--ink-3)]"
}

function xT(e) {
    return !!e.cooldown_until && new Date(e.cooldown_until).getTime() > Date.now()
}

function cee(e) {
    return e.length <= 20 ? e : `${e.slice(0,15)}...${e.slice(-4)}`
}

function uee(e) {
    return [e.name, e.host, e.display_url, e.username ?? "", ...e.bound_accounts.map(t => t.name)].join(" ").toLowerCase()
}

function dee(e) {
    const t = e.bound_account_count ?? 0,
        r = e.bound_account_limit ?? 0;
    return r > 0 ? `${t}/${r}` : `${t} 账号`
}

function hee(e, t) {
    const r = e.bound_account_count + t;
    return e.bound_account_limit > 0 ? `已绑定 ${e.bound_account_count}/${e.bound_account_limit}，本批 +${t}，预计 ${r}/${e.bound_account_limit}` : `已绑定 ${e.bound_account_count}，本批 +${t}，预计 ${r}`
}

