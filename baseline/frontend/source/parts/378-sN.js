function sN(e) {
    let t = 3;
    return e.digits = function(r) {
        if (!arguments.length) return t;
        if (r == null) t = null;
        else {
            const s = Math.floor(r);
            if (!(s >= 0)) throw new RangeError(`invalid digits: ${r}`);
            t = s
        }
        return e
    }, () => new ase(t)
}

function iN(e) {
    return typeof e == "object" && "length" in e ? e : Array.from(e)
}

function G6(e) {
    this._context = e
}
G6.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._point = 0
    },
    lineEnd: function() {
        (this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line
    },
    point: function(e, t) {
        switch (e = +e, t = +t, this._point) {
            case 0:
                this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
                break;
            case 1:
                this._point = 2;
            default:
                this._context.lineTo(e, t);
                break
        }
    }
};

function wy(e) {
    return new G6(e)
}

function q6(e) {
    return e[0]
}

function K6(e) {
    return e[1]
}

