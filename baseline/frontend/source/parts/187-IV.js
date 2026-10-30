function IV(e) {
    let t = 0,
        r = 0,
        s = 0,
        i = 0;
    for (const a of e) a.is_default && i++, a.source === "imported" ? t++ : a.source === "manual" ? r++ : a.source === "cloned" && s++;
    return {
        total: e.length,
        default: i,
        imported: t,
        manual: r,
        cloned: s
    }
}

