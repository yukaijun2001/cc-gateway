class ase {
    constructor(t) {
        this._x0 = this._y0 = this._x1 = this._y1 = null, this._ = "", this._append = t == null ? z6 : ise(t)
    }
    moveTo(t, r) {
        this._append`M${this._x0=this._x1=+t},${this._y0=this._y1=+r}`
    }
    closePath() {
        this._x1 !== null && (this._x1 = this._x0, this._y1 = this._y0, this._append`Z`)
    }
    lineTo(t, r) {
        this._append`L${this._x1=+t},${this._y1=+r}`
    }
    quadraticCurveTo(t, r, s, i) {
        this._append`Q${+t},${+r},${this._x1=+s},${this._y1=+i}`
    }
    bezierCurveTo(t, r, s, i, a, o) {
        this._append`C${+t},${+r},${+s},${+i},${this._x1=+a},${this._y1=+o}`
    }
    arcTo(t, r, s, i, a) {
        if (t = +t, r = +r, s = +s, i = +i, a = +a, a < 0) throw new Error(`negative radius: ${a}`);
        let o = this._x1,
            u = this._y1,
            d = s - t,
            h = i - r,
            m = o - t,
            x = u - r,
            g = m * m + x * x;
        if (this._x1 === null) this._append`M${this._x1=t},${this._y1=r}`;
        else if (g > ad)
            if (!(Math.abs(x * d - h * m) > ad) || !a) this._append`L${this._x1=t},${this._y1=r}`;
            else {
                let B = s - o,
                    _ = i - u,
                    b = d * d + h * h,
                    y = B * B + _ * _,
                    j = Math.sqrt(b),
                    k = Math.sqrt(g),
                    D = a * Math.tan((gS - Math.acos((b + g - y) / (2 * j * k))) / 2),
                    O = D / k,
                    N = D / j;
                Math.abs(O - 1) > ad && this._append`L${t+O*m},${r+O*x}`, this._append`A${a},${a},0,0,${+(x*B>m*_)},${this._x1=t+N*d},${this._y1=r+N*h}`
            }
    }
    arc(t, r, s, i, a, o) {
        if (t = +t, r = +r, s = +s, o = !!o, s < 0) throw new Error(`negative radius: ${s}`);
        let u = s * Math.cos(i),
            d = s * Math.sin(i),
            h = t + u,
            m = r + d,
            x = 1 ^ o,
            g = o ? i - a : a - i;
        this._x1 === null ? this._append`M${h},${m}` : (Math.abs(this._x1 - h) > ad || Math.abs(this._y1 - m) > ad) && this._append`L${h},${m}`, s && (g < 0 && (g = g % vS + vS), g > sse ? this._append`A${s},${s},0,1,${x},${t-u},${r-d}A${s},${s},0,1,${x},${this._x1=h},${this._y1=m}` : g > ad && this._append`A${s},${s},0,${+(g>=gS)},${x},${this._x1=t+s*Math.cos(a)},${this._y1=r+s*Math.sin(a)}`)
    }
    rect(t, r, s, i) {
        this._append`M${this._x0=this._x1=+t},${this._y0=this._y1=+r}h${s=+s}v${+i}h${-s}Z`
    }
    toString() {
        return this._
    }
}

