function $v({
    label: e,
    value: t
}) {
    return n.jsxs("div", {
        className: "flex items-baseline justify-between gap-2 leading-5",
        children: [n.jsx("span", {
            className: "shrink-0 text-[10px] text-[var(--ink-3)]",
            children: e
        }), n.jsx("span", {
            className: "min-w-0 text-right font-mono tabular-nums text-[11px] text-[var(--ink)]",
            children: t
        })]
    })
}

function jee(e, t = 56) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}

function See() {
    return typeof window > "u" ? "grid" : window.localStorage.getItem(i6) === "list" ? "list" : "grid"
}

function kee() {
    if (typeof window > "u") return uf;
    const e = window.localStorage.getItem(a6);
    if (!e) return uf;
    try {
        return sV(JSON.parse(e))
    } catch {
        return uf
    }
}

function Nee(e, t) {
    return zd(t, e === "api_key" ? VB : La)
}
const Eee = 3e4;

