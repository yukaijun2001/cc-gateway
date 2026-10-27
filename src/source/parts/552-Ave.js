function Ave(e) {
    var {
        points: t,
        mainColor: r,
        activeDot: s,
        itemDataKey: i,
        clipPath: a,
        zIndex: o = Ki.activeDot
    } = e, u = $t(Ax), d = kve();
    if (t == null || d == null) return null;
    var h = t.find(m => d.includes(m.payload));
    return ii(h) ? null : p.createElement(wc, {
        zIndex: o
    }, p.createElement(Ove, {
        point: h,
        childIndex: Number(u),
        mainColor: r,
        dataKey: i,
        activeDot: s,
        clipPath: a
    }))
}
var Tve = e => {
        var {
            chartData: t
        } = e, r = Ts(), s = Ba();
        return p.useEffect(() => s ? () => {} : (r(b5(t)), () => {
            r(b5(void 0))
        }), [t, r, s]), null
    },
    nI = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        padding: {
            top: 0,
            right: 0,
            bottom: 0,
            left: 0
        }
    },
    uz = Pi({
        name: "brush",
        initialState: nI,
        reducers: {
            setBrushSettings(e, t) {
                return t.payload == null ? nI : t.payload
            }
        }
    }),
    {
        setBrushSettings: sCe
    } = uz.actions,
    Pve = uz.reducer;

function Mve(e) {
    return (e % 180 + 180) % 180
}
var Lve = function(t) {
        var {
            width: r,
            height: s
        } = t, i = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, a = Mve(i), o = a * Math.PI / 180, u = Math.atan(s / r), d = o > u && o < Math.PI - u ? s / Math.sin(o) : r / Math.cos(o);
        return Math.abs(d)
    },
    Rve = {
        dots: [],
        areas: [],
        lines: []
    },
    dz = Pi({
        name: "referenceElements",
        initialState: Rve,
        reducers: {
            addDot: (e, t) => {
                e.dots.push(t.payload)
            },
            removeDot: (e, t) => {
                var r = gl(e).dots.findIndex(s => s === t.payload);
                r !== -1 && e.dots.splice(r, 1)
            },
            addArea: (e, t) => {
                e.areas.push(t.payload)
            },
            removeArea: (e, t) => {
                var r = gl(e).areas.findIndex(s => s === t.payload);
                r !== -1 && e.areas.splice(r, 1)
            },
            addLine: (e, t) => {
                e.lines.push(t.payload)
            },
            removeLine: (e, t) => {
                var r = gl(e).lines.findIndex(s => s === t.payload);
                r !== -1 && e.lines.splice(r, 1)
            }
        }
    }),
    {
        addDot: iCe,
        removeDot: aCe,
        addArea: lCe,
        removeArea: oCe,
        addLine: cCe,
        removeLine: uCe
    } = dz.actions,
    Ive = dz.reducer,
    Fve = p.createContext(void 0),
    $ve = e => {
        var {
            children: t
        } = e, [r] = p.useState("".concat(Bx("recharts"), "-clip")), s = jE();
        if (s == null) return null;
        var {
            x: i,
            y: a,
            width: o,
            height: u
        } = s;
        return p.createElement(Fve.Provider, {
            value: r
        }, p.createElement("defs", null, p.createElement("clipPath", {
            id: r
        }, p.createElement("rect", {
            x: i,
            y: a,
            height: u,
            width: o
        }))), t)
    };

function hz(e, t) {
    if (t < 1) return [];
    if (t === 1) return e;
    for (var r = [], s = 0; s < e.length; s += t) {
        var i = e[s];
        i !== void 0 && r.push(i)
    }
    return r
}

function Hve(e, t, r) {
    var s = {
        width: e.width + t.width,
        height: e.height + t.height
    };
    return Lve(s, r)
}

