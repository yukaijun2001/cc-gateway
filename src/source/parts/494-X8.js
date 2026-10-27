function X8(e, t, r) {
    var {
        chartData: s = []
    } = t, {
        allowDuplicatedCategory: i,
        dataKey: a
    } = r, o = new Map;
    return e.forEach(u => {
        var d, h = (d = u.data) !== null && d !== void 0 ? d : s;
        if (!(h == null || h.length === 0)) {
            var m = Y8(u);
            h.forEach((x, g) => {
                var B = a == null || i ? g : String(ni(x, a, null)),
                    _ = ni(x, u.dataKey, 0),
                    b;
                o.has(B) ? b = o.get(B) : b = {}, Object.assign(b, {
                    [m]: _
                }), o.set(B, b)
            })
        }
    }), Array.from(o.values())
}

function PN(e) {
    return "stackId" in e && e.stackId != null && e.dataKey != null
}
var Xy = (e, t) => e === t ? !0 : e == null || t == null ? !1 : e[0] === t[0] && e[1] === t[1];

function Qy(e, t) {
    return Array.isArray(e) && Array.isArray(t) && e.length === 0 && t.length === 0 ? !0 : e === t
}

function hue(e, t) {
    if (e.length === t.length) {
        for (var r = 0; r < e.length; r++)
            if (e[r] !== t[r]) return !1;
        return !0
    }
    return !1
}
var ci = e => {
        var t = Yn(e);
        return t === "horizontal" ? "xAxis" : t === "vertical" ? "yAxis" : t === "centric" ? "angleAxis" : "radiusAxis"
    },
    Hf = e => e.tooltip.settings.axisId;

