async function VF(e, t, r = !1) {
    if (t.ids.length === 0 || t.mode === "single" && t.ids.length !== 1) throw new Error("请选择要归档的账号");
    if (t.mode === "single") await e(`/admin/oauth-accounts/${encodeURIComponent(t.ids[0])}`, {
        method: "DELETE",
        body: JSON.stringify({
            release_proxy: r
        })
    });
    else {
        const s = await e("/admin/oauth-accounts/bulk-delete", {
            method: "POST",
            body: JSON.stringify({
                ids: t.ids,
                release_proxy: r
            })
        });
        if (s && typeof s == "object") {
            const i = s,
                a = Array.isArray(i.failed) ? i.failed.length : Number(i.failed) || 0;
            if (a > 0 || typeof i.deleted == "number" && i.deleted !== t.ids.length) {
                const o = typeof i.deleted == "number" ? i.deleted : "未知";
                throw new Error(`归档结果未全部确认：已确认 ${o}/${t.ids.length} 个，${a} 项失败。请刷新账号列表核对后重试。`)
            }
        }
    }
}
const YF = new Set(["claude_pro_subscription_not_allowed", "claude_subscription_unverified", "claude_subscription_policy_unavailable"]);

function XF(e) {
    return e instanceof Ia && YF.has(e.code) ? e.message : null
}

function OZ(e) {
    const t = (e == null ? void 0 : e.filter(s => !s.ok && YF.has(s.error_code ?? ""))) ?? [];
    if (!t.length) return null;
    const r = [...new Set(t.map(s => s.error).filter(Boolean))];
    return `${t.length} 个账号未通过订阅校验，未加入或更新。
${r.join(`
`)}`
}
const AZ = /sk-ant-si-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;

