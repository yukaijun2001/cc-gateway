function _se(e, t) {
    let r = null,
        s = sN(i);
    e = typeof e == "function" ? e : Nn(e || aN), t = typeof t == "function" ? t : Nn(t === void 0 ? 64 : +t);

    function i() {
        let a;
        if (r || (r = a = s()), e.apply(this, arguments).draw(r, +t.apply(this, arguments)), a) return r = null, a + "" || null
    }
    return i.type = function(a) {
        return arguments.length ? (e = typeof a == "function" ? a : Nn(a), i) : e
    }, i.size = function(a) {
        return arguments.length ? (t = typeof a == "function" ? a : Nn(+a), i) : t
    }, i.context = function(a) {
        return arguments.length ? (r = a ?? null, i) : r
    }, i
}

function d_() {}

function h_(e, t, r) {
    e._context.bezierCurveTo((2 * e._x0 + e._x1) / 3, (2 * e._y0 + e._y1) / 3, (e._x0 + 2 * e._x1) / 3, (e._y0 + 2 * e._y1) / 3, (e._x0 + 4 * e._x1 + t) / 6, (e._y0 + 4 * e._y1 + r) / 6)
}

function X6(e) {
    this._context = e
}
X6.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._x0 = this._x1 = this._y0 = this._y1 = NaN, this._point = 0
    },
    lineEnd: function() {
        switch (this._point) {
            case 3:
                h_(this, this._x1, this._y1);
            case 2:
                this._context.lineTo(this._x1, this._y1);
                break
        }(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line
    },
    point: function(e, t) {
        switch (e = +e, t = +t, this._point) {
            case 0:
                this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
                break;
            case 1:
                this._point = 2;
                break;
            case 2:
                this._point = 3, this._context.lineTo((5 * this._x0 + this._x1) / 6, (5 * this._y0 + this._y1) / 6);
            default:
                h_(this, e, t);
                break
        }
        this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t
    }
};

function yse(e) {
    return new X6(e)
}

function Q6(e) {
    this._context = e
}
Q6.prototype = {
    areaStart: d_,
    areaEnd: d_,
    lineStart: function() {
        this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = NaN, this._point = 0
    },
    lineEnd: function() {
        switch (this._point) {
            case 1: {
                this._context.moveTo(this._x2, this._y2), this._context.closePath();
                break
            }
            case 2: {
                this._context.moveTo((this._x2 + 2 * this._x3) / 3, (this._y2 + 2 * this._y3) / 3), this._context.lineTo((this._x3 + 2 * this._x2) / 3, (this._y3 + 2 * this._y2) / 3), this._context.closePath();
                break
            }
            case 3: {
                this.point(this._x2, this._y2), this.point(this._x3, this._y3), this.point(this._x4, this._y4);
                break
            }
        }
    },
    point: function(e, t) {
        switch (e = +e, t = +t, this._point) {
            case 0:
                this._point = 1, this._x2 = e, this._y2 = t;
                break;
            case 1:
                this._point = 2, this._x3 = e, this._y3 = t;
                break;
            case 2:
                this._point = 3, this._x4 = e, this._y4 = t, this._context.moveTo((this._x0 + 4 * this._x1 + e) / 6, (this._y0 + 4 * this._y1 + t) / 6);
                break;
            default:
                h_(this, e, t);
                break
        }
        this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t
    }
};

function bse(e) {
    return new Q6(e)
}

function Z6(e) {
    this._context = e
}
Z6.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._x0 = this._x1 = this._y0 = this._y1 = NaN, this._point = 0
    },
    lineEnd: function() {
        (this._line || this._line !== 0 && this._point === 3) && this._context.closePath(), this._line = 1 - this._line
    },
    point: function(e, t) {
        switch (e = +e, t = +t, this._point) {
            case 0:
                this._point = 1;
                break;
            case 1:
                this._point = 2;
                break;
            case 2:
                this._point = 3;
                var r = (this._x0 + 4 * this._x1 + e) / 6,
                    s = (this._y0 + 4 * this._y1 + t) / 6;
                this._line ? this._context.lineTo(r, s) : this._context.moveTo(r, s);
                break;
            case 3:
                this._point = 4;
            default:
                h_(this, e, t);
                break
        }
        this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t
    }
};

function Cse(e) {
    return new Z6(e)
}

function e$(e) {
    this._context = e
}
e$.prototype = {
    areaStart: d_,
    areaEnd: d_,
    lineStart: function() {
        this._point = 0
    },
    lineEnd: function() {
        this._point && this._context.closePath()
    },
    point: function(e, t) {
        e = +e, t = +t, this._point ? this._context.lineTo(e, t) : (this._point = 1, this._context.moveTo(e, t))
    }
};

function wse(e) {
    return new e$(e)
}

function FP(e) {
    return e < 0 ? -1 : 1
}

function $P(e, t, r) {
    var s = e._x1 - e._x0,
        i = t - e._x1,
        a = (e._y1 - e._y0) / (s || i < 0 && -0),
        o = (r - e._y1) / (i || s < 0 && -0),
        u = (a * i + o * s) / (s + i);
    return (FP(a) + FP(o)) * Math.min(Math.abs(a), Math.abs(o), .5 * Math.abs(u)) || 0
}

function HP(e, t) {
    var r = e._x1 - e._x0;
    return r ? (3 * (e._y1 - e._y0) / r - t) / 2 : t
}

