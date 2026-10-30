function pbe({
    toast: e,
    onClose: t
}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = window.setTimeout(t, 3500);
            return () => window.clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return n.jsx("div", {
        className: "fixed top-6 right-6 z-[80]",
        children: n.jsxs("div", {
            className: "flex items-center gap-3 rounded border bg-[var(--surface)] px-4 py-2.5 text-[12px]",
            style: {
                borderColor: r,
                color: r
            },
            children: [n.jsx("span", {
                children: e.message
            }), n.jsx("button", {
                type: "button",
                onClick: t,
                className: "text-[var(--ink-3)] hover:text-[var(--ink)]",
                children: "×"
            })]
        })
    })
}

function xbe(e) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    })
}

function Gw(e) {
    if (e == null || !Number.isFinite(Number(e))) return "—";
    const t = Number(e);
    return `$${(Number.isFinite(t)?t:0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})}`
}

function gbe() {
    if (typeof window > "u") return gf;
    try {
        return ij(JSON.parse(window.localStorage.getItem(v4) || "null"))
    } catch {
        return gf
    }
}

function qw() {
    const e = new Date;
    return new Date(e.getTime() + 480 * 60 * 1e3).toISOString().slice(0, 10)
}

function vbe(e, t) {
    const r = new Blob([t], {
            type: "text/csv;charset=utf-8"
        }),
        s = URL.createObjectURL(r),
        i = document.createElement("a");
    i.href = s, i.download = e, document.body.appendChild(i), i.click(), i.remove(), URL.revokeObjectURL(s)
}

function Bbe() {
    const e = Or(t => t.user);
    return n.jsx(_be, {}, `${e==null?void 0:e.id}:${e==null?void 0:e.role}:${e==null?void 0:e.vendor_role}`)
}

