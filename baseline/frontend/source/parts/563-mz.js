function mz(e) {
    var {
        option: t,
        lineItemProps: r
    } = e, s;
    if (p.isValidElement(t)) s = p.cloneElement(t, r);
    else if (typeof t == "function") s = t(r);
    else {
        var i, {
                x1: a,
                y1: o,
                x2: u,
                y2: d,
                key: h
            } = r,
            m = ey(r, xBe),
            x = (i = Bo(m)) !== null && i !== void 0 ? i : {},
            {
                offset: g
            } = x,
            B = ey(x, gBe);
        s = p.createElement("line", Bd({}, B, {
            x1: a,
            y1: o,
            x2: u,
            y2: d,
            fill: "none",
            key: h
        }))
    }
    return s
}

