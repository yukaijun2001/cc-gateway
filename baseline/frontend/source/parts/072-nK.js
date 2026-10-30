function nK() {
    const {
        user: e,
        logout: t
    } = Or(), r = ai(), {
        viewAs: s,
        setViewAs: i,
        sidebarOpen: a,
        toggleSidebar: o,
        setSidebarOpen: u
    } = m9(), d = yl(e), h = Bk(), m = tK(e, s, {
        openaiFeaturesEnabled: h
    }), x = d && !si(e) && s === "admin", [g, B] = p.useState("");
    p.useEffect(() => {
        let b = !0;
        B("");
        const y = () => {
            x && Q("/admin/settings/console-identifier").then(j => {
                b && B(j.value)
            }).catch(() => {})
        };
        return y(), window.addEventListener("console-identifier-updated", y), () => {
            b = !1, window.removeEventListener("console-identifier-updated", y)
        }
    }, [x, e == null ? void 0 : e.id]);
    const _ = () => u(!1);
    return n.jsxs("div", {
        className: "flex h-screen overflow-hidden bg-background text-foreground",
        children: [n.jsxs("div", {
            className: "md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-card border-b border-border",
            children: [n.jsx("button", {
                onClick: o,
                className: "w-6 h-6 text-[18px]",
                children: "☰"
            }), n.jsx("span", {
                className: "text-[14px] font-semibold",
                children: "Claude Gateway"
            }), n.jsx("div", {
                className: "w-6"
            })]
        }), a && n.jsx("div", {
            className: "fixed inset-0 bg-[var(--scrim)] z-30 md:hidden",
            onClick: _
        }), n.jsxs("aside", {
            className: `${a?"translate-x-0":"-translate-x-full"} md:translate-x-0 md:relative fixed inset-y-0 left-0 z-40 w-[220px] transition-transform duration-200 bg-card border-r border-border flex flex-col shrink-0`,
            children: [n.jsxs("div", {
                className: "px-5 pt-5 pb-3",
                children: [n.jsx("div", {
                    className: "text-[15px] font-semibold tracking-tight",
                    children: "Claude Gateway"
                }), x && g && n.jsx("div", {
                    className: "text-[13px] font-medium mt-1 break-all",
                    children: g
                }), n.jsx("div", {
                    className: "text-[11px] text-muted-foreground mt-1",
                    children: rK(e, s)
                })]
            }), d && !si(e) && n.jsx("div", {
                className: "px-5 pb-3",
                children: n.jsx(_r, {
                    value: s,
                    options: [{
                        value: "user",
                        label: "用户视角"
                    }, {
                        value: "admin",
                        label: "管理视角"
                    }],
                    onChange: b => i(b)
                })
            }), n.jsx("nav", {
                className: "flex-1 overflow-y-auto pb-4",
                children: m.map(b => n.jsxs("div", {
                    className: "mb-1",
                    children: [n.jsx("div", {
                        className: "px-5 pt-3 pb-1 text-[10px] text-muted-foreground uppercase tracking-[0.14em] font-medium",
                        children: b.title
                    }), b.items.map(y => n.jsx(t4, {
                        to: y.path,
                        end: y.path === "/" || y.path === "/admin",
                        onClick: _,
                        className: ({
                            isActive: j
                        }) => `block px-5 py-1.5 text-[13px] border-l-[2.5px] transition-colors ${j?"border-primary bg-secondary text-primary font-medium":"border-transparent text-muted-foreground hover:text-foreground"}`,
                        children: y.label
                    }, y.path))]
                }, b.title))
            }), n.jsxs("div", {
                className: "px-5 py-4 border-t border-border",
                children: [n.jsx("div", {
                    className: "text-[13px] font-medium truncate",
                    children: e == null ? void 0 : e.username
                }), n.jsx("div", {
                    className: "text-[11px] text-muted-foreground truncate",
                    children: e == null ? void 0 : e.email
                }), n.jsxs("div", {
                    className: "flex items-center gap-3 mt-2",
                    children: [n.jsx("button", {
                        onClick: async () => {
                            await t(), r("/auth")
                        },
                        className: "text-[12px] text-muted-foreground hover:text-destructive",
                        children: "退出"
                    }), n.jsx(bk, {}), n.jsx(G9, {})]
                })]
            })]
        }), n.jsx("main", {
            className: "min-w-0 flex-1 overflow-auto p-4 pt-16 sm:p-7 md:pt-7",
            children: n.jsx(mc, {})
        })]
    })
}
const x4 = "Claude";

function sK(e) {
    return (typeof e == "string" ? e.trim() : "") || x4
}

function iK(e) {
    const t = sK(e);
    return typeof document < "u" && (document.title = t), t
}
