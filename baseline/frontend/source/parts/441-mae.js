function mae(e, t) {
    const r = Dy(e),
        s = {
            type_: r ? 1 : 0,
            scope_: t ? t.scope_ : E$(),
            modified_: !1,
            finalized_: !1,
            assigned_: void 0,
            parent_: t,
            base_: e,
            draft_: null,
            copy_: null,
            revoke_: null,
            isManual_: !1,
            callbacks_: void 0
        };
    let i = s,
        a = y_;
    r && (i = [s], a = bx);
    const {
        revoke: o,
        proxy: u
    } = Proxy.revocable(i, a);
    return s.draft_ = u, s.revoke_ = o, [u, s]
}
var y_ = {
        get(e, t) {
            if (t === Vi) return e;
            let r = e.scope_.arrayMethodsPlugin_;
            const s = e.type_ === 1 && typeof t == "string";
            if (s && r != null && r.isArrayOperationMethod(t)) return r.createMethodInterceptor(e, t);
            const i = Qo(e);
            if (!KM(i, t, e.type_)) return pae(e, i, t);
            const a = i[t];
            if (e.finalized_ || !Hl(a) || s && e.operationMethod && (r != null && r.isMutatingArrayMethod(e.operationMethod)) && aae(t)) return a;
            if (a === ow(e.base_, t)) {
                LB(e);
                const o = e.type_ === 1 ? +t : t,
                    u = ES(e.scope_, a, e, o);
                return e.copy_[o] = u
            }
            return a
        },
        has(e, t) {
            return t in Qo(e)
        },
        ownKeys(e) {
            return Reflect.ownKeys(Qo(e))
        },
        set(e, t, r) {
            const s = T$(Qo(e), t);
            if (s != null && s.set) return s.set.call(e.draft_, r), !0;
            if (!e.modified_) {
                const i = ow(Qo(e), t),
                    a = i == null ? void 0 : i[Vi];
                if (a && a.base_ === r) return e.copy_[t] = r, e.assigned_.set(t, !1), !0;
                if (iae(r, i) && (r !== void 0 || KM(e.base_, t, e.type_))) return !0;
                LB(e), NS(e)
            }
            return e.copy_[t] === r && (r !== void 0 || t in e.copy_) || Number.isNaN(r) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = r, e.assigned_.set(t, !0), fae(e, t, r)), !0
        },
        deleteProperty(e, t) {
            return LB(e), ow(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_.set(t, !1), NS(e)) : e.assigned_.delete(t), e.copy_ && delete e.copy_[t], !0
        },
        getOwnPropertyDescriptor(e, t) {
            const r = Qo(e),
                s = Reflect.getOwnPropertyDescriptor(r, t);
            return s && {
                [MB]: !0,
                [bS]: e.type_ !== 1 || t !== "length",
                [g_]: s[g_],
                [_x]: r[t]
            }
        },
        defineProperty() {
            Rl(11)
        },
        getPrototypeOf(e) {
            return bf(e.base_)
        },
        setPrototypeOf() {
            Rl(12)
        }
    },
    bx = {};
for (let e in y_) {
    let t = y_[e];
    bx[e] = function() {
        const r = arguments;
        return r[0] = r[0][0], t.apply(this, r)
    }
}
bx.deleteProperty = function(e, t) {
    return bx.set.call(this, e, t, void 0)
};
bx.set = function(e, t, r) {
    return y_.set.call(this, e[0], t, r, e[0])
};

function ow(e, t) {
    const r = e[Vi];
    return (r ? Qo(r) : e)[t]
}

function pae(e, t, r) {
    var i;
    const s = T$(t, r);
    return s ? _x in s ? s[_x] : (i = s.get) == null ? void 0 : i.call(e.draft_) : void 0
}

function T$(e, t) {
    if (!(t in e)) return;
    let r = bf(e);
    for (; r;) {
        const s = Object.getOwnPropertyDescriptor(r, t);
        if (s) return s;
        r = bf(r)
    }
}

function NS(e) {
    e.modified_ || (e.modified_ = !0, e.parent_ && NS(e.parent_))
}

function LB(e) {
    e.copy_ || (e.assigned_ = new Map, e.copy_ = wS(e.base_, e.scope_.immer_.useStrictShallowCopy_))
}
