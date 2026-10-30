function xW() {
    const [e, t] = p.useState([]), [r, s] = p.useState(null), [i, a] = p.useState(!1), [o, u] = p.useState(""), [d, h] = p.useState(!1), [m, x] = p.useState([]), [g, B] = p.useState({});
    p.useEffect(() => {
        Q("/clients").then(y => {
            const j = Array.isArray(y) ? y : Array.isArray(y == null ? void 0 : y.items) ? y.items : [];
            x(j.map(k => ({
                id: k.id,
                name: k.name
            })))
        }).catch(() => x([]))
    }, []);
    async function _(y) {
        a(!0);
        try {
            const j = new URLSearchParams;
            j.set("limit", "50"), o && j.set("client_id", o), d && j.set("blocked", "true"), !y && r && (j.set("cursor_at", r.createdAt), j.set("cursor_id", r.id));
            const k = await Q(`/me/logs?${j.toString()}`);
            t(D => y ? k.items : [...D, ...k.items]), s(k.cursor)
        } finally {
            a(!1)
        }
    }
    p.useEffect(() => {
        _(!0), B({})
    }, [o, d]);

    function b(y) {
        B(j => ({
            ...j,
            [y]: !j[y]
        }))
    }
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "请求日志"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "点击行展开查看 Token 用量与请求详情"
            })]
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "客户端",
                children: n.jsxs(nt, {
                    value: o,
                    onChange: y => u(y.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部"
                    }), m.map(y => n.jsx("option", {
                        value: y.id,
                        children: y.name
                    }, y.id))]
                })
            }), n.jsx(bt, {
                label: "仅看被拦截",
                checked: d,
                onChange: y => h(y.target.checked)
            })]
        }), e.length === 0 ? n.jsx("div", {
            className: "p-6 text-center text-[var(--ink-3)] text-[12px]",
            children: "没有日志。"
        }) : n.jsxs("table", {
            className: "w-full border-collapse text-[12px]",
            children: [n.jsx("thead", {
                children: n.jsxs("tr", {
                    className: "border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: [n.jsx("th", {
                        className: "px-3 py-2 w-6"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "时间"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "客户端"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "模型"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "状态"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "延迟"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "首 token"
                    }), n.jsx("th", {
                        className: "px-3 py-2 text-right",
                        children: "Token 用量"
                    }), n.jsx("th", {
                        className: "px-3 py-2",
                        children: "流式"
                    })]
                })
            }), n.jsx("tbody", {
                children: e.map(y => {
                    const j = !!g[y.trace_id];
                    return n.jsxs(p.Fragment, {
                        children: [n.jsxs("tr", {
                            onClick: () => b(y.trace_id),
                            className: `border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)] ${j?"bg-[var(--rule-2)]":""}`,
                            children: [n.jsx("td", {
                                className: "px-3 py-2 text-[var(--ink-3)] select-none",
                                children: n.jsx("span", {
                                    className: "inline-block transition-transform",
                                    style: {
                                        transform: j ? "rotate(90deg)" : "rotate(0deg)"
                                    },
                                    children: "›"
                                })
                            }), n.jsx("td", {
                                className: "px-3 py-2 tabular-nums whitespace-nowrap",
                                children: new Date(y.created_at).toLocaleString()
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.client_name
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.request_model ?? "-"
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: O4(y)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: tf(y.latency_ms)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: tf(y.first_token_ms)
                            }), n.jsx("td", {
                                className: "px-3 py-2 text-right tabular-nums",
                                children: Number(y.total_tokens) > 0 ? Number(y.total_tokens).toLocaleString() : "-"
                            }), n.jsx("td", {
                                className: "px-3 py-2",
                                children: y.streaming ? "是" : "否"
                            })]
                        }), j && n.jsx("tr", {
                            className: "border-b border-[var(--rule)]",
                            children: n.jsx("td", {
                                colSpan: hW,
                                className: "p-0",
                                children: n.jsx(pW, {
                                    log: y
                                })
                            })
                        }, `${y.trace_id}-x`)]
                    }, y.trace_id)
                })
            })]
        }), r && n.jsx("div", {
            className: "text-center",
            children: n.jsx(F, {
                variant: "ghost",
                disabled: i,
                onClick: () => _(!1),
                children: i ? "加载中…" : "加载更多"
            })
        })]
    })
}
async function Tf(e, t = globalThis) {
    var i;
    const r = (i = t.navigator) == null ? void 0 : i.clipboard,
        s = r == null ? void 0 : r.writeText;
    if (s) try {
        await s.call(r, e);
        return
    } catch {}
    gW(e, t.document)
}

function gW(e, t) {
    var s, i, a;
    if (!(t != null && t.body) || !t.execCommand) throw new Error("当前浏览器不支持复制，请手动选择文本复制");
    const r = t.createElement("textarea");
    r.value = e, (s = r.setAttribute) == null || s.call(r, "readonly", ""), r.style && (r.style.position = "fixed", r.style.left = "-9999px", r.style.top = "0"), t.body.appendChild(r);
    try {
        if ((i = r.focus) == null || i.call(r), r.select(), (a = r.setSelectionRange) == null || a.call(r, 0, e.length), !t.execCommand("copy")) throw new Error("复制失败，请手动选择文本复制")
    } finally {
        t.body.removeChild(r)
    }
}

function A4(e) {
    const t = new Set,
        r = [];
    for (const s of e.split(/[\s,，;；]+/)) {
        const i = s.trim();
        !i || t.has(i) || (t.add(i), r.push(i))
    }
    return r
}
const vW = {
    off: "不检查调用方 IP。",
    monitor: "只记录、不拦截：名单外的 IP 照常放行，但会计入「本应拦截」，适合先观察几天。",
    enforce: "名单外的 IP 一律拒绝（返回 403 并说明原因）。"
};

function BW(e) {
    return e ? new Date(e).toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }) : "—"
}

