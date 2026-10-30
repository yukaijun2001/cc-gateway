function P0(e, t) {
    let r = e.toString(16),
        s = r.length < 2 ? "0" + r : r;
    switch (t) {
        case 4:
            return r[0];
        case 8:
            return s;
        case 12:
            return (s + s).slice(0, 3);
        default:
            return s + s
    }
}

function QQ(e, t = 16) {
    let [r, s, i] = e;
    return `rgb:${P0(r,t)}/${P0(s,t)}/${P0(i,t)}`
}
var ZQ = {
        "(": 0,
        ")": 1,
        "*": 2,
        "+": 3,
        "-": 1,
        ".": 2
    },
    iu = 131072,
    Q3 = 10;

