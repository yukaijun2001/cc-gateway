function hK() {
    const e = yk(),
        [t] = Ud(),
        r = ai(),
        s = Or(o => o.setUserFromToken),
        [i, a] = p.useState("");
    return p.useEffect(() => {
        const o = t.get("access_token") ?? t.get("accessToken"),
            u = t.get("verified_token") ?? t.get("verifiedToken"),
            d = t.get("email"),
            h = t.get("error");
        if (h) {
            a(e(h === "expired_token" ? "auth.linkExpired" : h === "suspended" ? "auth.accountSuspended" : "auth.somethingWentWrong"));
            return
        }
        o ? s(o).then(() => r("/")) : u && d ? r(`/auth?step=username&verified_token=${encodeURIComponent(u)}&email=${encodeURIComponent(d)}`) : a(e("auth.invalidCallback"))
    }, [t, r, s]), i ? n.jsx("div", {
        className: "flex min-h-screen items-center justify-center bg-background",
        children: n.jsxs("div", {
            className: "text-center",
            children: [n.jsx("p", {
                className: "text-[var(--color-red)] text-[15px] mb-4",
                children: i
            }), n.jsx("a", {
                href: "/auth",
                className: "text-[var(--primary)] text-[14px] hover:underline",
                children: e("auth.backToSignIn")
            })]
        })
    }) : n.jsx("div", {
        className: "flex min-h-screen items-center justify-center bg-background",
        children: n.jsx("p", {
            className: "text-[var(--color-gray-3)] text-[14px]",
            children: e("auth.signingIn")
        })
    })
}

