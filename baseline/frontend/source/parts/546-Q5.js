function Q5(e) {
    var {
        shapeType: t,
        elementProps: r
    } = e;
    switch (t) {
        case "rectangle":
            return p.createElement(S8, r);
        case "trapezoid":
            return p.createElement(Tge, r);
        case "sector":
            return p.createElement(E8, r);
        case "symbols":
            if (Hge(t)) return p.createElement(o$, r);
            break;
        case "curve":
            return p.createElement(y8, r);
        default:
            return null
    }
}

function Uge(e) {
    return p.isValidElement(e) ? e.props : e
}

