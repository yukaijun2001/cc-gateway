function vI(e) {
    var {
        children: t,
        isPanorama: r
    } = e, s = $t(Cpe);
    if (!s || s.length === 0) return t;
    var i = s.filter(o => o < 0),
        a = s.filter(o => o > 0);
    return p.createElement(p.Fragment, null, i.map(o => p.createElement(gI, {
        key: o,
        zIndex: o,
        isPanorama: r
    })), t, a.map(o => p.createElement(gI, {
        key: o,
        zIndex: o,
        isPanorama: r
    })))
}
var iye = ["children"];

function aye(e, t) {
    if (e == null) return {};
    var r, s, i = lye(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function lye(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function ty() {
    return ty = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, ty.apply(null, arguments)
}
var oye = {
        width: "100%",
        height: "100%",
        display: "block"
    },
    cye = p.forwardRef((e, t) => {
        var r = o8(),
            s = c8(),
            i = _8();
        if (!yo(r) || !yo(s)) return null;
        var {
            children: a,
            otherAttributes: o,
            title: u,
            desc: d
        } = e, h, m;
        return o != null && (typeof o.tabIndex == "number" ? h = o.tabIndex : h = i ? 0 : void 0, typeof o.role == "string" ? m = o.role : m = i ? "application" : void 0), p.createElement(H6, ty({}, o, {
            title: u,
            desc: d,
            role: m,
            tabIndex: h,
            width: r,
            height: s,
            style: oye,
            ref: t
        }), a)
    }),
    uye = e => {
        var {
            children: t
        } = e, r = $t($y);
        if (!r) return null;
        var {
            width: s,
            height: i,
            y: a,
            x: o
        } = r;
        return p.createElement(H6, {
            width: s,
            height: i,
            x: o,
            y: a
        }, t)
    },
    BI = p.forwardRef((e, t) => {
        var {
            children: r
        } = e, s = aye(e, iye), i = Ba();
        return i ? p.createElement(uye, null, p.createElement(vI, {
            isPanorama: !0
        }, r)) : p.createElement(cye, ty({
            ref: t
        }, s), p.createElement(vI, {
            isPanorama: !1
        }, r))
    });

