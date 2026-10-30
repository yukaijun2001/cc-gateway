function Qle(e, t) {
    const r = Array.isArray(e),
        s = {
            type_: r ? 1 : 0,
            scope_: t ? t.scope_ : p8(),
            modified_: !1,
            finalized_: !1,
            assigned_: {},
            parent_: t,
            base_: e,
            draft_: null,
            copy_: null,
            revoke_: null,
            isManual_: !1
        };
    let i = s,
        a = bN;
    r && (i = [s], a = jx);
    const {
        revoke: o,
        proxy: u
    } = Proxy.revocable(i, a);
    return s.draft_ = u, s.revoke_ = o, u
}
var bN = {
        get(e, t) {
            if (t === Ha) return e;
            const r = ld(e);
            if (!TS(r, t)) return Zle(e, r, t);
            const s = r[t];
            return e.finalized_ || !Ld(s) ? s : s === fw(e.base_, t) ? (mw(e), e.copy_[t] = IS(s, e)) : s
        },
        has(e, t) {
            return t in ld(e)
        },
        ownKeys(e) {
            return Reflect.ownKeys(ld(e))
        },
        set(e, t, r) {
            const s = x8(ld(e), t);
            if (s != null && s.set) return s.set.call(e.draft_, r), !0;
            if (!e.modified_) {
                const i = fw(ld(e), t),
                    a = i == null ? void 0 : i[Ha];
                if (a && a.base_ === r) return e.copy_[t] = r, e.assigned_[t] = !1, !0;
                if (Wle(r, i) && (r !== void 0 || TS(e.base_, t))) return !0;
                mw(e), RS(e)
            }
            return e.copy_[t] === r && (r !== void 0 || t in e.copy_) || Number.isNaN(r) && Number.isNaN(e.copy_[t]) || (e.copy_[t] = r, e.assigned_[t] = !0), !0
        },
        deleteProperty(e, t) {
            return fw(e.base_, t) !== void 0 || t in e.base_ ? (e.assigned_[t] = !1, mw(e), RS(e)) : delete e.assigned_[t], e.copy_ && delete e.copy_[t], !0
        },
        getOwnPropertyDescriptor(e, t) {
            const r = ld(e),
                s = Reflect.getOwnPropertyDescriptor(r, t);
            return s && {
                writable: !0,
                configurable: e.type_ !== 1 || t !== "length",
                enumerable: s.enumerable,
                value: r[t]
            }
        },
        defineProperty() {
            Il(11)
        },
        getPrototypeOf(e) {
            return Cx(e.base_)
        },
        setPrototypeOf() {
            Il(12)
        }
    },
    jx = {};
S_(bN, (e, t) => {
    jx[e] = function() {
        return arguments[0] = arguments[0][0], t.apply(this, arguments)
    }
});
jx.deleteProperty = function(e, t) {
    return jx.set.call(this, e, t, void 0)
};
jx.set = function(e, t, r) {
    return bN.set.call(this, e[0], t, r, e[0])
};

function fw(e, t) {
    const r = e[Ha];
    return (r ? ld(r) : e)[t]
}

function Zle(e, t, r) {
    var i;
    const s = x8(t, r);
    return s ? "value" in s ? s.value : (i = s.get) == null ? void 0 : i.call(e.draft_) : void 0
}

function x8(e, t) {
    if (!(t in e)) return;
    let r = Cx(e);
    for (; r;) {
        const s = Object.getOwnPropertyDescriptor(r, t);
        if (s) return s;
        r = Cx(r)
    }
}

function RS(e) {
    e.modified_ || (e.modified_ = !0, e.parent_ && RS(e.parent_))
}

function mw(e) {
    e.copy_ || (e.copy_ = PS(e.base_, e.scope_.immer_.useStrictShallowCopy_))
}
