function fae(e, t, r) {
    const {
        scope_: s
    } = e;
    if (uc(r)) {
        const i = r[Vi];
        Py(i, s) && i.callbacks_.push(function() {
            LB(e);
            const o = pN(i);
            O$(e, r, o, t)
        })
    } else Hl(r) && e.callbacks_.push(function() {
        const a = Qo(e);
        e.type_ === 3 ? a.has(r) && __(r, s.handledSet_, s) : CS(a, t, e.type_) === r && s.drafts_.length > 1 && (e.assigned_.get(t) ?? !1) === !0 && e.copy_ && __(CS(e.copy_, t, e.type_), s.handledSet_, s)
    })
}

function __(e, t, r) {
    return !r.immer_.autoFreeze_ && r.unfinalizedDrafts_ < 1 || uc(e) || t.has(e) || !Hl(e) || Ty(e) || (t.add(e), Ey(e, (s, i) => {
        if (uc(i)) {
            const a = i[Vi];
            if (Py(a, r)) {
                const o = pN(a);
                v_(e, s, o, e.type_), D$(a)
            }
        } else Hl(i) && __(i, t, r)
    })), e
}

