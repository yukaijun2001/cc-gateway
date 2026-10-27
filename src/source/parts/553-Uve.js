function Uve(e, t, r) {
    var s = r === "width",
        {
            x: i,
            y: a,
            width: o,
            height: u
        } = e;
    return t === 1 ? {
        start: s ? i : a,
        end: s ? i + o : a + u
    } : {
        start: s ? i + o : a + u,
        end: s ? i : a
    }
}

function Px(e, t, r, s, i) {
    if (e * t < e * s || e * t > e * i) return !1;
    var a = r();
    return e * (t - e * a / 2 - s) >= 0 && e * (t + e * a / 2 - i) <= 0
}

function zve(e, t) {
    return hz(e, t + 1)
}

