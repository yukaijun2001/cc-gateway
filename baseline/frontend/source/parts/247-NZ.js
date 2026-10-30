function NZ({
    accountId: e
}) {
    const [t, r] = p.useState("sessions"), [s, i] = p.useState(null), [a, o] = p.useState(null), [u, d] = p.useState(!1), [h, m] = p.useState(null), x = p.useCallback(async () => {
        try {
            const b = (await qV(e)).sessions ?? [];
            i(b), m(null), o(y => {
                var j, k;
                return y && b.some(D => D.gatewaySessionId === y) ? y : ((j = b.find(D => D.ready)) == null ? void 0 : j.gatewaySessionId) ?? ((k = b[0]) == null ? void 0 : k.gatewaySessionId) ?? null
            })
        } catch (_) {
            i([]), m(_ instanceof Error ? _.message : String(_))
        }
    }, [e]);
    p.useEffect(() => {
        x()
    }, [x]), p.useEffect(() => {
        if (t !== "sessions" || u) return;
        const _ = setInterval(() => {
            x()
        }, SZ);
        return () => clearInterval(_)
    }, [t, u, x]);
    const g = p.useCallback(async (_, b) => {
            const y = _ === "restart" ? "重启" : "删除",
                j = _ === "restart" ? "进程会被终止并用同一槽位重新拉起，sessionId 会变。" : "该会话进程会被终止。";
            if (window.confirm(`确认${y}会话 #${b.index}？

${j}`)) {
                d(!0), m(null);
                try {
                    _ === "restart" ? await KV(e, b.index) : await WV(e, b.index), await x()
                } catch (k) {
                    m(k instanceof Error ? k.message : String(k))
                } finally {
                    d(!1)
                }
            }
        }, [e, x]),
        B = (s == null ? void 0 : s.filter(_ => _.ready)) ?? [];
    return n.jsxs("div", {
        className: "flex h-full min-h-0 flex-col",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between pb-3 shrink-0",
            children: [n.jsx("div", {
                className: "font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]",
                children: "容器控制台"
            }), n.jsx("div", {
                className: "flex gap-1",
                children: wZ.map(_ => n.jsx("button", {
                    type: "button",
                    onClick: () => r(_.value),
                    className: `font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded border transition-colors ${t===_.value?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)]"}`,
                    children: _.label
                }, _.value))
            })]
        }), h && n.jsxs("div", {
            className: "text-[11px] text-[var(--err)] mb-2 leading-relaxed shrink-0",
            children: [h, n.jsxs("div", {
                className: "text-[var(--ink-3)] mt-1",
                children: ["若提示 docker_console_unavailable：容器尚未创建，或部署未开", n.jsx("span", {
                    className: "font-mono",
                    children: " CLAUDE_DOCKER_CONSOLE_ENABLED"
                }), "（改这个开关需重建容器）。"]
            })]
        }), s !== null && s.length === 0 && !h && n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)] shrink-0",
            children: "该账号当前没有容器会话。"
        }), t === "sessions" && n.jsx("div", {
            className: "flex-1 min-h-0 overflow-auto",
            children: s == null ? void 0 : s.map(_ => n.jsx(kZ, {
                session: _,
                busy: u,
                onRestart: () => void g("restart", _),
                onRemove: () => void g("remove", _)
            }, _.gatewaySessionId))
        }), t !== "sessions" && n.jsxs("div", {
            className: "flex flex-1 min-h-0 flex-col",
            children: [B.length > 1 && n.jsxs("div", {
                className: "flex items-center gap-2 mb-2 shrink-0",
                children: [n.jsx("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "会话"
                }), n.jsx("select", {
                    value: a ?? "",
                    onChange: _ => o(_.target.value),
                    className: "font-mono text-[11px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)]",
                    children: B.map(_ => n.jsxs("option", {
                        value: _.gatewaySessionId,
                        children: ["#", _.index, " · ", KF(_.gatewaySessionId)]
                    }, _.gatewaySessionId))
                })]
            }), a === null || B.length === 0 ? n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: "没有就绪的会话可连接。"
            }) : t === "logs" ? n.jsx(cY, {
                accountId: e,
                session: a
            }) : n.jsxs(n.Fragment, {
                children: [t === "pty" && n.jsx("div", {
                    className: "text-[10px] text-[var(--warn)] mb-2 leading-relaxed shrink-0",
                    children: "终端是对容器内 claude 进程的**完全交互控制**；REPL 可在其中执行任意 JS。 操作会被记入审计日志。"
                }), n.jsx(CZ, {
                    accountId: e,
                    session: a,
                    kind: t === "pty" ? "pty" : "repl"
                })]
            })]
        })]
    })
}

