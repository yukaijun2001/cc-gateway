function LV(e) {
    switch (e) {
        case "max":
            return "var(--accent)";
        case "team":
            return "var(--ok)";
        case "enterprise":
            return "var(--ink)";
        case "pro":
        default:
            return "var(--info)"
    }
}

