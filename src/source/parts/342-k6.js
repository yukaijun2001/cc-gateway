function k6(e) {
    if (e == null || e === "") return "";
    if (typeof e == "string") try {
        return JSON.stringify(JSON.parse(e), null, 2)
    } catch {
        return e
    }
    try {
        return JSON.stringify(e, null, 2)
    } catch {
        return String(e)
    }
}
const vre = new Set(["failed", "upstream_error", "adapter_error"]);

function tP(e) {
    return e.stream_terminal_state === "client_cancelled" ? n.jsx(he, {
        tone: "warn",
        children: "客户端取消"
    }) : e.stream_terminal_state && vre.has(e.stream_terminal_state) || e.stream_terminal_state === "incomplete" && e.stream_error_code ? n.jsx(he, {
        tone: "err",
        children: "流失败"
    }) : Bre(e.response_status)
}

