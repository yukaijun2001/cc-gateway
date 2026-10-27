function x6({
    policy: e,
    onChange: t
}) {
    return n.jsxs("div", {
        className: "grid grid-cols-2 md:grid-cols-4 gap-3",
        children: [n.jsx(te, {
            label: "类型",
            children: n.jsx(ge, {
                "aria-label": "账号类型",
                value: String(e.account_type ?? "max"),
                onChange: r => t("account_type", r.target.value)
            })
        }), [
            ["weight", "权重"],
            ["max_rpm", "单账号 RPM 上限"],
            ["max_tpm", "TPM"],
            ["max_concurrent", "并发"],
            ["max_sessions", "会话"],
            ["session_ttl_seconds", "会话 TTL"],
            ["cooldown_seconds", "冷却"],
            ["max_retries", "重试"]
        ].map(([r, s]) => n.jsx(te, {
            label: s,
            children: n.jsx(ge, {
                "aria-label": s,
                type: "number",
                min: 0,
                value: xte(e, r, Number(eN[r] ?? 0)),
                onChange: i => t(r, Math.max(0, Number(i.target.value) || 0))
            })
        }, r))]
    })
}
const NT = 320,
    au = 12,
    Hv = 8;

