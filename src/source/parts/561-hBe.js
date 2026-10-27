function hBe(e) {
    var {
        option: t,
        tickProps: r,
        value: s
    } = e, i, a = bn(r.className, "recharts-cartesian-axis-tick-value");
    if (p.isValidElement(t)) i = p.cloneElement(t, ns(ns({}, r), {}, {
        className: a
    }));
    else if (typeof t == "function") i = t(ns(ns({}, r), {}, {
        className: a
    }));
    else {
        var o = "recharts-cartesian-axis-tick-value";
        typeof t != "boolean" && (o = bn(o, wge(t))), i = p.createElement(CE, $d({}, r, {
            className: o
        }), s)
    }
    return i
}

