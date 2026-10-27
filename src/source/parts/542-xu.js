function xu(e) {
    var t = va(e, uge),
        {
            viewBox: r,
            parentViewBox: s,
            position: i,
            value: a,
            children: o,
            content: u,
            className: d = "",
            textBreakAll: h,
            labelRef: m
        } = t,
        x = ige(),
        g = rz(),
        B = i === "center" ? g : x ?? g,
        _, b, y;
    r == null ? _ = B : RB(r) ? _ = r : _ = _N(r);
    var j = dge(_);
    if (!_ || ii(a) && ii(o) && !p.isValidElement(u) && typeof u != "function") return null;
    var k = qp(qp({}, t), {}, {
        viewBox: _
    });
    if (p.isValidElement(u)) {
        var {
            labelRef: D
        } = k, O = I5(k, Xxe);
        return p.cloneElement(u, O)
    }
    if (typeof u == "function") {
        var {
            content: N
        } = k, S = I5(k, Qxe);
        if (b = p.createElement(u, S), p.isValidElement(b)) return b
    } else b = age(t);
    var E = Ji(t);
    if (RB(_)) {
        if (i === "insideStart" || i === "insideEnd" || i === "end") return oge(t, i, b, E, _);
        y = cge(_, t.offset, t.position)
    } else {
        if (!j) return null;
        var M = Yxe({
            viewBox: j,
            position: i,
            offset: t.offset,
            parentViewBox: RB(s) ? void 0 : s
        });
        y = qp(qp({
            x: M.x,
            y: M.y,
            textAnchor: M.horizontalAnchor,
            verticalAnchor: M.verticalAnchor
        }, M.width !== void 0 ? {
            width: M.width
        } : {}), M.height !== void 0 ? {
            height: M.height
        } : {})
    }
    return p.createElement(wc, {
        zIndex: t.zIndex
    }, p.createElement(CE, ec({
        ref: m,
        className: bn("recharts-label", d)
    }, E, y, {
        textAnchor: XU(E.textAnchor) ? E.textAnchor : y.textAnchor,
        breakAll: h
    }), b))
}
xu.displayName = "Label";
var hge = (e, t, r) => {
    if (!e) return null;
    var s = {
        viewBox: t,
        labelRef: r
    };
    return e === !0 ? p.createElement(xu, ec({
        key: "label-implicit"
    }, s)) : _o(e) ? p.createElement(xu, ec({
        key: "label-implicit",
        value: e
    }, s)) : p.isValidElement(e) ? e.type === xu ? p.cloneElement(e, qp({
        key: "label-implicit"
    }, s)) : p.createElement(xu, ec({
        key: "label-implicit",
        content: e
    }, s)) : wE(e) ? p.createElement(xu, ec({
        key: "label-implicit",
        content: e
    }, s)) : e && typeof e == "object" ? p.createElement(xu, ec({}, e, {
        key: "label-implicit"
    }, s)) : null
};

function fge(e) {
    var {
        label: t,
        labelRef: r
    } = e, s = rz();
    return hge(t, s, r) || null
}
var mge = ["valueAccessor"],
    pge = ["dataKey", "clockWise", "id", "textBreakAll", "zIndex"];

function Y_() {
    return Y_ = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, Y_.apply(null, arguments)
}

function $5(e, t) {
    if (e == null) return {};
    var r, s, i = xge(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function xge(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var gge = e => {
        var t = Array.isArray(e.value) ? e.value[e.value.length - 1] : e.value;
        if (Uxe(t)) return t
    },
    nz = p.createContext(void 0),
    vge = nz.Provider,
    sz = p.createContext(void 0);
sz.Provider;

function Bge() {
    return p.useContext(nz)
}

function _ge() {
    return p.useContext(sz)
}

