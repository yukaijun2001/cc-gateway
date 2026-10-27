function Kee() {
    const [e, t] = p.useState(null), r = Or(s => {
        var i;
        return ((i = s.user) == null ? void 0 : i.role) === "admin"
    });
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsx(qee, {
            toast: e,
            onClose: () => t(null)
        }), n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "font-serif text-[26px] text-[var(--ink)]",
                children: "出站代理"
            }), n.jsx("p", {
                className: "text-[12px] text-[var(--ink-3)] mt-1",
                children: "共享代理池；账号通过 outbound_proxy_id 绑定。"
            })]
        }), n.jsx(Uee, {
            onToast: t
        }), r && n.jsx(Gee, {
            onToast: t
        })]
    })
}
const CT = 50;

