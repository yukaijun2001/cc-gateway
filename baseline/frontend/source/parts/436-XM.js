function XM(e, t) {
    t.unfinalizedDrafts_ = t.drafts_.length;
    const r = t.drafts_[0];
    if (e !== void 0 && e !== r) {
        r[Vi].modified_ && (SS(t), Rl(4)), Hl(e) && (e = QM(t, e));
        const {
            patchPlugin_: i
        } = t;
        i && i.generateReplacementPatches_(r[Vi].base_, e, t)
    } else e = QM(t, r);
    return uae(t, e, !0), SS(t), t.patches_ && t.patchListener_(t.patches_, t.inversePatches_), e !== S$ ? e : void 0
}

