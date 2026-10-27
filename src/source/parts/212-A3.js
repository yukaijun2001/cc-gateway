var A3 = class Oj {
    constructor(t, r, s, i) {
        this.from = t, this.to = r, this.duration = i, this.startTime = s, this.animationFrameDisposable = null, this._initAnimations()
    }
    _initAnimations() {
        this.scrollLeft = this._initAnimation(this.from.scrollLeft, this.to.scrollLeft, this.to.width), this.scrollTop = this._initAnimation(this.from.scrollTop, this.to.scrollTop, this.to.height)
    }
    _initAnimation(t, r, s) {
        if (Math.abs(t - r) > 2.5 * s) {
            let i, a;
            return t < r ? (i = t + .75 * s, a = r - .75 * s) : (i = t - .75 * s, a = r + .75 * s), EX(k0(t, i), k0(a, r), .33)
        }
        return k0(t, r)
    }
    dispose() {
        this.animationFrameDisposable !== null && (this.animationFrameDisposable.dispose(), this.animationFrameDisposable = null)
    }
    acceptScrollDimensions(t) {
        this.to = t.withScrollPosition(this.to), this._initAnimations()
    }
    tick() {
        return this._tick(Date.now())
    }
    _tick(t) {
        let r = (t - this.startTime) / this.duration;
        if (r < 1) {
            let s = this.scrollLeft(r),
                i = this.scrollTop(r);
            return new O3(s, i, !1)
        }
        return new O3(this.to.scrollLeft, this.to.scrollTop, !0)
    }
    combine(t, r, s) {
        return Oj.start(t, r, s)
    }
    static start(t, r, s) {
        s = s + 10;
        let i = Date.now() - 10;
        return new Oj(t, r, i, s)
    }
};

function DX(e) {
    return Math.pow(e, 3)
}

function OX(e) {
    return 1 - DX(1 - e)
}
