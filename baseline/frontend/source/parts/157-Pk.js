function Pk(e) {
    var i, a;
    const t = (i = e == null ? void 0 : e.limits) == null ? void 0 : i.find(o => {
        var d, h;
        const u = (h = (d = o == null ? void 0 : o.scope) == null ? void 0 : d.model) == null ? void 0 : h.display_name;
        return (o == null ? void 0 : o.kind) === "weekly_scoped" && typeof u == "string" && u.trim().toLowerCase() === "fable"
    });
    if (!t) return null;
    const r = Number(t.percent);
    return {
        utilization: Number.isFinite(r) ? Math.min(100, Math.max(0, r)) : null,
        resets_at: typeof t.resets_at == "string" ? t.resets_at : null,
        is_active: typeof t.is_active == "boolean" ? t.is_active : null,
        extra_usage_enabled: typeof((a = e == null ? void 0 : e.extra_usage) == null ? void 0 : a.is_enabled) == "boolean" ? e.extra_usage.is_enabled : null
    }
}

function U4(e) {
    return e ? e.is_active ? "独立周额度" : e.is_active === !1 ? "当前未限额" : "额度状态未知" : "无数据"
}
const Xp = 20,
    uj = [20, 50, 100],
    Bf = "__unselected__",
    eV = "__platform__",
    i3 = [{
        value: "all",
        label: "全部"
    }, {
        value: "15m",
        label: "15分钟内"
    }, {
        value: "1h",
        label: "1小时内"
    }, {
        value: "2h",
        label: "2小时内"
    }, {
        value: "3h",
        label: "3小时内"
    }, {
        value: "4h",
        label: "4小时内"
    }, {
        value: "5h",
        label: "5小时内"
    }],
    tV = {
        "15m": 15 * 6e4,
        "1h": 60 * 6e4,
        "2h": 120 * 6e4,
        "3h": 180 * 6e4,
        "4h": 240 * 6e4,
        "5h": 300 * 6e4
    },
    rV = ["select", "name", "group", "status", "rpm", "concurrent", "today_cost", "opus_usage", "fable_usage", "req_24h", "success", "limited_24h", "slots", "disguise", "created_at", "last_used", "action"],
    uf = ["select", "name", "group", "status", "rpm", "concurrent", "today_cost", "opus_usage", "fable_usage", "req_24h", "success", "limited_24h", "slots", "disguise", "created_at", "last_used", "action"],
    dj = ["select", "name", "action"];

function nV(e) {
    return rV.includes(e)
}

function hj(e) {
    const t = Array.isArray(e) ? e.filter(s => typeof s == "string") : uf,
        r = [];
    for (const s of [...dj, ...t]) nV(s) && !r.includes(s) && r.push(s);
    return r
}

function sV(e) {
    return Array.isArray(e) ? hj([...e, "opus_usage", "fable_usage"]) : e && typeof e == "object" && "version" in e && e.version === 2 && "columns" in e && Array.isArray(e.columns) ? hj(e.columns) : uf
}

function iV(e) {
    return e.status === "error"
}

function aV(e) {
    return new Set(e.map(r => r.auth_kind === "api_key" ? "api_key" : "oauth")).size > 1
}

function lV(e) {
    if (e.length === 0) return Bf;
    const t = new Set(e.map(r => r.owner_user_id ?? ""));
    return t.size === 1 ? t.values().next().value ?? "" : Bf
}

function oV(e, t) {
    return [...t ? [{
        value: eV,
        label: "平台自有"
    }] : [], ...e.map(r => py(r))]
}

function cV(e, t) {
    return [...t === Bf ? [{
        value: Bf,
        label: "请选择目标供应商"
    }] : [], ...e.filter(r => r.status === "active").map(r => py(r))]
}

function uV(e, t, r = Date.now()) {
    const s = t.query.trim().toLowerCase();
    return e.filter(i => {
        var u, d, h, m;
        if (Array.isArray(i.group_ids) && i.group_ids.length > 0 ? i.group_ids : i.group_id && i.group_id, s && !`${i.name} ${i.email??""}`.toLowerCase().includes(s)) return !1;
        const a = t.recoveryWindow ?? "all",
            o = t.fableRecoveryWindow ?? "all";
        return a !== "all" && i.status !== "active" || o !== "all" && i.status !== "active" || !a3(dV(i, r), a, r) || !a3(G4(i, r), o, r) ? !1 : t.statusFilter === "available" ? i.status === "active" && ((u = i.stats) == null ? void 0 : u.cooldown) !== !0 : t.statusFilter === "fable_available" ? i.status === "active" && ((d = i.stats) == null ? void 0 : d.cooldown) !== !0 && ((h = i.stats) == null ? void 0 : h.fable5_available) === !0 : t.statusFilter === "cooldown" ? ((m = i.stats) == null ? void 0 : m.cooldown) === !0 : t.statusFilter === "revoked" || t.statusFilter === "token_error" || t.statusFilter === "identity_verification_required" ? i.health_status === t.statusFilter : !(t.statusFilter !== "all" && i.status !== t.statusFilter)
    })
}

function Dd(e) {
    if (!e) return null;
    const t = new Date(e).getTime();
    return Number.isFinite(t) ? t : null
}

function WB(e) {
    const t = e.filter(r => r !== null && Number.isFinite(r));
    return t.length > 0 ? Math.max(...t) : null
}

function z4(e, t) {
    return typeof e == "number" && Number.isFinite(e) && e > 0 ? t + e * 1e3 : null
}

function dV(e, t = Date.now()) {
    var i;
    const r = ((i = e.stats) == null ? void 0 : i.cooldown) === !0 ? WB([Dd(e.stats.cooldown_until), z4(e.stats.cooldown_remaining_seconds, t)]) : null,
        s = e.recovery_state === "cooldown" ? Dd(e.next_recovery_at) : null;
    return WB([r, s])
}

function G4(e, t = Date.now()) {
    var a, o;
    const r = ((a = e.stats) == null ? void 0 : a.fable5_cooldown) === !0 ? WB([Dd(e.stats.fable5_cooldown_until), z4(e.stats.fable5_cooldown_remaining_seconds, t)]) : null,
        s = Pk((o = e.stats) == null ? void 0 : o.claude_utilization),
        i = (s == null ? void 0 : s.is_active) === !0 && (s.utilization ?? 0) >= 100 ? Dd(s == null ? void 0 : s.resets_at) : null;
    return WB([r, i])
}

function a3(e, t, r) {
    return t === "all" ? !0 : e !== null && e > r && e <= r + tV[t]
}

function ux(e) {
    const t = e == null ? void 0 : e.trim();
    return t ? t.toUpperCase() : null
}

function zx(e) {
    return typeof e == "number" && Number.isFinite(e) ? e : null
}

function JB(e) {
    const t = zx(e);
    return t === null ? "—" : `$${t.toFixed(t>=10?2:4).replace(/\.?0+$/,"")}`
}

function q4(e) {
    const t = zx(e);
    return t === null ? "—" : `$${t.toFixed(2)}`
}

function hV(e) {
    const t = zx(e);
    return t === null ? "—" : `×${t.toFixed(3).replace(/\.?0+$/,"")}`
}

function v0(e, t) {
    const r = zx(e),
        s = typeof t == "number" && Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
    return r === null ? "—" : `${JB(r)} / ${s.toLocaleString()}次`
}

function fV(e, t) {
    return zx(e) ?? t
}

function mV(e) {
    const t = e.req_24h ?? 0;
    return t <= 0 ? -1 : (e.ok_24h ?? 0) / t
}

function l3(e) {
    return Dd(e) ?? 0
}

