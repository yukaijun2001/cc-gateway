function MN(e) {
    if (e != null) {
        var t = e.ticks,
            r = e.bandwidth,
            s = e.range(),
            i = [Math.min(...s), Math.max(...s)];
        return {
            domain: () => e.domain(),
            range: (function(a) {
                function o() {
                    return a.apply(this, arguments)
                }
                return o.toString = function() {
                    return a.toString()
                }, o
            })(() => i),
            rangeMin: () => i[0],
            rangeMax: () => i[1],
            isInRange(a) {
                var o = i[0],
                    u = i[1];
                return o <= u ? a >= o && a <= u : a >= u && a <= o
            },
            bandwidth: r ? () => r.call(e) : void 0,
            ticks: t ? a => t.call(e, a) : void 0,
            map: (a, o) => {
                var u = e(a);
                if (u != null) {
                    if (e.bandwidth && o !== null && o !== void 0 && o.position) {
                        var d = e.bandwidth();
                        switch (o.position) {
                            case "middle":
                                u += d / 2;
                                break;
                            case "end":
                                u += d;
                                break
                        }
                    }
                    return u
                }
            }
        }
    }
}
var fue = (e, t) => {
    if (t != null) switch (e) {
        case "linear": {
            if (!po(t)) {
                for (var r, s, i = 0; i < t.length; i++) {
                    var a = t[i];
                    Jr(a) && ((r === void 0 || a < r) && (r = a), (s === void 0 || a > s) && (s = a))
                }
                return r !== void 0 && s !== void 0 ? [r, s] : void 0
            }
            return t
        }
        default:
            return t
    }
};

function wu(e, t) {
    return e == null || t == null ? NaN : e < t ? -1 : e > t ? 1 : e >= t ? 0 : NaN
}

function mue(e, t) {
    return e == null || t == null ? NaN : t < e ? -1 : t > e ? 1 : t >= e ? 0 : NaN
}

