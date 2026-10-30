function QF(e) {
    const t = [],
        r = [];
    return e.split(/\r?\n/).forEach((s, i) => {
        const a = s.trim();
        if (!a) return;
        const o = AZ.exec(a),
            u = o ? a.slice(0, o.index).replace(/[\s,，|｜;；:\t]+$/g, "").trim() : "";
        if (!o || o.index + o[0].length !== a.length || o[0].length > 32768 || u.length > 64) {
            r.push(i + 1);
            return
        }
        t.push({
            name: u || `si-${String(t.length+1).padStart(3,"0")}`,
            accessToken: o[0]
        })
    }), {
        entries: t,
        invalidLines: r
    }
}

