function DI(e) {
    const t = e.actor === "vendor_admin" || e.actor === "agent" && !e.hasParent ? "跟随我的权限" : e.hasParent ? "跟随上级供应商" : "跟随全局默认",
        r = e.ceiling ? vB.indexOf(e.ceiling) : vB.length - 1,
        s = e.actor === "admin" ? vB : vB.filter((a, o) => o <= r),
        i = [{
            value: "inherit",
            label: t
        }, ...s.map(a => ({
            value: a,
            label: nj[a]
        }))];
    return e.current && !i.some(a => a.value === e.current) && i.push({
        value: e.current,
        label: `${nj[e.current]}（平台设置，实际不超过你的权限）`
    }), i
}

function OI(e) {
    var r;
    const t = e.choice === "inherit" ? null : e.choice;
    return e.actor !== "admin" ? (r = e.manage) != null && r.can_delegate ? e.actor === "agent" && e.vendorRole === "admin" ? {
        account_policy_access: t,
        account_policy_delegate: e.delegate
    } : {
        account_policy_access: t
    } : {} : {
        account_policy_access: t,
        account_policy_delegate: (e.vendorRole === "admin" || e.vendorRole === "agent") && e.delegate
    }
}

function BB(e) {
    return e ? nj[e] : "—"
}

function fbe(e, t, r) {
    const s = new Set(t);
    return r ? Array.from(new Set([...e, ...t])) : e.filter(i => !s.has(i))
}

function mbe(e, t) {
    if (t.length === 0) return !1;
    const r = new Set(e);
    return t.every(s => r.has(s))
}
const Op = 50;

function Yo(e, t) {
    return e instanceof Error ? e.message : t
}
