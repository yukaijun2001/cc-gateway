function yge(e) {
    var {
        label: t
    } = e;
    return t ? t === !0 ? p.createElement(IB, {
        key: "labelList-implicit"
    }) : p.isValidElement(t) || wE(t) ? p.createElement(IB, {
        key: "labelList-implicit",
        content: t
    }) : typeof t == "object" ? p.createElement(IB, Y_({
        key: "labelList-implicit"
    }, t, {
        type: String(t.type)
    })) : null : null
}

function tk() {
    return tk = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, tk.apply(null, arguments)
}
var iz = e => {
        var {
            cx: t,
            cy: r,
            r: s,
            className: i
        } = e, a = bn("recharts-dot", i);
        return Mt(t) && Mt(r) && Mt(s) ? p.createElement("circle", tk({}, Bo(e), uN(e), {
            className: a,
            cx: t,
            cy: r,
            r: s
        })) : null
    },
    bge = {
        radiusAxis: {},
        angleAxis: {}
    },
    az = Pi({
        name: "polarAxis",
        initialState: bge,
        reducers: {
            addRadiusAxis(e, t) {
                e.radiusAxis[t.payload.id] = t.payload
            },
            removeRadiusAxis(e, t) {
                delete e.radiusAxis[t.payload.id]
            },
            addAngleAxis(e, t) {
                e.angleAxis[t.payload.id] = t.payload
            },
            removeAngleAxis(e, t) {
                delete e.angleAxis[t.payload.id]
            }
        }
    }),
    {
        addRadiusAxis: Jbe,
        removeRadiusAxis: Vbe,
        addAngleAxis: Ybe,
        removeAngleAxis: Xbe
    } = az.actions,
    Cge = az.reducer;

function wge(e) {
    return e && typeof e == "object" && "className" in e && typeof e.className == "string" ? e.className : ""
}
var lz = e => e && typeof e == "object" && "clipDot" in e ? !!e.clipDot : !0,
    Mw = {},
    H5;

