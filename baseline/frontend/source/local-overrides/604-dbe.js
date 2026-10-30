function dbe() {
    const [e, t] = p.useState("loading"), [r, s] = p.useState(null), i = p.useRef(null), a = p.useCallback(async () => {
        try {
            const result = await Q("/admin/kibana/session", {
                method: "POST"
            });
            if (!result || result.ok === false || result.status === "not_configured") {
                throw new Error((result == null ? void 0 : result.message) || "无法建立 Kibana 会话")
            }
            return !0
        } catch (d) {
            return s(d instanceof Error ? d.message : "无法建立 Kibana 会话"), !1
        }
    }, []), o = p.useCallback(() => {
        i.current !== null && clearInterval(i.current), i.current = setInterval(async () => {
            await a() || console.warn("[AdminKibanaPage] Kibana session renew failed, will retry on next interval.")
        }, ube)
    }, [a]), u = p.useCallback(async () => {
        t("loading"), s(null), await a() ? (t("ready"), o()) : t("error")
    }, [a, o]);
    return p.useEffect(() => (u(), () => {
        i.current !== null && (clearInterval(i.current), i.current = null)
    }), [u]), n.jsxs("div", {
        className: "flex flex-col -mx-4 -mb-4 sm:-mx-7 sm:-mb-7 -mt-16 md:-mt-7",
        style: {
            height: "100vh"
        },
        children: [e === "loading" && n.jsxs("div", {
            className: "flex flex-col items-center justify-center flex-1 gap-3",
            children: [n.jsx("div", {
                className: "w-5 h-5 border-2 border-[var(--ink-3)] border-t-[var(--ink)] rounded-full animate-spin"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--ink-3)]",
                children: "正在建立 Kibana 会话…"
            })]
        }), e === "error" && n.jsx("div", {
            className: "flex flex-col items-center justify-center flex-1 gap-4",
            children: n.jsxs("div", {
                className: "max-w-sm w-full border border-[var(--err)] rounded p-5 space-y-3",
                children: [n.jsx("p", {
                    className: "text-[13px] font-medium text-[var(--err)]",
                    children: "Kibana 会话建立失败"
                }), r && n.jsx("p", {
                    className: "text-[12px] text-[var(--ink-3)] break-words",
                    children: r
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: () => void u(),
                    children: "重试"
                })]
            })
        }), e === "ready" && n.jsx("iframe", {
            src: "/admin/kibana/",
            title: "Kibana",
            className: "flex-1 w-full border-0",
            allow: "fullscreen"
        })]
    })
}

