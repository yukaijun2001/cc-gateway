function k_(e, t, r) {
    if (Gy(t)) return t;
    const s = e.immer_.shouldUseStrictIteration(),
        i = t[Ha];
    if (!i) return S_(t, (a, o) => yL(e, i, t, a, o, r), s), t;
    if (i.scope_ !== e) return t;
    if (!i.modified_) return N_(e, i.base_, !0), i.base_;
    if (!i.finalized_) {
        i.finalized_ = !0, i.scope_.unfinalizedDrafts_--;
        const a = i.copy_;
        let o = a,
            u = !1;
        i.type_ === 3 && (o = new Set(a), a.clear(), u = !0), S_(o, (d, h) => yL(e, i, a, d, h, r, u), s), N_(e, a, !1), r && e.patches_ && Rd("Patches").generatePatches_(i, r, e.patches_, e.inversePatches_)
    }
    return i.copy_
}

