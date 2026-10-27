async function l4() {
    try {
        const e = await fetch(`${Zw}/auth/refresh`, {
            method: "POST",
            credentials: "include"
        });
        if (e.ok) {
            const t = await e.json();
            return io(t.accessToken), !0
        }
    } catch {
        return !1
    }
    return !1
}
async function a0(e) {
    const t = `HTTP ${e.status}`,
        r = await e.json().catch(() => ({
            error: t
        })),
        s = r && typeof r == "object" ? r : {},
        i = typeof s.error == "string" && s.error ? s.error : t,
        a = typeof s.message == "string" && s.message || typeof s.detail == "string" && s.detail || i;
    return new Ia(e.status, i, a, r)
}
