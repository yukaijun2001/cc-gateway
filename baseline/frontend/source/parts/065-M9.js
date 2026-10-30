function M9(e) {
    const t = Math.abs(e);
    if (t >= 1e6) {
        const r = e / 1e6;
        return `${(Math.round(r*10)/10).toString().replace(/\.0$/,"")}M`
    }
    if (t >= 1e3) {
        const r = e / 1e3;
        return `${(Math.round(r*10)/10).toString().replace(/\.0$/,"")}k`
    }
    return String(Math.round(e))
}

