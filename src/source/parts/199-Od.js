function Od(e) {
    if (pF.is(e)) {
        let t = [];
        for (let r of e)
            if (r) try {
                r.dispose()
            } catch (s) {
                t.push(s)
            }
        if (t.length === 1) throw t[0];
        if (t.length > 1) throw new AggregateError(t, "Encountered errors while disposing of store");
        return Array.isArray(e) ? [] : e
    } else if (e) return e.dispose(), e
}

function PY(...e) {
    return Kn(() => Od(e))
}

function Kn(e) {
    return {
        dispose: TY(() => {
            e()
        })
    }
}
