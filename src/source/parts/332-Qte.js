function Qte() {
    const [e, t] = p.useState("plans");
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "套餐与价格"
            }), n.jsx("p", {
                className: "text-[12px] font-mono text-[var(--ink-3)] mt-1",
                children: "Plans · Model Pricing · Subscriptions"
            })]
        }), n.jsx(_r, {
            value: e,
            options: Xte,
            onChange: t
        }), e === "plans" && n.jsx(Wte, {}), e === "pricing" && n.jsx(Jte, {}), e === "subs" && n.jsx(Yte, {})]
    })
}

