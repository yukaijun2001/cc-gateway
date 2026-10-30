function X3(e) {
    if (!e) return;
    let t = e.toLowerCase();
    if (t.indexOf("rgb:") === 0) {
        t = t.slice(4);
        let r = YQ.exec(t);
        if (r) {
            let s = r[1] ? 15 : r[4] ? 255 : r[7] ? 4095 : 65535;
            return [Math.round(parseInt(r[1] || r[4] || r[7] || r[10], 16) / s * 255), Math.round(parseInt(r[2] || r[5] || r[8] || r[11], 16) / s * 255), Math.round(parseInt(r[3] || r[6] || r[9] || r[12], 16) / s * 255)]
        }
    } else if (t.indexOf("#") === 0 && (t = t.slice(1), XQ.exec(t) && [3, 6, 9, 12].includes(t.length))) {
        let r = t.length / 3,
            s = [0, 0, 0];
        for (let i = 0; i < 3; ++i) {
            let a = parseInt(t.slice(r * i, r * i + r), 16);
            s[i] = r === 1 ? a << 4 : r === 2 ? a : r === 3 ? a >> 4 : a >> 8
        }
        return s
    }
}

