function D6(e, t, r, s = new Date) {
    if (e !== "custom") {
        const o = e === "30d" ? 30 : 7;
        return {
            from: new Date(s.getTime() - o * Jre).toISOString(),
            to: s.toISOString()
        }
    }
    const i = new Date(t),
        a = new Date(r);
    return !t || !r || !Number.isFinite(i.getTime()) || !Number.isFinite(a.getTime()) || i.getTime() >= a.getTime() ? null : {
        from: i.toISOString(),
        to: a.toISOString()
    }
}

function Vre(e) {
    return `/admin/account-lifecycle?${new URLSearchParams({from:e.from,to:e.to}).toString()}`
}

function Yv(e) {
    return e >= 10 ? e.toFixed(0) : e.toFixed(1).replace(/\.0$/, "")
}

function Rh(e, t) {
    if (t <= 0 || e == null || !Number.isFinite(e) || e < 0) return "—";
    if (e < 1e3) return `${Math.round(e)} 毫秒`;
    const r = e / 1e3;
    if (r < 60) return `${Yv(r)} 秒`;
    const s = r / 60;
    if (s < 60) return `${Yv(s)} 分钟`;
    const i = s / 60;
    return i < 24 ? `${Yv(i)} 小时` : `${Yv(i/24)} 天`
}

function fP(e, t) {
    return t <= 0 || e == null || !Number.isFinite(e) ? "—" : `${(e*100).toFixed(1)}%`
}

function up(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isFinite(t.getTime()) ? t.toLocaleString("zh-CN", {
        hour12: !1
    }) : "—"
}

function O6(e) {
    return `group:${e??"shared"}`
}

function Yre(e, t) {
    return t === null ? e.overall : e.groups.find(r => O6(r.group_id) === t) ?? e.overall
}
const Xre = [{
    value: "7d",
    label: "近 7 天"
}, {
    value: "30d",
    label: "近 30 天"
}, {
    value: "custom",
    label: "自定义"
}];

function Qre() {
    const e = new Date;
    return {
        from: hP(new Date(e.getTime() - 10080 * 60 * 1e3)),
        to: hP(e)
    }
}

function Zre() {
    return D6("7d", "", "")
}

function ul(e) {
    return Number(e ?? 0).toLocaleString()
}

function Ih(e, t = "样本") {
    return `${t} ${ul(e)}`
}

