function aH(e, t, r, s) {
    var i = KS(e, t, r),
        a;
    switch (s = Ox(s ?? ",f"), s.type) {
        case "s": {
            var o = Math.max(Math.abs(e), Math.abs(t));
            return s.precision == null && !isNaN(a = hde(i, o)) && (s.precision = a), iH(s, o)
        }
        case "":
        case "e":
        case "g":
        case "p":
        case "r": {
            s.precision == null && !isNaN(a = fde(i, Math.max(Math.abs(e), Math.abs(t)))) && (s.precision = a - (s.type === "e"));
            break
        }
        case "f":
        case "%": {
            s.precision == null && !isNaN(a = dde(i)) && (s.precision = a - (s.type === "%") * 2);
            break
        }
    }
    return GN(s)
}

