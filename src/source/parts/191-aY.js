function aY({
    mode: e,
    row: t
}) {
    if (e === "qm") {
        const s = t;
        return n.jsxs(n.Fragment, {
            children: [n.jsx(he, {
                tone: b0(s.status),
                children: s.status
            }), n.jsx("span", {
                className: "flex-1 truncate text-[var(--ink-2)]",
                children: s.model ?? "-"
            }), s.mode && n.jsx("span", {
                className: "text-[var(--ink-3)] shrink-0",
                children: s.mode
            }), n.jsxs("span", {
                className: "text-[var(--ink-3)] tabular-nums shrink-0",
                children: [s.inTokens ?? 0, "/", s.outTokens ?? 0]
            })]
        })
    }
    if (e === "wire") {
        const s = t;
        return n.jsxs(n.Fragment, {
            children: [n.jsx(he, {
                tone: b0(s.resStatus),
                children: s.resStatus ?? "—"
            }), n.jsx("span", {
                className: "text-[var(--ink-3)] shrink-0",
                children: s.method ?? "-"
            }), n.jsx("span", {
                className: "flex-1 truncate text-[var(--ink-2)]",
                children: s.url ?? "-"
            })]
        })
    }
    if (e === "srv") {
        const s = t;
        return n.jsxs(n.Fragment, {
            children: [n.jsx(he, {
                tone: f3(s.level),
                children: s.level
            }), n.jsx("span", {
                className: "text-[var(--ink-3)] shrink-0",
                children: s.scope ?? "-"
            }), n.jsx("span", {
                className: "flex-1 truncate text-[var(--ink-2)]",
                children: s.msg
            })]
        })
    }
    if (e === "http") {
        const s = t;
        return n.jsxs(n.Fragment, {
            children: [n.jsx(he, {
                tone: b0(s.status),
                children: s.status ?? "—"
            }), n.jsx("span", {
                className: "flex-1 truncate text-[var(--ink-2)]",
                children: s.path ?? "-"
            }), s.mode && n.jsx("span", {
                className: "text-[var(--ink-3)] shrink-0",
                children: s.mode
            }), n.jsxs("span", {
                className: "text-[var(--ink-3)] tabular-nums shrink-0",
                children: [s.durationMs ?? 0, "ms"]
            })]
        })
    }
    const r = t;
    return n.jsxs(n.Fragment, {
        children: [n.jsx(he, {
            tone: f3(String(r.level)),
            children: r.level
        }), n.jsx("span", {
            className: "flex-1 truncate text-[var(--ink-2)]",
            children: r.preview
        }), r.truncated && n.jsxs("span", {
            className: "text-[var(--ink-3)] shrink-0",
            children: ["…", r.len, "B"]
        })]
    })
}

