function aK({
    current: e
}) {
    const t = ["email", "verify", "username"],
        r = t.indexOf(e);
    return n.jsx("div", {
        className: "flex items-center gap-1.5 mb-8",
        children: t.map((s, i) => n.jsx("div", {
            className: "h-[3px] rounded-full transition-all duration-500",
            style: {
                width: i <= r ? 32 : 16,
                background: i <= r ? "var(--primary)" : "var(--color-gray-5)",
                opacity: i <= r ? 1 : .5
            }
        }, s))
    })
}

