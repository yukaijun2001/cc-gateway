function yJ() {
    const [e, t] = p.useState("time"), [r, s] = p.useState("day"), [i, a] = p.useState({}), [o, u] = p.useState(0), d = `${e}:${r}`, h = i[d] ?? null, [m, x] = p.useState(!0), [g, B] = p.useState(null);
    return p.useEffect(() => {
        let _ = !1;
        x(!0), B(null);
        const b = new URLSearchParams({
            slice: e,
            granularity: r
        });
        return Q(`/admin/overview?${b.toString()}`).then(y => {
            _ || (a(j => ({
                ...j,
                [d]: y
            })), x(!1))
        }).catch(y => {
            _ || (B((y == null ? void 0 : y.message) ?? "加载失败"), x(!1))
        }), () => {
            _ = !0
        }
    }, [e, r, o, d]), n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-7",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "总览"
            }), n.jsxs("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: ["系统整体健康 · ", r === "hour" ? "近 24 小时" : "近 7 天", " · 按分钟更新"]
            })]
        }), n.jsx(Ok, {
            report: h
        }), (h == null ? void 0 : h.since) && (h == null ? void 0 : h.until) && n.jsxs("p", {
            className: "font-mono text-[10px] text-[var(--ink-3)]",
            children: [new Date(h.since).toLocaleString(), " → ", new Date(h.until).toLocaleString()]
        }), n.jsx("button", {
            type: "button",
            disabled: m,
            onClick: () => u(_ => _ + 1),
            className: "border border-[var(--rule)] px-3 py-1.5 text-[12px] disabled:opacity-50",
            children: m ? "正在获取统计…" : g ? "重试统计" : "刷新统计"
        }), g && n.jsx("div", {
            className: "border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: g
        }), m && !h && n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }), h && n.jsxs(n.Fragment, {
            children: [n.jsx(fJ, {
                kpis: h.kpis
            }), n.jsxs("section", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "flex flex-wrap items-center justify-between gap-3",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: "切片"
                        }), n.jsx(_r, {
                            value: e,
                            options: vJ,
                            onChange: t
                        })]
                    }), n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("span", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: "粒度"
                        }), n.jsx(_r, {
                            value: r,
                            options: BJ,
                            onChange: s
                        })]
                    })]
                }), n.jsx(xJ, {
                    series: h.series,
                    granularity: r
                })]
            }), n.jsxs("section", {
                className: "space-y-3",
                children: [n.jsx("h2", {
                    className: "text-[14px] font-medium",
                    children: "榜单"
                }), n.jsx(gJ, {
                    top: h.top
                })]
            })]
        })]
    })
}
/*!
 * re2js
 * RE2JS is the JavaScript port of RE2, a regular expression engine that provides linear time matching
 *
 * @version v2.8.6
 * @author Oleksii Vasyliev
 * @homepage https://github.com/le0pard/re2js#readme
 * @repository github:le0pard/re2js
 * @license MIT
 */
