function Pae({
    type: e,
    reducerName: t,
    createNotation: r
}, s, i) {
    let a, o;
    if ("reducer" in s) {
        if (r && !Lae(s)) throw new Error(Fa(17));
        a = s.reducer, o = s.prepare
    } else a = s;
    i.addCase(e, a).exposeCaseReducer(t, a).exposeAction(t, o ? $a(e, o) : $a(e))
}

function Mae(e) {
    return e._reducerDefinitionType === "asyncThunk"
}

function Lae(e) {
    return e._reducerDefinitionType === "reducerWithPrepare"
}

