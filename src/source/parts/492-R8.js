function R8(e) {
    var t, r, s;

    function i(a) {
        var o = this;
        if (!(o instanceof i)) return new i(a);
        if (o.constructor = i, a instanceof i) {
            o.s = a.s, o.e = a.e, o.d = (a = a.d) ? a.slice() : a;
            return
        }
        if (typeof a == "number") {
            if (a * 0 !== 0) throw Error(Sd + a);
            if (a > 0) o.s = 1;
            else if (a < 0) a = -a, o.s = -1;
            else {
                o.s = 0, o.e = 0, o.d = [0];
                return
            }
            if (a === ~~a && a < 1e7) {
                o.e = 0, o.d = [a];
                return
            }
            return xR(o, a.toString())
        } else if (typeof a != "string") throw Error(Sd + a);
        if (a.charCodeAt(0) === 45 ? (a = a.slice(1), o.s = -1) : o.s = 1, rue.test(a)) xR(o, a);
        else throw Error(Sd + a)
    }
    if (i.prototype = vt, i.ROUND_UP = 0, i.ROUND_DOWN = 1, i.ROUND_CEIL = 2, i.ROUND_FLOOR = 3, i.ROUND_HALF_UP = 4, i.ROUND_HALF_DOWN = 5, i.ROUND_HALF_EVEN = 6, i.ROUND_HALF_CEIL = 7, i.ROUND_HALF_FLOOR = 8, i.clone = R8, i.config = i.set = nue, e === void 0 && (e = {}), e)
        for (s = ["precision", "rounding", "toExpNeg", "toExpPos", "LN10"], t = 0; t < s.length;) e.hasOwnProperty(r = s[t++]) || (e[r] = this[r]);
    return i.config(e), i
}

