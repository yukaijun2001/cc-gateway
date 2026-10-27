function DV({
    value: e,
    onChange: t
}) {
    const r = e.join(", "),
        [s, i] = p.useState(r);
    p.useEffect(() => i(r), [r]);
    const a = () => {
        const o = NV(s);
        i(o.join(", ")), t(o)
    };
    return n.jsx(te, {
        label: "禁止透传 anthropic-beta 标记",
        hint: "逗号或换行分隔，按完整标记精确移除；留空表示不额外过滤",
        children: n.jsx("textarea", {
            className: "w-full min-h-[64px] rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 font-mono text-[12px]",
            value: s,
            onChange: o => i(o.target.value),
            onBlur: a,
            placeholder: "redact-thinking-2026-02-12, server-side-fallback-2026-06-01"
        })
    })
}
const OV = ["authorization", "x-api-key", "host", "cookie", "content-length", "connection"];

