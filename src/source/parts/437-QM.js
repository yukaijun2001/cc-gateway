function QM(e, t) {
    if (Ty(t)) return t;
    const r = t[Vi];
    if (!r) return __(t, e.handledSet_, e);
    if (!Py(r, e)) return t;
    if (!r.modified_) return r.base_;
    if (!r.finalized_) {
        const {
            callbacks_: s
        } = r;
        if (s)
            for (; s.length > 0;) s.pop()(e);
        A$(r, e)
    }
    return r.copy_
}

function uae(e, t, r = !1) {
    !e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && xN(t, r)
}

function D$(e) {
    e.finalized_ = !0, e.scope_.unfinalizedDrafts_--
}
var Py = (e, t) => e.scope_ === t,
    dae = [];

