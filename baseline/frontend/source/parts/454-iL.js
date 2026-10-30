function iL(e) {
    var {
        axis: t,
        ticks: r,
        bandSize: s,
        entry: i,
        index: a,
        dataKey: o
    } = e;
    if (t.type === "category") {
        if (!t.allowDuplicatedCategory && t.dataKey && !ii(i[t.dataKey])) {
            var u = a$(r, "value", i[t.dataKey]);
            if (u) return u.coordinate + s / 2
        }
        return r != null && r[a] ? r[a].coordinate + s / 2 : null
    }
    var d = ni(i, ii(o) ? t.dataKey : o),
        h = t.scale.map(d);
    return Mt(h) ? h : null
}
var ole = e => {
        var t = e.flat(2).filter(Mt);
        return [Math.min(...t), Math.max(...t)]
    },
    cle = e => [e[0] === 1 / 0 ? 0 : e[0], e[1] === -1 / 0 ? 0 : e[1]],
    ule = (e, t, r) => {
        if (e != null) return cle(Object.keys(e).reduce((s, i) => {
            var a = e[i];
            if (!a) return s;
            var {
                stackedData: o
            } = a, u = o.reduce((d, h) => {
                var m = Q$(h, t, r),
                    x = ole(m);
                return !Jr(x[0]) || !Jr(x[1]) ? d : [Math.min(d[0], x[0]), Math.max(d[1], x[1])]
            }, [1 / 0, -1 / 0]);
            return [Math.min(u[0], s[0]), Math.max(u[1], s[1])]
        }, [1 / 0, -1 / 0]))
    },
    aL = /^dataMin[\s]*-[\s]*([0-9]+([.]{1}[0-9]+){0,1})$/,
    lL = /^dataMax[\s]*\+[\s]*([0-9]+([.]{1}[0-9]+){0,1})$/,
    w_ = (e, t, r) => {
        if (e && e.scale && e.scale.bandwidth) {
            var s = e.scale.bandwidth();
            if (!r || s > 0) return s
        }
        if (e && t && t.length >= 2) {
            for (var i = ky(t, m => m.coordinate), a = 1 / 0, o = 1, u = i.length; o < u; o++) {
                var d = i[o],
                    h = i[o - 1];
                a = Math.min(((d == null ? void 0 : d.coordinate) || 0) - ((h == null ? void 0 : h.coordinate) || 0), a)
            }
            return a === 1 / 0 ? 0 : a
        }
        return r ? void 0 : 0
    };

