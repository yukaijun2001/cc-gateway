async function g4() {
    try {
        const e = await fetch("/api/public/console-identifier", {
            credentials: "same-origin"
        });
        if (!e.ok) return "";
        const t = await e.json();
        return typeof t.value == "string" ? t.value : ""
    } catch {
        return ""
    }
}

