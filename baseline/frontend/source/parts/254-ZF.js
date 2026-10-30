function ZF(e) {
    const t = [],
        r = [];
    return e.split(/\r?\n/).forEach((i, a) => {
        const o = i.trim();
        if (!o) return;
        const u = PZ.exec(o);
        if (!u || u.index + u[0].length !== o.length) {
            r.push(a + 1);
            return
        }
        const d = o.slice(0, u.index).replace(/[\s,，|｜;；:\t]+$/g, "").trim();
        if (d.length > 64) {
            r.push(a + 1);
            return
        }
        t.push({
            name: d || `oat-${String(t.length+1).padStart(3,"0")}`,
            accessToken: u[0]
        })
    }), {
        entries: t,
        invalidLines: r
    }
}

function s_(e = new Date) {
    const t = new Date(e);
    t.setFullYear(t.getFullYear() + 1);
    const r = s => String(s).padStart(2, "0");
    return `${t.getFullYear()}-${r(t.getMonth()+1)}-${r(t.getDate())}T${r(t.getHours())}:${r(t.getMinutes())}`
}

