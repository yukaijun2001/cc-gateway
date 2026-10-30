function Kue(e, t) {
    var r = t ? t.length : 0,
        s = e ? Math.min(r, e.length) : 0,
        i = new Array(s),
        a = new Array(r),
        o;
    for (o = 0; o < s; ++o) i[o] = Uf(e[o], t[o]);
    for (; o < r; ++o) a[o] = t[o];
    return function(u) {
        for (o = 0; o < s; ++o) a[o] = i[o](u);
        return a
    }
}

function Wue(e, t) {
    var r = new Date;
    return e = +e, t = +t,
        function(s) {
            return r.setTime(e * (1 - s) + t * s), r
        }
}

function F_(e, t) {
    return e = +e, t = +t,
        function(r) {
            return e * (1 - r) + t * r
        }
}

function Jue(e, t) {
    var r = {},
        s = {},
        i;
    (e === null || typeof e != "object") && (e = {}), (t === null || typeof t != "object") && (t = {});
    for (i in t) i in e ? r[i] = Uf(e[i], t[i]) : s[i] = t[i];
    return function(a) {
        for (i in r) s[i] = r[i](a);
        return s
    }
}
var VS = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g,
    Sw = new RegExp(VS.source, "g");

function Vue(e) {
    return function() {
        return e
    }
}

function Yue(e) {
    return function(t) {
        return e(t) + ""
    }
}

