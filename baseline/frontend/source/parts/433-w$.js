function w$(e) {
    const t = Object.keys(e),
        r = {};
    for (let a = 0; a < t.length; a++) {
        const o = t[a];
        typeof e[o] == "function" && (r[o] = e[o])
    }
    const s = Object.keys(r);
    let i;
    try {
        rae(r)
    } catch (a) {
        i = a
    }
    return function(o = {}, u) {
        if (i) throw i;
        let d = !1;
        const h = {};
        for (let m = 0; m < s.length; m++) {
            const x = s[m],
                g = r[x],
                B = o[x],
                _ = g(B, u);
            if (typeof _ > "u") throw u && u.type, new Error(Bi(14));
            h[x] = _, d = d || _ !== B
        }
        return d = d || s.length !== Object.keys(o).length, d ? h : o
    }
}

function p_(...e) {
    return e.length === 0 ? t => t : e.length === 1 ? e[0] : e.reduce((t, r) => (...s) => t(r(...s)))
}

