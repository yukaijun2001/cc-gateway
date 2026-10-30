function Ute(e) {
    return e === "active" ? n.jsx(he, {
        tone: "ok",
        children: "启用"
    }) : e === "pending" ? n.jsx(he, {
        tone: "warn",
        children: "待审核"
    }) : e === "suspended" ? n.jsx(he, {
        tone: "err",
        children: "已停用"
    }) : n.jsx(he, {
        tone: "mute",
        children: e
    })
}

function zi(e, t) {
    const r = e instanceof Error ? e.message : "操作失败";
    t ? t(r) : At.alert(r)
}

function j6(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? String(e) : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })
}

function zT(e) {
    if (!e) return "";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "";
    const r = s => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())}`
}

