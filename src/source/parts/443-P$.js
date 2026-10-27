function P$(e) {
    if (!Hl(e) || Ty(e)) return e;
    const t = e[Vi];
    let r, s = !0;
    if (t) {
        if (!t.modified_) return t.base_;
        t.finalized_ = !0, r = wS(e, t.scope_.immer_.useStrictShallowCopy_), s = t.scope_.immer_.shouldUseStrictIteration()
    } else r = wS(e, !0);
    return Ey(r, (i, a) => {
        v_(r, i, P$(a))
    }, s), t && (t.finalized_ = !1), r
}
var gae = new xae,
    M$ = gae.produce;

function L$(e) {
    return ({
        dispatch: r,
        getState: s
    }) => i => a => typeof a == "function" ? a(r, s, e) : i(a)
}
var vae = L$(),
    Bae = L$,
    _ae = typeof window < "u" && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ : function() {
        if (arguments.length !== 0) return typeof arguments[0] == "object" ? p_ : p_.apply(null, arguments)
    };

