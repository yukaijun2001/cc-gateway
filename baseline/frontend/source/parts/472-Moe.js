function Moe(e) {
    var {
        allowEscapeViewBox: t,
        coordinate: r,
        offsetTop: s,
        offsetLeft: i,
        position: a,
        reverseDirection: o,
        tooltipBox: u,
        useTranslate3d: d,
        viewBox: h
    } = e, m, x, g;
    return u.height > 0 && u.width > 0 && r ? (x = kL({
        allowEscapeViewBox: t,
        coordinate: r,
        key: "x",
        offset: i,
        position: a,
        reverseDirection: o,
        tooltipDimension: u.width,
        viewBox: h,
        viewBoxDimension: h.width
    }), g = kL({
        allowEscapeViewBox: t,
        coordinate: r,
        key: "y",
        offset: s,
        position: a,
        reverseDirection: o,
        tooltipDimension: u.height,
        viewBox: h,
        viewBoxDimension: h.height
    }), m = Poe({
        translateX: x,
        translateY: g,
        useTranslate3d: d
    })) : m = Aoe, {
        cssProperties: m,
        cssClasses: Toe({
            translateX: x,
            translateY: g,
            coordinate: r
        })
    }
}
var Loe = () => !(typeof window < "u" && window.document && window.document.createElement && window.setTimeout),
    eg = {
        isSsr: Loe()
    };

