function PS(e, t) {
    if (Zx(e)) return new Map(e);
    if (zy(e)) return new Set(e);
    if (Array.isArray(e)) return Array.prototype.slice.call(e);
    const r = f8(e);
    if (t === !0 || t === "class_only" && !r) {
        const s = Object.getOwnPropertyDescriptors(e);
        delete s[Ha];
        let i = Reflect.ownKeys(s);
        for (let a = 0; a < i.length; a++) {
            const o = i[a],
                u = s[o];
            u.writable === !1 && (u.writable = !0, u.configurable = !0), (u.get || u.set) && (s[o] = {
                configurable: !0,
                writable: !0,
                enumerable: u.enumerable,
                value: e[o]
            })
        }
        return Object.create(Cx(e), s)
    } else {
        const s = Cx(e);
        if (s !== null && r) return {
            ...e
        };
        const i = Object.create(s);
        return Object.assign(i, e)
    }
}

function yN(e, t = !1) {
    return Gy(e) || Cf(e) || !Ld(e) || (Uy(e) > 1 && Object.defineProperties(e, {
        set: oB,
        add: oB,
        clear: oB,
        delete: oB
    }), Object.freeze(e), t && Object.values(e).forEach(r => yN(r, !0))), e
}

function Jle() {
    Il(2)
}
var oB = {
    value: Jle
};

function Gy(e) {
    return e === null || typeof e != "object" ? !0 : Object.isFrozen(e)
}
var Vle = {};

function Rd(e) {
    const t = Vle[e];
    return t || Il(0, e), t
}
var wx;

function p8() {
    return wx
}

function Yle(e, t) {
    return {
        drafts_: [],
        parent_: e,
        immer_: t,
        canAutoFreeze_: !0,
        unfinalizedDrafts_: 0
    }
}

function vL(e, t) {
    t && (Rd("Patches"), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t)
}

function MS(e) {
    LS(e), e.drafts_.forEach(Xle), e.drafts_ = null
}

function LS(e) {
    e === wx && (wx = e.parent_)
}

function BL(e) {
    return wx = Yle(wx, e)
}

function Xle(e) {
    const t = e[Ha];
    t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0
}

function _L(e, t) {
    t.unfinalizedDrafts_ = t.drafts_.length;
    const r = t.drafts_[0];
    return e !== void 0 && e !== r ? (r[Ha].modified_ && (MS(t), Il(4)), Ld(e) && (e = k_(t, e), t.parent_ || N_(t, e)), t.patches_ && Rd("Patches").generateReplacementPatches_(r[Ha].base_, e, t.patches_, t.inversePatches_)) : e = k_(t, r, []), MS(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e !== h8 ? e : void 0
}

