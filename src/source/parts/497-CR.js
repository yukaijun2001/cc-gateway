class CR extends Map {
    constructor(t, r = _ue) {
        if (super(), Object.defineProperties(this, {
                _intern: {
                    value: new Map
                },
                _key: {
                    value: r
                }
            }), t != null)
            for (const [s, i] of t) this.set(s, i)
    }
    get(t) {
        return super.get(wR(this, t))
    }
    has(t) {
        return super.has(wR(this, t))
    }
    set(t, r) {
        return super.set(vue(this, t), r)
    }
    delete(t) {
        return super.delete(Bue(this, t))
    }
}

function wR({
    _intern: e,
    _key: t
}, r) {
    const s = t(r);
    return e.has(s) ? e.get(s) : r
}

function vue({
    _intern: e,
    _key: t
}, r) {
    const s = t(r);
    return e.has(s) ? e.get(s) : (e.set(s, r), r)
}

function Bue({
    _intern: e,
    _key: t
}, r) {
    const s = t(r);
    return e.has(s) && (r = e.get(s), e.delete(s)), r
}

function _ue(e) {
    return e !== null && typeof e == "object" ? e.valueOf() : e
}

function yue(e = wu) {
    if (e === wu) return Z8;
    if (typeof e != "function") throw new TypeError("compare is not a function");
    return (t, r) => {
        const s = e(t, r);
        return s || s === 0 ? s : (e(r, r) === 0) - (e(t, t) === 0)
    }
}

function Z8(e, t) {
    return (e == null || !(e >= e)) - (t == null || !(t >= t)) || (e < t ? -1 : e > t ? 1 : 0)
}
const bue = Math.sqrt(50),
    Cue = Math.sqrt(10),
    wue = Math.sqrt(2);

function L_(e, t, r) {
    const s = (t - e) / Math.max(0, r),
        i = Math.floor(Math.log10(s)),
        a = s / Math.pow(10, i),
        o = a >= bue ? 10 : a >= Cue ? 5 : a >= wue ? 2 : 1;
    let u, d, h;
    return i < 0 ? (h = Math.pow(10, -i) / o, u = Math.round(e * h), d = Math.round(t * h), u / h < e && ++u, d / h > t && --d, h = -h) : (h = Math.pow(10, i) * o, u = Math.round(e / h), d = Math.round(t / h), u * h < e && ++u, d * h > t && --d), d < u && .5 <= r && r < 2 ? L_(e, t, r * 2) : [u, d, h]
}

