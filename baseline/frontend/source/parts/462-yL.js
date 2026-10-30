function yL(e, t, r, s, i, a, o) {
    if (i == null || typeof i != "object" && !o) return;
    const u = Gy(i);
    if (!(u && !o)) {
        if (Cf(i)) {
            const d = a && t && t.type_ !== 3 && !TS(t.assigned_, s) ? a.concat(s) : void 0,
                h = k_(e, i, d);
            if (m8(r, s, h), Cf(h)) e.canAutoFreeze_ = !1;
            else return
        } else o && r.add(i);
        if (Ld(i) && !u) {
            if (!e.immer_.autoFreeze_ && e.unfinalizedDrafts_ < 1 || t && t.base_ && t.base_[s] === i && u) return;
            k_(e, i), (!t || !t.scope_.parent_) && typeof s != "symbol" && (Zx(r) ? r.has(s) : Object.prototype.propertyIsEnumerable.call(r, s)) && N_(e, i)
        }
    }
}

function N_(e, t, r = !1) {
    !e.parent_ && e.immer_.autoFreeze_ && e.canAutoFreeze_ && yN(t, r)
}

