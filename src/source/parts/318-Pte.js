function Pte(e) {
    const t = {
        arrays: {}
    };
    let r, s;
    const i = e.split(`
`);
    for (const a of i) {
        const o = a.trim(),
            u = o.startsWith("#") ? o.replace(/^#+\s*/, "").trim() : o,
            d = u.match(/^name:\s*"?([^"]+)"?\s*$/);
        if (d) {
            t.name = d[1].trim();
            continue
        }
        const h = u.match(/^enable_grease:\s*(true|false)/i);
        if (h) {
            t.enableGrease = h[1].toLowerCase() === "true";
            continue
        }
        const m = u.match(/^Model:\s*(.+)/);
        if (m) {
            r = m[1].trim();
            continue
        }
        const x = u.match(/^Platform:\s*(.+)/);
        if (x) {
            s = x[1].trim();
            continue
        }
        for (const g of Tte) {
            const B = `${g}:`;
            if (!u.startsWith(B)) continue;
            const _ = u.indexOf("["),
                b = u.indexOf("]");
            if (_ === -1 || b === -1 || b < _) break;
            const y = u.slice(_, b + 1);
            try {
                const j = JSON.parse(y);
                Array.isArray(j) && (t.arrays[g] = j)
            } catch {}
            break
        }
    }
    if (r || s) {
        const a = [];
        r && a.push(`Model: ${r}`), s && a.push(`Platform: ${s}`), t.description = a.join(" | ")
    }
    return t
}
const $T = {
    cipher_suites: "[]",
    curves: "[]",
    point_formats: "[]",
    signature_algorithms: "[]",
    alpn_protocols: "[]",
    supported_versions: "[]",
    key_share_groups: "[]",
    psk_modes: "[]",
    extensions: "[]"
};

