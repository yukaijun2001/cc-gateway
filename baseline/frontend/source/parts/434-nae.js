function nae(...e) {
    return t => (r, s) => {
        const i = t(r, s);
        let a = () => {
            throw new Error(Bi(15))
        };
        const o = {
                getState: i.getState,
                dispatch: (d, ...h) => a(d, ...h)
            },
            u = e.map(d => d(o));
        return a = p_(...u)(i.dispatch), {
            ...i,
            dispatch: a
        }
    }
}

function j$(e) {
    return fN(e) && "type" in e && typeof e.type == "string"
}
var S$ = Symbol.for("immer-nothing"),
    GM = Symbol.for("immer-draftable"),
    Vi = Symbol.for("immer-state");

function Rl(e, ...t) {
    throw new Error(`[Immer] minified error nr: ${e}. Full error at: https://bit.ly/3cXEKWf`)
}
var Ra = Object,
    bf = Ra.getPrototypeOf,
    x_ = "constructor",
    Ny = "prototype",
    bS = "configurable",
    g_ = "enumerable",
    MB = "writable",
    _x = "value",
    uc = e => !!e && !!e[Vi];

function Hl(e) {
    var t;
    return e ? k$(e) || Dy(e) || !!e[GM] || !!((t = e[x_]) != null && t[GM]) || Oy(e) || Ay(e) : !1
}
var sae = Ra[Ny][x_].toString(),
    qM = new WeakMap;

function k$(e) {
    if (!e || !mN(e)) return !1;
    const t = bf(e);
    if (t === null || t === Ra[Ny]) return !0;
    const r = Ra.hasOwnProperty.call(t, x_) && t[x_];
    if (r === Object) return !0;
    if (!Xh(r)) return !1;
    let s = qM.get(r);
    return s === void 0 && (s = Function.toString.call(r), qM.set(r, s)), s === sae
}

function Ey(e, t, r = !0) {
    Vx(e) === 0 ? (r ? Reflect.ownKeys(e) : Ra.keys(e)).forEach(i => {
        t(i, e[i], e)
    }) : e.forEach((s, i) => t(i, s, e))
}

function Vx(e) {
    const t = e[Vi];
    return t ? t.type_ : Dy(e) ? 1 : Oy(e) ? 2 : Ay(e) ? 3 : 0
}
var KM = (e, t, r = Vx(e)) => r === 2 ? e.has(t) : Ra[Ny].hasOwnProperty.call(e, t),
    CS = (e, t, r = Vx(e)) => r === 2 ? e.get(t) : e[t],
    v_ = (e, t, r, s = Vx(e)) => {
        s === 2 ? e.set(t, r) : s === 3 ? e.add(r) : e[t] = r
    };

function iae(e, t) {
    return e === t ? e !== 0 || 1 / e === 1 / t : e !== e && t !== t
}
var Dy = Array.isArray,
    Oy = e => e instanceof Map,
    Ay = e => e instanceof Set,
    mN = e => typeof e == "object",
    Xh = e => typeof e == "function",
    lw = e => typeof e == "boolean";

function aae(e) {
    const t = +e;
    return Number.isInteger(t) && String(t) === e
}
var Qo = e => e.copy_ || e.base_,
    pN = e => e.modified_ ? e.copy_ : e.base_;

