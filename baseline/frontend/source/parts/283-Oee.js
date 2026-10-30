function Oee({
    run: e,
    onClose: t
}) {
    const r = (e == null ? void 0 : e.status) === "queued" || (e == null ? void 0 : e.status) === "running",
        s = ((e == null ? void 0 : e.success_count) ?? 0) + ((e == null ? void 0 : e.failed_count) ?? 0) + ((e == null ? void 0 : e.skipped_count) ?? 0);
    return n.jsx(ir, {
        open: e !== null,
        title: "批量 Refresh 进度",
        onClose: t,
        footer: n.jsx(F, {
            variant: "default",
            onClick: t,
            children: r ? "后台继续" : "关闭"
        }),
        children: e && n.jsxs("div", {
            className: "space-y-3 text-[12px]",
            children: [e.force_refresh && n.jsx(he, {
                tone: "warn",
                children: "强制刷新"
            }), n.jsxs("div", {
                className: "font-mono text-[var(--ink-2)]",
                children: [s, "/", e.total_count, " · 成功 ", e.success_count, " · 失败 ", e.failed_count, " · 跳过 ", e.skipped_count, r ? ` · 运行中 ${e.running_count}` : ""]
            }), n.jsx("div", {
                className: "h-2 rounded bg-[var(--mute-bg)] overflow-hidden",
                children: n.jsx("div", {
                    className: "h-full bg-[var(--ok)] transition-all",
                    style: {
                        width: `${e.total_count>0?Math.round(s/e.total_count*100):100}%`
                    }
                })
            }), n.jsx("div", {
                className: "max-h-[300px] overflow-auto border border-[var(--rule)] rounded divide-y divide-[var(--rule)]",
                children: e.items.map(i => n.jsxs("div", {
                    className: "flex items-start justify-between gap-3 px-3 py-2",
                    children: [n.jsxs("div", {
                        className: "min-w-0",
                        children: [n.jsx("div", {
                            className: "truncate text-[var(--ink)]",
                            children: i.account_name ?? i.account_id
                        }), i.error && n.jsx("div", {
                            className: "text-[var(--err)] mt-0.5 break-all",
                            children: i.error
                        })]
                    }), n.jsx(he, {
                        tone: i.status === "success" ? "ok" : i.status.includes("failed") ? "err" : i.status.startsWith("skipped") ? "mute" : "warn",
                        children: i.status
                    })]
                }, i.account_id))
            })]
        })
    })
}

