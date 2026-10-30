function VK(e) {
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
const YK = "w-full px-3.5 py-2.5 border-2 border-[var(--color-gray-5)] rounded-xl text-[14px] outline-none transition-all bg-background focus:border-[var(--primary)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_25%,transparent)] placeholder:text-[var(--color-gray-4)]";

