function $$(e) {
    const t = {},
        r = [];
    let s;
    const i = {
        addCase(a, o) {
            const u = typeof a == "string" ? a : a.type;
            if (!u) throw new Error(Fa(28));
            if (u in t) throw new Error(Fa(29));
            return t[u] = o, i
        },
        addAsyncThunk(a, o) {
            return o.pending && (t[a.pending.type] = o.pending), o.rejected && (t[a.rejected.type] = o.rejected), o.fulfilled && (t[a.fulfilled.type] = o.fulfilled), o.settled && r.push({
                matcher: a.settled,
                reducer: o.settled
            }), i
        },
        addMatcher(a, o) {
            return r.push({
                matcher: a,
                reducer: o
            }), i
        },
        addDefaultCase(a) {
            return s = a, i
        }
    };
    return e(i), [t, r, s]
}

function jae(e) {
    return typeof e == "function"
}

