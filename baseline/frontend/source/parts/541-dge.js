function dge(e) {
    if (!RB(e)) return e;
    var {
        cx: t,
        cy: r,
        outerRadius: s
    } = e, i = s * 2;
    return {
        x: t - s,
        y: r - s,
        width: i,
        upperWidth: i,
        lowerWidth: i,
        height: i
    }
}

