function Toe(e) {
    var {
        coordinate: t,
        translateX: r,
        translateY: s
    } = e;
    return bn(_p, {
        ["".concat(_p, "-right")]: Mt(r) && t && Mt(t.x) && r >= t.x,
        ["".concat(_p, "-left")]: Mt(r) && t && Mt(t.x) && r < t.x,
        ["".concat(_p, "-bottom")]: Mt(s) && t && Mt(t.y) && s >= t.y,
        ["".concat(_p, "-top")]: Mt(s) && t && Mt(t.y) && s < t.y
    })
}

