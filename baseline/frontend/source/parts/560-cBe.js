function cBe(e, t, r, s, i, a, o, u, d) {
    var h, m, x, g, B, _, b = u ? -1 : 1,
        y = e.tickSize || o,
        j = Mt(e.tickCoord) ? e.tickCoord : e.coordinate;
    switch (a) {
        case "top":
            h = m = e.coordinate, g = r + +!u * i, x = g - b * y, _ = x - b * d, B = j;
            break;
        case "left":
            x = g = e.coordinate, m = t + +!u * s, h = m - b * y, B = h - b * d, _ = j;
            break;
        case "right":
            x = g = e.coordinate, m = t + +u * s, h = m + b * y, B = h + b * d, _ = j;
            break;
        default:
            h = m = e.coordinate, g = r + +u * i, x = g + b * y, _ = x + b * d, B = j;
            break
    }
    return {
        line: {
            x1: h,
            y1: x,
            x2: m,
            y2: g
        },
        tick: {
            x: B,
            y: _
        }
    }
}

function uBe(e, t) {
    switch (e) {
        case "left":
            return t ? "start" : "end";
        case "right":
            return t ? "end" : "start";
        default:
            return "middle"
    }
}

function dBe(e, t) {
    switch (e) {
        case "left":
        case "right":
            return "middle";
        case "top":
            return t ? "start" : "end";
        default:
            return t ? "end" : "start"
    }
}

