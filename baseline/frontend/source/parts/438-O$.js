function O$(e, t, r, s) {
    const i = Qo(e),
        a = e.type_;
    if (s !== void 0 && CS(i, s, a) === t) {
        v_(i, s, r, a);
        return
    }
    if (!e.draftLocations_) {
        const u = e.draftLocations_ = new Map;
        Ey(i, (d, h) => {
            if (uc(h)) {
                const m = u.get(h) || [];
                m.push(d), u.set(h, m)
            }
        })
    }
    const o = e.draftLocations_.get(t) ?? dae;
    for (const u of o) v_(i, u, r, a)
}

function hae(e, t, r) {
    e.callbacks_.push(function(i) {
        var u;
        const a = t;
        if (!a || !Py(a, i)) return;
        (u = i.mapSetPlugin_) == null || u.fixSetContents(a);
        const o = pN(a);
        O$(e, a.draft_ ?? a, o, r), A$(a, i)
    })
}

