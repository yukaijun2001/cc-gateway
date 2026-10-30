function V0({
    label: e,
    value: t
}) {
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded bg-[var(--surface)] px-4 py-3",
        children: [n.jsx("div", {
            className: "text-[10px] font-mono uppercase tracking-wider text-[var(--ink-3)]",
            children: e
        }), n.jsx("div", {
            className: "mt-1 text-[22px] font-serif tabular-nums text-[var(--ink)]",
            children: t
        })]
    })
}
const rre = {
        response: "读取上游响应",
        request: "出站请求连接",
        eof: "上游结束时校验",
        client: "客户端主动断开"
    },
    Jv = e => typeof e == "number" && Number.isFinite(e) ? `${e.toLocaleString()} ms` : "未记录",
    Y0 = (e, t) => typeof e == "string" ? `${e.includes(":")?`[${e}]`:e}${typeof t=="number"?`:${t}`:""}` : "未记录";

