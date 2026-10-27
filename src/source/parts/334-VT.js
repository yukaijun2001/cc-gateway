function VT(e) {
    switch (e) {
        case "active":
            return "ok";
        case "paused":
            return "warn";
        case "ended":
            return "mute";
        default:
            return "mute"
    }
}

