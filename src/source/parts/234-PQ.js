function PQ(e, t, r) {
    let s = [],
        i = e.map((d, h) => xx(e, h, t)).reduce((d, h) => d + h),
        a = 0,
        o = 0,
        u = 0;
    for (; u < i;) {
        if (i - u < r) {
            s.push(i - u);
            break
        }
        a += r;
        let d = xx(e, o, t);
        a > d && (a -= d, o++);
        let h = e[o].getWidth(a - 1) === 2;
        h && a--;
        let m = h ? r - 1 : r;
        s.push(m), u += m
    }
    return s
}

function xx(e, t, r) {
    if (t === e.length - 1) return e[t].getTrimmedLength();
    let s = !e[t].hasContent(r - 1) && e[t].getWidth(r - 1) === 1,
        i = e[t + 1].getWidth(0) === 2;
    return s && i ? r - 1 : r
}
