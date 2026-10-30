function O4(e) {
    return e.stream_terminal_state === "client_cancelled" ? n.jsx(he, {
        tone: "warn",
        children: "客户端取消"
    }) : e.stream_terminal_state && fW.has(e.stream_terminal_state) || e.stream_terminal_state === "incomplete" && e.stream_error_code ? n.jsx(he, {
        tone: "err",
        children: "流失败"
    }) : e.block_reason ? n.jsx(he, {
        tone: "warn",
        children: e.block_reason
    }) : e.response_status ? n.jsx(he, {
        tone: e.response_status < 300 ? "ok" : "err",
        children: e.response_status
    }) : n.jsx(he, {
        tone: "err",
        children: "日志丢失"
    })
}

function mW(e) {
    return e ? e === "gw" ? "网关" : "上游" : "-"
}

