function A$(e, t) {
    var s;
    if (e.modified_ && !e.finalized_ && (e.type_ === 3 || e.type_ === 1 && e.allIndicesReassigned_ || (((s = e.assigned_) == null ? void 0 : s.size) ?? 0) > 0)) {
        const {
            patchPlugin_: i
        } = t;
        if (i) {
            const a = i.getPath(e);
            a && i.generatePatches_(e, a, t)
        }
        D$(e)
    }
}

