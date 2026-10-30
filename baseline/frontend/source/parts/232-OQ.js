function OQ(e, t, r, s, i, a) {
    let o = [];
    for (let u = 0; u < e.length - 1; u++) {
        let d = u,
            h = e.get(++d);
        if (!h.isWrapped) continue;
        let m = [e.get(u)];
        for (; d < e.length && h.isWrapped;) m.push(h), h = e.get(++d);
        if (!a && s >= u && s < d) {
            u += m.length - 1;
            continue
        }
        let x = 0,
            g = xx(m, x, t),
            B = 1,
            _ = 0;
        for (; B < m.length;) {
            let y = xx(m, B, t),
                j = y - _,
                k = r - g,
                D = Math.min(j, k);
            m[x].copyCellsFrom(m[B], _, g, D, !1), g += D, g === r && (x++, g = 0), _ += D, _ === y && (B++, _ = 0), g === 0 && x !== 0 && m[x - 1].getWidth(r - 1) === 2 && (m[x].copyCellsFrom(m[x - 1], r - 1, g++, 1, !1), m[x - 1].setCell(r - 1, i))
        }
        m[x].replaceCells(g, r, i);
        let b = 0;
        for (let y = m.length - 1; y > 0 && (y > x || m[y].getTrimmedLength() === 0); y--) b++;
        b > 0 && (o.push(u + m.length - b), o.push(b)), u += m.length - 1
    }
    return o
}

