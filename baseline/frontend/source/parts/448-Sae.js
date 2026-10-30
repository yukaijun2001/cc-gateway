function Sae(e, t) {
    let [r, s, i] = $$(t), a;
    if (jae(e)) a = () => ZM(e());
    else {
        const u = ZM(e);
        a = () => u
    }

    function o(u = a(), d) {
        let h = [r[d.type], ...s.filter(({
            matcher: m
        }) => m(d)).map(({
            reducer: m
        }) => m)];
        return h.filter(m => !!m).length === 0 && (h = [i]), h.reduce((m, x) => {
            if (x)
                if (uc(m)) {
                    const B = x(m, d);
                    return B === void 0 ? m : B
                } else {
                    if (Hl(m)) return M$(m, g => x(g, d));
                    {
                        const g = x(m, d);
                        if (g === void 0) {
                            if (m === null) return m;
                            throw Error("A case reducer on a non-draftable value must not return undefined")
                        }
                        return g
                    }
                } return m
        }, u)
    }
    return o.getInitialState = a, o
}
var kae = "ModuleSymbhasOwnPr-0123456789ABCDEFGHNRVfgctiUvz_KqYTJkLxpZXIjQW",
    Nae = (e = 21) => {
        let t = "",
            r = e;
        for (; r--;) t += kae[Math.random() * 64 | 0];
        return t
    },
    Eae = Symbol.for("rtk-slice-createasyncthunk");

function Dae(e, t) {
    return `${e}/${t}`
}

