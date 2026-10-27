function X0() {
    return {
        search: "",
        user_email: "",
        client_name: "",
        oauth_account_name: "",
        group_id: "",
        model: "",
        status: "all",
        block_source: "",
        streaming: "",
        block_reason: [],
        since: ure(new Date(Date.now() - 1440 * 60 * 1e3)),
        until: ""
    }
}
const dre = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;

function hre(e) {
    const t = e.trim().match(dre);
    if (!t) return "";
    const [, r, s, i, a, o, u] = t, d = Number(r), h = Number(s), m = Number(i), x = Number(a), g = Number(o), B = Number(u), _ = new Date(d, h - 1, m, x, g, B);
    return _.getFullYear() !== d || _.getMonth() !== h - 1 || _.getDate() !== m || _.getHours() !== x || _.getMinutes() !== g || _.getSeconds() !== B ? "" : _.toISOString()
}

function QT(e) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${Zo(t.getMonth()+1)}-${Zo(t.getDate())} ${Zo(t.getHours())}:${Zo(t.getMinutes())}:${Zo(t.getSeconds())}`
}

function fre(e, t = 60) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}

function mre(e, t = 72) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}

function ZT(e) {
    return e.shape_profile_out || e.shape_profile_in || e.request_family_out || e.request_family_in || "-"
}

function eP(e) {
    if (!e) return "";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}
const pre = /^ccg-[a-z0-9]+-[a-f0-9]{8,}$/i;

function xre(e) {
    return pre.test(e.trim())
}

