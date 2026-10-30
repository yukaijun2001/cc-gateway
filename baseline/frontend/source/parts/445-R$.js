var R$ = class zp extends Array {
    constructor(...t) {
        super(...t), Object.setPrototypeOf(this, zp.prototype)
    }
    static get[Symbol.species]() {
        return zp
    }
    concat(...t) {
        return super.concat.apply(this, t)
    }
    prepend(...t) {
        return t.length === 1 && Array.isArray(t[0]) ? new zp(...t[0].concat(this)) : new zp(...t.concat(this))
    }
};

function ZM(e) {
    return Hl(e) ? M$(e, () => {}) : e
}

function iB(e, t, r) {
    return e.has(t) ? e.get(t) : e.set(t, r(t)).get(t)
}

function yae(e) {
    return typeof e == "boolean"
}
var bae = () => function(t) {
        const {
            thunk: r = !0,
            immutableCheck: s = !0,
            serializableCheck: i = !0,
            actionCreatorCheck: a = !0
        } = t ?? {};
        let o = new R$;
        return r && (yae(r) ? o.push(vae) : o.push(Bae(r.extraArgument))), o
    },
    I$ = "RTK_autoBatch",
    Ln = () => e => ({
        payload: e,
        meta: {
            [I$]: !0
        }
    }),
    eL = e => t => {
        setTimeout(t, e)
    },
    F$ = (e = {
        type: "raf"
    }) => t => (...r) => {
        const s = t(...r);
        let i = !0,
            a = !1,
            o = !1;
        const u = new Set,
            d = e.type === "tick" ? queueMicrotask : e.type === "raf" ? typeof window < "u" && window.requestAnimationFrame ? window.requestAnimationFrame : eL(10) : e.type === "callback" ? e.queueNotification : eL(e.timeout),
            h = () => {
                o = !1, a && (a = !1, u.forEach(m => m()))
            };
        return Object.assign({}, s, {
            subscribe(m) {
                const x = () => i && m(),
                    g = s.subscribe(x);
                return u.add(m), () => {
                    g(), u.delete(m)
                }
            },
            dispatch(m) {
                var x;
                try {
                    return i = !((x = m == null ? void 0 : m.meta) != null && x[I$]), a = !i, a && (o || (o = !0, d(h))), s.dispatch(m)
                } finally {
                    i = !0
                }
            }
        })
    },
    Cae = e => function(r) {
        const {
            autoBatch: s = !0
        } = r ?? {};
        let i = new R$(e);
        return s && i.push(F$(typeof s == "object" ? s : void 0)), i
    };

