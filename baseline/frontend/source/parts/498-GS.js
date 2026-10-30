function GS(e, t, r) {
    if (t = +t, e = +e, r = +r, !(r > 0)) return [];
    if (e === t) return [e];
    const s = t < e,
        [i, a, o] = s ? L_(t, e, r) : L_(e, t, r);
    if (!(a >= i)) return [];
    const u = a - i + 1,
        d = new Array(u);
    if (s)
        if (o < 0)
            for (let h = 0; h < u; ++h) d[h] = (a - h) / -o;
        else
            for (let h = 0; h < u; ++h) d[h] = (a - h) * o;
    else if (o < 0)
        for (let h = 0; h < u; ++h) d[h] = (i + h) / -o;
    else
        for (let h = 0; h < u; ++h) d[h] = (i + h) * o;
    return d
}

function qS(e, t, r) {
    return t = +t, e = +e, r = +r, L_(e, t, r)[2]
}

function KS(e, t, r) {
    t = +t, e = +e, r = +r;
    const s = t < e,
        i = s ? qS(t, e, r) : qS(e, t, r);
    return (s ? -1 : 1) * (i < 0 ? 1 / -i : i)
}

function jR(e, t) {
    let r;
    for (const s of e) s != null && (r < s || r === void 0 && s >= s) && (r = s);
    return r
}

function SR(e, t) {
    let r;
    for (const s of e) s != null && (r > s || r === void 0 && s >= s) && (r = s);
    return r
}

