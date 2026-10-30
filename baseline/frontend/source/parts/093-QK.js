function QK() {
    const [e, t] = p.useState(!1), [r, s] = p.useState(!1), [i, a] = p.useState("a");
    return n.jsxs("div", {
        className: "p-8 space-y-8 max-w-4xl",
        children: [n.jsx("h1", {
            className: "font-serif text-4xl",
            children: "UI Kit"
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Buttons"
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsx(F, {
                    children: "Default"
                }), n.jsx(F, {
                    variant: "primary",
                    children: "Primary"
                }), n.jsx(F, {
                    variant: "ghost",
                    children: "Ghost"
                }), n.jsx(F, {
                    variant: "danger",
                    children: "Danger"
                }), n.jsx(F, {
                    disabled: !0,
                    children: "Disabled"
                })]
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Form controls"
            }), n.jsxs("div", {
                className: "flex gap-4 items-center",
                children: [n.jsx(bt, {
                    label: "勾选"
                }), n.jsx(iA, {
                    name: "r",
                    label: "Radio A"
                }), n.jsx(iA, {
                    name: "r",
                    label: "Radio B",
                    defaultChecked: !0
                }), n.jsx(bi, {
                    label: "开关"
                })]
            }), n.jsx(_r, {
                options: [{
                    value: "a",
                    label: "A"
                }, {
                    value: "b",
                    label: "B"
                }, {
                    value: "c",
                    label: "C"
                }],
                value: i,
                onChange: a
            }), n.jsxs("div", {
                className: "grid grid-cols-2 gap-3 max-w-lg",
                children: [n.jsx(te, {
                    label: "Input",
                    children: n.jsx(ge, {
                        placeholder: "hello"
                    })
                }), n.jsx(te, {
                    label: "Select",
                    children: n.jsxs(nt, {
                        defaultValue: "1",
                        children: [n.jsx("option", {
                            value: "1",
                            children: "One"
                        }), n.jsx("option", {
                            value: "2",
                            children: "Two"
                        })]
                    })
                })]
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Pill / Chip"
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsx(he, {
                    tone: "ok",
                    children: "ok"
                }), n.jsx(he, {
                    tone: "warn",
                    children: "warn"
                }), n.jsx(he, {
                    tone: "err",
                    children: "err"
                }), n.jsx(he, {
                    tone: "info",
                    children: "info"
                }), n.jsx(he, {
                    tone: "mute",
                    children: "mute"
                }), n.jsx(tj, {
                    children: "chip"
                })]
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "StatGrid"
            }), n.jsx(qn, {
                items: [{
                    label: "账号",
                    value: "12"
                }, {
                    label: "QPS",
                    value: "38.4"
                }, {
                    label: "可用",
                    value: "98.7%",
                    tone: "ok"
                }, {
                    label: "错误",
                    value: "0.3%",
                    tone: "err"
                }]
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Charts"
            }), n.jsx(O9, {
                points: [1, 3, 2, 5, 4, 7, 6, 9]
            }), n.jsx(A9, {
                points: [2, 4, 6, 3, 5, 8, 7, 9],
                color: "var(--info)"
            }), n.jsx(h4, {
                labels: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
                series: [{
                    label: "opus",
                    color: "var(--ink)",
                    values: [5, 7, 8, 6, 9, 4, 10]
                }, {
                    label: "sonnet",
                    color: "var(--info)",
                    values: [3, 4, 6, 5, 7, 3, 6]
                }, {
                    label: "haiku",
                    color: "var(--ink-3)",
                    values: [2, 1, 3, 2, 2, 1, 2]
                }]
            }), n.jsx(I9, {
                series: [{
                    label: "p50",
                    color: "var(--ok)",
                    points: [100, 110, 90, 120, 115, 108]
                }, {
                    label: "p99",
                    color: "var(--accent)",
                    points: [220, 300, 250, 340, 400, 310]
                }]
            }), n.jsx("div", {
                style: {
                    height: 220
                },
                children: n.jsx(xf, {
                    xLabels: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
                    series: [{
                        label: "opus",
                        color: "var(--ink)",
                        points: [5, 7, 8, 6, 9, 4, 10]
                    }, {
                        label: "sonnet",
                        color: "var(--info)",
                        points: [3, 4, 6, 5, 7, 3, 6]
                    }, {
                        label: "haiku",
                        color: "var(--ink-3)",
                        points: [2, 1, 3, 2, 2, 1, 2]
                    }]
                })
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Overlays"
            }), n.jsx(F, {
                onClick: () => t(!0),
                children: "Open Drawer"
            }), n.jsx(F, {
                onClick: () => s(!0),
                children: "Open Modal"
            }), n.jsx(Ck, {
                content: "hello tip",
                children: n.jsx(F, {
                    variant: "ghost",
                    children: "hover me"
                })
            }), n.jsx(bd, {
                open: e,
                title: "Drawer",
                onClose: () => t(!1),
                children: "Drawer body."
            }), n.jsx(ir, {
                open: r,
                title: "Modal",
                onClose: () => s(!1),
                children: "Modal body."
            })]
        }), n.jsxs("section", {
            className: "space-y-3",
            children: [n.jsx("h2", {
                className: "font-serif text-2xl",
                children: "Table"
            }), n.jsxs(Ga, {
                children: [n.jsx(ge, {
                    placeholder: "搜索..."
                }), n.jsx(F, {
                    variant: "primary",
                    children: "查询"
                })]
            }), n.jsx("div", {
                className: "bg-card border border-border",
                children: n.jsx(Sr, {
                    rows: [{
                        id: 1,
                        name: "a",
                        v: 10
                    }, {
                        id: 2,
                        name: "b",
                        v: 20
                    }],
                    columns: [{
                        key: "name",
                        header: "Name",
                        render: o => o.name
                    }, {
                        key: "v",
                        header: "Value",
                        render: o => n.jsx("span", {
                            className: "font-mono",
                            children: o.v
                        })
                    }]
                })
            })]
        })]
    })
}

function Ok({
    report: e
}) {
    return e != null && e.report_generated_at ? n.jsxs("p", {
        role: "status",
        className: "text-xs text-[var(--ink-3)]",
        children: ["统计更新于 ", new Date(e.report_generated_at).toLocaleString(), e.report_stale ? " · 正在显示上次统计，可稍后刷新" : ""]
    }) : null
}

function aj(e, t = 2) {
    return `$${e.toFixed(t)}`
}

function ZK(e) {
    if (!e) return null;
    const t = new Date(e).getTime() - Date.now();
    return Math.floor(t / (24 * 3600 * 1e3))
}

function eW(e) {
    return e ? new Date(e).toLocaleDateString("zh-CN") : "—"
}
const E4 = {
        "5h": "5 小时",
        "1d": "24 小时",
        "7d": "7 天",
        "30d": "30 天"
    },
    tW = {
        "5h": 5 * 3600 * 1e3,
        "1d": 24 * 3600 * 1e3,
        "7d": 168 * 3600 * 1e3,
        "30d": 720 * 3600 * 1e3
    };

