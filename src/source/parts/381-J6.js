class J6 {
    constructor(t, r) {
        this._context = t, this._x = r
    }
    areaStart() {
        this._line = 0
    }
    areaEnd() {
        this._line = NaN
    }
    lineStart() {
        this._point = 0
    }
    lineEnd() {
        (this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line
    }
    point(t, r) {
        switch (t = +t, r = +r, this._point) {
            case 0: {
                this._point = 1, this._line ? this._context.lineTo(t, r) : this._context.moveTo(t, r);
                break
            }
            case 1:
                this._point = 2;
            default: {
                this._x ? this._context.bezierCurveTo(this._x0 = (this._x0 + t) / 2, this._y0, this._x0, r, t, r) : this._context.bezierCurveTo(this._x0, this._y0 = (this._y0 + r) / 2, t, this._y0, t, r);
                break
            }
        }
        this._x0 = t, this._y0 = r
    }
}

function lse(e) {
    return new J6(e, !0)
}

function ose(e) {
    return new J6(e, !1)
}
const aN = {
        draw(e, t) {
            const r = Ul(t / u_);
            e.moveTo(r, 0), e.arc(0, 0, r, 0, Cy)
        }
    },
    cse = {
        draw(e, t) {
            const r = Ul(t / 5) / 2;
            e.moveTo(-3 * r, -r), e.lineTo(-r, -r), e.lineTo(-r, -3 * r), e.lineTo(r, -3 * r), e.lineTo(r, -r), e.lineTo(3 * r, -r), e.lineTo(3 * r, r), e.lineTo(r, r), e.lineTo(r, 3 * r), e.lineTo(-r, 3 * r), e.lineTo(-r, r), e.lineTo(-3 * r, r), e.closePath()
        }
    },
    V6 = Ul(1 / 3),
    use = V6 * 2,
    dse = {
        draw(e, t) {
            const r = Ul(t / use),
                s = r * V6;
            e.moveTo(0, -r), e.lineTo(s, 0), e.lineTo(0, r), e.lineTo(-s, 0), e.closePath()
        }
    },
    hse = {
        draw(e, t) {
            const r = Ul(t),
                s = -r / 2;
            e.rect(s, s, r, r)
        }
    },
    fse = .8908130915292852,
    Y6 = c_(u_ / 10) / c_(7 * u_ / 10),
    mse = c_(Cy / 10) * Y6,
    pse = -U6(Cy / 10) * Y6,
    xse = {
        draw(e, t) {
            const r = Ul(t * fse),
                s = mse * r,
                i = pse * r;
            e.moveTo(0, -r), e.lineTo(s, i);
            for (let a = 1; a < 5; ++a) {
                const o = Cy * a / 5,
                    u = U6(o),
                    d = c_(o);
                e.lineTo(d * r, -u * r), e.lineTo(u * s - d * i, d * s + u * i)
            }
            e.closePath()
        }
    },
    u1 = Ul(3),
    gse = {
        draw(e, t) {
            const r = -Ul(t / (u1 * 3));
            e.moveTo(0, r * 2), e.lineTo(-u1 * r, -r), e.lineTo(u1 * r, -r), e.closePath()
        }
    },
    ll = -.5,
    ol = Ul(3) / 2,
    BS = 1 / Ul(12),
    vse = (BS / 2 + 1) * 3,
    Bse = {
        draw(e, t) {
            const r = Ul(t / vse),
                s = r / 2,
                i = r * BS,
                a = s,
                o = r * BS + r,
                u = -a,
                d = o;
            e.moveTo(s, i), e.lineTo(a, o), e.lineTo(u, d), e.lineTo(ll * s - ol * i, ol * s + ll * i), e.lineTo(ll * a - ol * o, ol * a + ll * o), e.lineTo(ll * u - ol * d, ol * u + ll * d), e.lineTo(ll * s + ol * i, ll * i - ol * s), e.lineTo(ll * a + ol * o, ll * o - ol * a), e.lineTo(ll * u + ol * d, ll * d - ol * u), e.closePath()
        }
    };

