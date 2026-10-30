function xR(e, t) {
    var r, s, i;
    for ((r = t.indexOf(".")) > -1 && (t = t.replace(".", "")), (s = t.search(/e/i)) > 0 ? (r < 0 && (r = s), r += +t.slice(s + 1), t = t.substring(0, s)) : r < 0 && (r = t.length), s = 0; t.charCodeAt(s) === 48;) ++s;
    for (i = t.length; t.charCodeAt(i - 1) === 48;) --i;
    if (t = t.slice(s, i), t) {
        if (i -= s, r = r - s - 1, e.e = $f(r / Rn), e.d = [], s = (r + 1) % Rn, r < 0 && (s += Rn), s < i) {
            for (s && e.d.push(+t.slice(0, s)), i -= Rn; s < i;) e.d.push(+t.slice(s, s += Rn));
            t = t.slice(s), s = Rn - t.length
        } else s -= i;
        for (; s--;) t += "0";
        if (e.d.push(+t), zn && (e.e > P_ || e.e < -P_)) throw Error(jN + r)
    } else e.s = 0, e.e = 0, e.d = [0];
    return e
}

