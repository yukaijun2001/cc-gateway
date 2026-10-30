function AQ(e, t) {
    let r = [],
        s = 0,
        i = t[s],
        a = 0;
    for (let o = 0; o < e.length; o++)
        if (i === o) {
            let u = t[++s];
            e.onDeleteEmitter.fire({
                index: o - a,
                amount: u
            }), o += u - 1, a += u, i = t[++s]
        } else r.push(o);
    return {
        layout: r,
        countRemoved: a
    }
}

function TQ(e, t) {
    let r = [];
    for (let s = 0; s < t.length; s++) r.push(e.get(t[s]));
    for (let s = 0; s < r.length; s++) e.set(s, r[s]);
    e.length = t.length
}

