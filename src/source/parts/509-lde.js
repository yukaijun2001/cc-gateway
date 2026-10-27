function lde(e) {
    e: for (var t = e.length, r = 1, s = -1, i; r < t; ++r) switch (e[r]) {
        case ".":
            s = i = r;
            break;
        case "0":
            s === 0 && (s = r), i = r;
            break;
        default:
            if (!+e[r]) break e;
            s > 0 && (s = 0);
            break
    }
    return s > 0 ? e.slice(0, s) + e.slice(i + 1) : e
}
var U_;

function ode(e, t) {
    var r = H_(e, t);
    if (!r) return U_ = void 0, e.toPrecision(t);
    var s = r[0],
        i = r[1],
        a = i - (U_ = Math.max(-8, Math.min(8, Math.floor(i / 3))) * 3) + 1,
        o = s.length;
    return a === o ? s : a > o ? s + new Array(a - o + 1).join("0") : a > 0 ? s.slice(0, a) + "." + s.slice(a) : "0." + new Array(1 - a).join("0") + H_(e, Math.max(0, t + a - 1))[0]
}

function RR(e, t) {
    var r = H_(e, t);
    if (!r) return e + "";
    var s = r[0],
        i = r[1];
    return i < 0 ? "0." + new Array(-i).join("0") + s : s.length > i + 1 ? s.slice(0, i + 1) + "." + s.slice(i + 1) : s + new Array(i - s.length + 2).join("0")
}
const IR = {
    "%": (e, t) => (e * 100).toFixed(t),
    b: e => Math.round(e).toString(2),
    c: e => e + "",
    d: nde,
    e: (e, t) => e.toExponential(t),
    f: (e, t) => e.toFixed(t),
    g: (e, t) => e.toPrecision(t),
    o: e => Math.round(e).toString(8),
    p: (e, t) => RR(e * 100, t),
    r: RR,
    s: ode,
    X: e => Math.round(e).toString(16).toUpperCase(),
    x: e => Math.round(e).toString(16)
};

function FR(e) {
    return e
}
var $R = Array.prototype.map,
    HR = ["y", "z", "a", "f", "p", "n", "µ", "m", "", "k", "M", "G", "T", "P", "E", "Z", "Y"];

