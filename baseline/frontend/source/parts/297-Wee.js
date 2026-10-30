function Wee() {
    const {
        proxyId: e = ""
    } = hk(), t = za().state ?? null, [r, s] = p.useState("24h"), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState(1), [m, x] = p.useState(null), [g, B] = p.useState(null), [_, b] = p.useState([]), [y, j] = p.useState(0), [k, D] = p.useState(!1), [O, N] = p.useState(null);
    p.useEffect(() => {
        Q("/admin/proxy-error-events/settings").then(x).catch(() => {})
    }, []), p.useEffect(() => {
        h(1)
    }, [e, r, i, o]);
    const S = p.useCallback(async () => {
        D(!0), N(null);
        try {
            const K = new URLSearchParams({
                window: r,
                proxy_id: e
            });
            i && K.set("category", i), o && K.set("source", o);
            const P = new URLSearchParams(K);
            P.set("page", String(d)), P.set("page_size", String(CT));
            const [I, $] = await Promise.all([Q(`/admin/proxy-error-events/summary?${K}`), Q(`/admin/proxy-error-events?${P}`)]);
            B(I), b($.rows), j($.total)
        } catch (K) {
            N(K instanceof Error ? K.message : "加载失败")
        } finally {
            D(!1)
        }
    }, [e, r, i, o, d]);
    p.useEffect(() => {
        S()
    }, [S]);
    const E = (g == null ? void 0 : g.proxies[0]) ?? null,
        M = E ?? _[0] ?? null,
        A = (t == null ? void 0 : t.name) ?? (M == null ? void 0 : M.proxy_name) ?? e,
        z = (t == null ? void 0 : t.endpoint) ?? (M ? `${M.proxy_host}:${M.proxy_port}` : null),
        G = Math.max(1, Math.ceil(y / CT)),
        R = [{
            key: "time",
            header: "时间",
            render: K => n.jsx("span", {
                className: "font-mono text-[11px] whitespace-nowrap",
                children: rx(K.created_at)
            })
        }, {
            key: "category",
            header: "类别",
            render: K => n.jsx(he, {
                tone: nS(K.category),
                children: hf[K.category] ?? K.category
            })
        }, {
            key: "source",
            header: "来源",
            render: K => n.jsx("span", {
                className: "text-[11px] whitespace-nowrap",
                children: tx[K.source] ?? K.source
            })
        }, {
            key: "account",
            header: "账号",
            render: K => K.account_id ? n.jsx("span", {
                className: "font-mono text-[11px]",
                title: K.account_id,
                children: K.account_name ?? K.account_id.slice(0, 8)
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "reason",
            header: "原因",
            render: K => n.jsx("span", {
                className: "text-[11px] break-all",
                children: K.reason
            })
        }, {
            key: "trace",
            header: "Trace",
            render: K => K.trace_id ? n.jsx("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: K.trace_id
            }) : "—"
        }];
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-4",
        children: [n.jsxs("header", {
            className: "space-y-1",
            children: [n.jsx(Hx, {
                to: "/admin/proxies",
                className: "text-[11px] text-[var(--ink-3)] hover:text-[var(--ink)]",
                children: "← 返回出站代理"
            }), n.jsxs("h1", {
                className: "font-serif text-[26px] text-[var(--ink)] break-all",
                children: ["代理错误日志 · ", A]
            }), n.jsxs("div", {
                className: "flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-3)]",
                children: [z && n.jsx("span", {
                    className: "font-mono",
                    children: z
                }), E && !E.proxy_exists && n.jsx(he, {
                    tone: "mute",
                    children: "代理已删除"
                }), n.jsx("span", {
                    className: "font-mono text-[10px]",
                    children: e
                })]
            })]
        }), (m == null ? void 0 : m.level) === "basic" && n.jsx("div", {
            className: "border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[12px] text-[var(--warn)]",
            children: "当前代理错误日志为“普通记录”，不会产生新明细，下方仅为历史数据。可在「出站代理 → 代理错误日志」切换为详细记录。"
        }), n.jsxs(Ga, {
            children: [n.jsx(_r, {
                options: u6,
                value: r,
                onChange: s
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(nt, {
                    value: i,
                    onChange: K => a(K.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部类别"
                    }), Object.entries(hf).map(([K, P]) => n.jsx("option", {
                        value: K,
                        children: P
                    }, K))]
                })
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(nt, {
                    value: o,
                    onChange: K => u(K.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部来源"
                    }), Object.entries(tx).map(([K, P]) => n.jsx("option", {
                        value: K,
                        children: P
                    }, K))]
                })
            }), n.jsx("div", {
                className: "ml-auto",
                children: n.jsx(F, {
                    size: "sm",
                    disabled: k,
                    onClick: () => void S(),
                    children: k ? "加载中…" : "刷新"
                })
            })]
        }), n.jsx("div", {
            className: "grid grid-cols-2 md:grid-cols-4 gap-3",
            children: [
                ["错误数", String((g == null ? void 0 : g.total) ?? 0)],
                ["涉及账号", String((E == null ? void 0 : E.account_count) ?? 0)],
                ["首次", rx((E == null ? void 0 : E.first_at) ?? null)],
                ["最近", rx((E == null ? void 0 : E.last_at) ?? null)]
            ].map(([K, P]) => n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] p-3",
                children: [n.jsx("div", {
                    className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)]",
                    children: K
                }), n.jsx("div", {
                    className: "mt-1 font-mono text-[16px] text-[var(--ink)] tabular-nums",
                    children: P
                })]
            }, K))
        }), g && g.total > 0 && n.jsxs("div", {
            className: "flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-2)]",
            children: [nx(g.categories).map(([K, P]) => n.jsxs(he, {
                tone: nS(K),
                children: [hf[K] ?? K, " ", P]
            }, K)), E && nx(E.sources).map(([K, P]) => n.jsxs("span", {
                className: "ml-2",
                children: [tx[K] ?? K, " · ", P]
            }, K))]
        }), O && n.jsx("div", {
            className: "text-[12px] text-[var(--err)]",
            children: O
        }), n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: _,
                columns: R,
                emptyLabel: k ? "加载中…" : "该时间窗口内没有错误明细。"
            })
        }), G > 1 && n.jsxs("div", {
            className: "flex items-center justify-center gap-3",
            children: [n.jsx(F, {
                size: "sm",
                disabled: d <= 1 || k,
                onClick: () => h(K => Math.max(1, K - 1)),
                children: "上一页"
            }), n.jsxs("span", {
                className: "text-[12px] text-[var(--ink-3)] tabular-nums",
                children: [d, " / ", G, " · 共 ", y, " 条"]
            }), n.jsx(F, {
                size: "sm",
                disabled: d >= G || k,
                onClick: () => h(K => Math.min(G, K + 1)),
                children: "下一页"
            })]
        })]
    })
}
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Jee = e => e.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase(),
    h6 = (...e) => e.filter((t, r, s) => !!t && t.trim() !== "" && s.indexOf(t) === r).join(" ").trim();
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
var Vee = {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round"
};
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Yee = p.forwardRef(({
    color: e = "currentColor",
    size: t = 24,
    strokeWidth: r = 2,
    absoluteStrokeWidth: s,
    className: i = "",
    children: a,
    iconNode: o,
    ...u
}, d) => p.createElement("svg", {
    ref: d,
    ...Vee,
    width: t,
    height: t,
    stroke: e,
    strokeWidth: s ? Number(r) * 24 / Number(t) : r,
    className: h6("lucide", i),
    ...u
}, [...o.map(([h, m]) => p.createElement(h, m)), ...Array.isArray(a) ? a : [a]]));
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Vn = (e, t) => {
    const r = p.forwardRef(({
        className: s,
        ...i
    }, a) => p.createElement(Yee, {
        ref: a,
        iconNode: t,
        className: h6(`lucide-${Jee(e)}`, s),
        ...i
    }));
    return r.displayName = `${e}`, r
};
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Xee = Vn("ArrowLeft", [
    ["path", {
        d: "m12 19-7-7 7-7",
        key: "1l729n"
    }],
    ["path", {
        d: "M19 12H5",
        key: "x3x0zl"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Qee = Vn("Check", [
    ["path", {
        d: "M20 6 9 17l-5-5",
        key: "1gmf2c"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const sS = Vn("ChevronDown", [
    ["path", {
        d: "m6 9 6 6 6-6",
        key: "qrunsl"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const i_ = Vn("ChevronRight", [
    ["path", {
        d: "m9 18 6-6-6-6",
        key: "mthhwq"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const wT = Vn("CircleCheck", [
    ["circle", {
        cx: "12",
        cy: "12",
        r: "10",
        key: "1mglay"
    }],
    ["path", {
        d: "m9 12 2 2 4-4",
        key: "dzmm74"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Zee = Vn("FileKey2", [
    ["path", {
        d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v6",
        key: "rc0qvx"
    }],
    ["path", {
        d: "M14 2v4a2 2 0 0 0 2 2h4",
        key: "tnqrlb"
    }],
    ["circle", {
        cx: "4",
        cy: "16",
        r: "2",
        key: "1ehqvc"
    }],
    ["path", {
        d: "m10 10-4.5 4.5",
        key: "7fwrp6"
    }],
    ["path", {
        d: "m9 11 1 1",
        key: "wa6s5q"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ete = Vn("Info", [
    ["circle", {
        cx: "12",
        cy: "12",
        r: "10",
        key: "1mglay"
    }],
    ["path", {
        d: "M12 16v-4",
        key: "1dtifu"
    }],
    ["path", {
        d: "M12 8h.01",
        key: "e9boi3"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const jT = Vn("Link2", [
    ["path", {
        d: "M9 17H7A5 5 0 0 1 7 7h2",
        key: "8i5ue5"
    }],
    ["path", {
        d: "M15 7h2a5 5 0 1 1 0 10h-2",
        key: "1b9ql8"
    }],
    ["line", {
        x1: "8",
        x2: "16",
        y1: "12",
        y2: "12",
        key: "1jonct"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Pl = Vn("LoaderCircle", [
    ["path", {
        d: "M21 12a9 9 0 1 1-6.219-8.56",
        key: "13zald"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const tte = Vn("PencilLine", [
    ["path", {
        d: "M12 20h9",
        key: "t2du7b"
    }],
    ["path", {
        d: "M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z",
        key: "1ykcvy"
    }],
    ["path", {
        d: "m15 5 3 3",
        key: "1w25hb"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const rte = Vn("Pencil", [
    ["path", {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        key: "1a8usu"
    }],
    ["path", {
        d: "m15 5 4 4",
        key: "1mk7zo"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const a_ = Vn("Plus", [
    ["path", {
        d: "M5 12h14",
        key: "1ays0h"
    }],
    ["path", {
        d: "M12 5v14",
        key: "s699le"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const f6 = Vn("RefreshCw", [
    ["path", {
        d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",
        key: "v9h5vc"
    }],
    ["path", {
        d: "M21 3v5h-5",
        key: "1q7to0"
    }],
    ["path", {
        d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",
        key: "3uifl3"
    }],
    ["path", {
        d: "M8 16H3v5",
        key: "1cv678"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const tp = Vn("RotateCcw", [
    ["path", {
        d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
        key: "1357e3"
    }],
    ["path", {
        d: "M3 3v5h5",
        key: "1xhq8a"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const nte = Vn("Save", [
    ["path", {
        d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
        key: "1c8476"
    }],
    ["path", {
        d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",
        key: "1ydtos"
    }],
    ["path", {
        d: "M7 3v4a1 1 0 0 0 1 1h7",
        key: "t51u73"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ste = Vn("ScrollText", [
    ["path", {
        d: "M15 12h-5",
        key: "r7krc0"
    }],
    ["path", {
        d: "M15 8h-5",
        key: "1khuty"
    }],
    ["path", {
        d: "M19 17V5a2 2 0 0 0-2-2H4",
        key: "zz82l3"
    }],
    ["path", {
        d: "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3",
        key: "1ph1d7"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ite = Vn("Search", [
    ["circle", {
        cx: "11",
        cy: "11",
        r: "8",
        key: "4ej97u"
    }],
    ["path", {
        d: "m21 21-4.3-4.3",
        key: "1qie3q"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ST = Vn("Settings2", [
    ["path", {
        d: "M20 7h-9",
        key: "3s1dr2"
    }],
    ["path", {
        d: "M14 17H5",
        key: "gfn3mx"
    }],
    ["circle", {
        cx: "17",
        cy: "17",
        r: "3",
        key: "18b49y"
    }],
    ["circle", {
        cx: "7",
        cy: "7",
        r: "3",
        key: "dfmy0x"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ate = Vn("ShieldAlert", [
    ["path", {
        d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
        key: "oel41y"
    }],
    ["path", {
        d: "M12 8v4",
        key: "1got3b"
    }],
    ["path", {
        d: "M12 16h.01",
        key: "1drbdi"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const m6 = Vn("SlidersHorizontal", [
    ["line", {
        x1: "21",
        x2: "14",
        y1: "4",
        y2: "4",
        key: "obuewd"
    }],
    ["line", {
        x1: "10",
        x2: "3",
        y1: "4",
        y2: "4",
        key: "1q6298"
    }],
    ["line", {
        x1: "21",
        x2: "12",
        y1: "12",
        y2: "12",
        key: "1iu8h1"
    }],
    ["line", {
        x1: "8",
        x2: "3",
        y1: "12",
        y2: "12",
        key: "ntss68"
    }],
    ["line", {
        x1: "21",
        x2: "16",
        y1: "20",
        y2: "20",
        key: "14d8ph"
    }],
    ["line", {
        x1: "12",
        x2: "3",
        y1: "20",
        y2: "20",
        key: "m0wm8r"
    }],
    ["line", {
        x1: "14",
        x2: "14",
        y1: "2",
        y2: "6",
        key: "14e1ph"
    }],
    ["line", {
        x1: "8",
        x2: "8",
        y1: "10",
        y2: "14",
        key: "1i6ji0"
    }],
    ["line", {
        x1: "16",
        x2: "16",
        y1: "18",
        y2: "22",
        key: "1lctlv"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const pd = Vn("Trash2", [
    ["path", {
        d: "M3 6h18",
        key: "d0wm0j"
    }],
    ["path", {
        d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",
        key: "4alrt4"
    }],
    ["path", {
        d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",
        key: "v07s0e"
    }],
    ["line", {
        x1: "10",
        x2: "10",
        y1: "11",
        y2: "17",
        key: "1uufr5"
    }],
    ["line", {
        x1: "14",
        x2: "14",
        y1: "11",
        y2: "17",
        key: "xtxkd"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const kT = Vn("TriangleAlert", [
    ["path", {
        d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
        key: "wmoenq"
    }],
    ["path", {
        d: "M12 9v4",
        key: "juzpu7"
    }],
    ["path", {
        d: "M12 17h.01",
        key: "p32p05"
    }]
]);
/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const lte = Vn("Workflow", [
        ["rect", {
            width: "8",
            height: "8",
            x: "3",
            y: "3",
            rx: "2",
            key: "by2w9f"
        }],
        ["path", {
            d: "M7 11v4a2 2 0 0 0 2 2h4",
            key: "xkn7yn"
        }],
        ["rect", {
            width: "8",
            height: "8",
            x: "13",
            y: "13",
            rx: "2",
            key: "1cgmvn"
        }]
    ]),
    ote = () => ({
        id: null,
        name: "",
        description: "",
        group_ids: [],
        policy: {
            ...Qr
        },
        account_options: zd(La)
    });

function cte(e) {
    return `${e.account_type} · RPM ${e.max_rpm||"不限"} · TPM ${e.max_tpm||"不限"} · 并发 ${e.max_concurrent||"不限"} · 会话 ${e.max_sessions||"不限"}`
}

