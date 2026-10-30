function CZ({
    accountId: e,
    session: t,
    kind: r
}) {
    const s = p.useRef(null),
        i = p.useRef(null),
        a = p.useRef(null),
        o = p.useRef(null),
        [u, d] = p.useState("connecting"),
        [h, m] = p.useState(null),
        [x, g] = p.useState(0),
        B = p.useCallback(() => {
            m(null), g(_ => _ + 1)
        }, []);
    return p.useEffect(() => {
        const _ = s.current;
        if (!_) return;
        const b = new yZ({
                convertEol: !1,
                cursorBlink: r === "pty",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 12,
                scrollback: 5e3,
                theme: {
                    background: "#0b0d10",
                    foreground: "#d6dae0"
                }
            }),
            y = new hY;
        b.loadAddon(y), b.open(_), y.fit(), i.current = b, a.current = y;
        let j = !1,
            k = null;
        const D = async () => {
            try {
                const {
                    ticket: A
                } = await VV(e);
                if (j) return;
                const G = `${window.location.protocol==="https:"?"wss":"ws"}://${window.location.host}/_console/ws/${r}?ticket=${encodeURIComponent(A)}&session=${encodeURIComponent(t)}`;
                k = new WebSocket(G), k.binaryType = "arraybuffer", o.current = k, k.onopen = () => {
                    j || (d("open"), r === "pty" && (y.fit(), k == null || k.send(JSON.stringify({
                        type: "resize",
                        rows: b.rows,
                        cols: b.cols
                    }))), b.focus())
                }, k.onmessage = R => {
                    if (r === "pty") {
                        R.data instanceof ArrayBuffer ? b.write(new Uint8Array(R.data)) : b.write(String(R.data));
                        return
                    }
                    try {
                        const K = JSON.parse(String(R.data));
                        K.type === "result" && typeof K.data == "string" ? b.write(K.data + `\r
`) : b.write(String(R.data) + `\r
`)
                    } catch {
                        b.write(String(R.data) + `\r
`)
                    }
                }, k.onerror = () => {
                    j || (d("error"), m("WebSocket 连接失败。票可能已过期，或容器控制台未启用。"))
                }, k.onclose = R => {
                    j || (d("closed"), R.code !== 1e3 && R.code !== 1005 && m(`连接已关闭（code ${R.code}）。点「重连」再试。`))
                }
            } catch (A) {
                if (j) return;
                d("error"), m(A instanceof Error ? A.message : String(A))
            }
        };
        let O = "";
        const N = b.onData(A => {
                const z = o.current;
                if (!(!z || z.readyState !== WebSocket.OPEN)) {
                    if (r === "pty") {
                        z.send(new TextEncoder().encode(A));
                        return
                    }
                    for (const G of A) G === "\r" || G === `
` ? (b.write(`\r
`), z.send(JSON.stringify({
                        type: "line",
                        line: O
                    })), O = "") : G === "" || G === "\b" ? O.length > 0 && (O = O.slice(0, -1), b.write("\b \b")) : G >= " " && (O += G, b.write(G))
                }
            }),
            S = b.onResize(({
                rows: A,
                cols: z
            }) => {
                const G = o.current;
                r === "pty" && G && G.readyState === WebSocket.OPEN && G.send(JSON.stringify({
                    type: "resize",
                    rows: A,
                    cols: z
                }))
            });
        let E = 0;
        const M = new ResizeObserver(() => {
            cancelAnimationFrame(E), E = requestAnimationFrame(() => {
                try {
                    y.fit()
                } catch {}
            })
        });
        return M.observe(_), D(), () => {
            j = !0, M.disconnect(), cancelAnimationFrame(E), N.dispose(), S.dispose();
            try {
                k == null || k.close()
            } catch {}
            o.current = null, b.dispose(), i.current = null, a.current = null
        }
    }, [e, t, r, x]), n.jsxs("div", {
        className: "flex flex-col gap-2 flex-1 min-h-0",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2 shrink-0",
            children: [n.jsx("span", {
                className: "w-[6px] h-[6px] rounded-full shrink-0",
                style: {
                    background: u === "open" ? "var(--ok)" : u === "connecting" ? "var(--warn)" : "var(--err)"
                }
            }), n.jsx("span", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: bZ[u]
            }), u !== "open" && n.jsx("button", {
                type: "button",
                onClick: B,
                className: "font-mono text-[10px] px-2 py-[2px] rounded border border-[var(--rule)] text-[var(--ink-2)] hover:bg-[var(--mute-bg)]",
                children: "重连"
            })]
        }), h && n.jsx("div", {
            className: "text-[11px] text-[var(--err)] leading-relaxed shrink-0",
            children: h
        }), n.jsx("div", {
            className: "relative flex-1 min-h-0 rounded border border-[var(--rule)] overflow-hidden bg-[#0b0d10]",
            children: n.jsx("div", {
                ref: s,
                className: "absolute inset-0"
            })
        })]
    })
}
const wZ = [{
        value: "sessions",
        label: "会话"
    }, {
        value: "pty",
        label: "终端"
    }, {
        value: "repl",
        label: "REPL"
    }, {
        value: "logs",
        label: "日志"
    }],
    jZ = {
        ready: "ok",
        starting: "warn",
        draining: "warn",
        failed: "err",
        stopped: "mute"
    },
    SZ = 5e3;

function KF(e) {
    return e.length > 13 ? `${e.slice(0,8)}…${e.slice(-4)}` : e
}

