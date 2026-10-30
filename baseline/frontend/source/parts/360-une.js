function une(e) {
    return e.enabled ? e.data_status !== "ok" ? n.jsx(he, {
        tone: "warn",
        children: e.data_status === "unavailable" ? "指标不可用" : "尚未评估"
    }) : e.current_state === "firing" ? n.jsx(he, {
        tone: "err",
        children: "告警中"
    }) : e.current_state === "pending" ? n.jsx(he, {
        tone: "warn",
        children: "等待触发"
    }) : n.jsx(he, {
        tone: "ok",
        children: "正常"
    }) : n.jsx(he, {
        tone: "mute",
        children: "已停用"
    })
}

