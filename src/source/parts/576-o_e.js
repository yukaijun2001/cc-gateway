function o_e(e) {
    var {
        clipPathId: t,
        props: r
    } = e, s = p.useRef(null), i = p.useRef(0), a = p.useRef(null);
    return p.createElement(l_e, {
        props: r,
        clipPathId: t,
        previousPointsRef: s,
        longestAnimatedLengthRef: i,
        pathRef: a
    })
}
var c_e = (e, t) => {
    var r, s;
    return {
        x: (r = e.x) !== null && r !== void 0 ? r : void 0,
        y: (s = e.y) !== null && s !== void 0 ? s : void 0,
        value: e.value,
        errorVal: ni(e.payload, t)
    }
};