function d1(e, t, r) {
    var s = e._x0,
        i = e._y0,
        a = e._x1,
        o = e._y1,
        u = (a - s) / 3;
    e._context.bezierCurveTo(s + u, i + u * t, a - u, o - u * r, a, o)
}

function f_(e) {
    this._context = e
}
f_.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._x0 = this._x1 = this._y0 = this._y1 = this._t0 = NaN, this._point = 0
    },
    lineEnd: function() {
        switch (this._point) {
            case 2:
                this._context.lineTo(this._x1, this._y1);
                break;
            case 3:
                d1(this, this._t0, HP(this, this._t0));
                break
        }(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line
    },
    point: function(e, t) {
        var r = NaN;
        if (e = +e, t = +t, !(e === this._x1 && t === this._y1)) {
            switch (this._point) {
                case 0:
                    this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
                    break;
                case 1:
                    this._point = 2;
                    break;
                case 2:
                    this._point = 3, d1(this, HP(this, r = $P(this, e, t)), r);
                    break;
                default:
                    d1(this, this._t0, r = $P(this, e, t));
                    break
            }
            this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t, this._t0 = r
        }
    }
};

function t$(e) {
    this._context = new r$(e)
}(t$.prototype = Object.create(f_.prototype)).point = function(e, t) {
    f_.prototype.point.call(this, t, e)
};

function r$(e) {
    this._context = e
}
r$.prototype = {
    moveTo: function(e, t) {
        this._context.moveTo(t, e)
    },
    closePath: function() {
        this._context.closePath()
    },
    lineTo: function(e, t) {
        this._context.lineTo(t, e)
    },
    bezierCurveTo: function(e, t, r, s, i, a) {
        this._context.bezierCurveTo(t, e, s, r, a, i)
    }
};

function jse(e) {
    return new f_(e)
}

function Sse(e) {
    return new t$(e)
}

function n$(e) {
    this._context = e
}
n$.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._x = [], this._y = []
    },
    lineEnd: function() {
        var e = this._x,
            t = this._y,
            r = e.length;
        if (r)
            if (this._line ? this._context.lineTo(e[0], t[0]) : this._context.moveTo(e[0], t[0]), r === 2) this._context.lineTo(e[1], t[1]);
            else
                for (var s = UP(e), i = UP(t), a = 0, o = 1; o < r; ++a, ++o) this._context.bezierCurveTo(s[0][a], i[0][a], s[1][a], i[1][a], e[o], t[o]);
        (this._line || this._line !== 0 && r === 1) && this._context.closePath(), this._line = 1 - this._line, this._x = this._y = null
    },
    point: function(e, t) {
        this._x.push(+e), this._y.push(+t)
    }
};

function UP(e) {
    var t, r = e.length - 1,
        s, i = new Array(r),
        a = new Array(r),
        o = new Array(r);
    for (i[0] = 0, a[0] = 2, o[0] = e[0] + 2 * e[1], t = 1; t < r - 1; ++t) i[t] = 1, a[t] = 4, o[t] = 4 * e[t] + 2 * e[t + 1];
    for (i[r - 1] = 2, a[r - 1] = 7, o[r - 1] = 8 * e[r - 1] + e[r], t = 1; t < r; ++t) s = i[t] / a[t - 1], a[t] -= s, o[t] -= s * o[t - 1];
    for (i[r - 1] = o[r - 1] / a[r - 1], t = r - 2; t >= 0; --t) i[t] = (o[t] - i[t + 1]) / a[t];
    for (a[r - 1] = (e[r] + i[r - 1]) / 2, t = 0; t < r - 1; ++t) a[t] = 2 * e[t + 1] - i[t + 1];
    return [i, a]
}

function kse(e) {
    return new n$(e)
}

function jy(e, t) {
    this._context = e, this._t = t
}
jy.prototype = {
    areaStart: function() {
        this._line = 0
    },
    areaEnd: function() {
        this._line = NaN
    },
    lineStart: function() {
        this._x = this._y = NaN, this._point = 0
    },
    lineEnd: function() {
        0 < this._t && this._t < 1 && this._point === 2 && this._context.lineTo(this._x, this._y), (this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line >= 0 && (this._t = 1 - this._t, this._line = 1 - this._line)
    },
    point: function(e, t) {
        switch (e = +e, t = +t, this._point) {
            case 0:
                this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
                break;
            case 1:
                this._point = 2;
            default: {
                if (this._t <= 0) this._context.lineTo(this._x, t), this._context.lineTo(e, t);
                else {
                    var r = this._x * (1 - this._t) + e * this._t;
                    this._context.lineTo(r, this._y), this._context.lineTo(r, t)
                }
                break
            }
        }
        this._x = e, this._y = t
    }
};

function Nse(e) {
    return new jy(e, .5)
}

function Ese(e) {
    return new jy(e, 0)
}

function Dse(e) {
    return new jy(e, 1)
}

function Td(e, t) {
    if ((o = e.length) > 1)
        for (var r = 1, s, i, a = e[t[0]], o, u = a.length; r < o; ++r)
            for (i = a, a = e[t[r]], s = 0; s < u; ++s) a[s][1] += a[s][0] = isNaN(i[s][1]) ? i[s][0] : i[s][1]
}

function _S(e) {
    for (var t = e.length, r = new Array(t); --t >= 0;) r[t] = t;
    return r
}

function Ose(e, t) {
    return e[t]
}

function Ase(e) {
    const t = [];
    return t.key = e, t
}

