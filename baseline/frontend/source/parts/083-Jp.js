function Jp(e = new Date) {
    const t = new Date(e.getTime() + cf),
        r = t.getUTCFullYear(),
        s = t.getUTCMonth(),
        i = t.getUTCDate(),
        a = t.getUTCHours(),
        o = Date.UTC(r, s, i, 0, 0, 0) - cf,
        u = Date.UTC(r, s, i, a + 1, 0, 0) - cf;
    return {
        start: zB(new Date(o)),
        end: zB(new Date(u))
    }
}

