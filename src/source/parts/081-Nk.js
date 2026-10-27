function Nk(e) {
    const t = e.includes("?") ? e.slice(e.indexOf("?") + 1) : e,
        r = new URLSearchParams(t),
        s = r.get("role"),
        i = Number(r.get("page") || "1"),
        a = Number(r.get("page_size") || String(ox)),
        o = kk;
    return {
        q: r.get("q") || "",
        role: s === "admin" || s === "standard" ? s : "all",
        page: Number.isInteger(i) && i > 0 ? i : 1,
        pageSize: o.includes(a) ? a : a > o[o.length - 1] ? o[o.length - 1] : ox,
        selected: (r.get("selected") || "").split(",").map(u => u.trim()).filter(Boolean)
    }
}

function Ek(e) {
    var s, i;
    const t = new URLSearchParams;
    (s = e.q) != null && s.trim() && t.set("q", e.q.trim()), e.role && e.role !== "all" && t.set("role", e.role), e.page && e.page > 1 && t.set("page", String(e.page)), e.pageSize && e.pageSize !== ox && t.set("page_size", String(e.pageSize)), (i = e.selected) != null && i.length && t.set("selected", e.selected.join(","));
    const r = t.toString();
    return r ? `?${r.replace(/%2C/g,",")}` : ""
}

function B4(e = "") {
    return `/admin/vendors${e}`
}

function vA(e, t = "") {
    return `/admin/vendors/${e}${t}`
}

function CK(e = "") {
    return B4(Ek(Nk(e)))
}

function _4(e, t = "") {
    const r = Ek(Nk(t)).replace(/^\?/, ""),
        s = new URLSearchParams(r);
    s.set("owner_user_id", e);
    const i = new URLSearchParams;
    return i.set("owner_user_id", e), s.forEach((a, o) => {
        o !== "owner_user_id" && i.set(o, a)
    }), `/admin/vendor-usage?${i.toString().replace(/%2C/g,",")}`
}

