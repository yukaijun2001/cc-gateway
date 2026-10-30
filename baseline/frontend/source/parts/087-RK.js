function RK(e) {
    if (e.block_reason) return {
        text: e.block_reason,
        tone: e.block_source === "gw" ? "warn" : "err"
    };
    const t = e.response_status ?? 0;
    return t >= 200 && t < 300 ? {
        text: String(t),
        tone: "ok"
    } : t >= 400 && t < 500 ? {
        text: String(t),
        tone: "warn"
    } : t >= 500 ? {
        text: String(t),
        tone: "err"
    } : {
        text: "—",
        tone: "mute"
    }
}

