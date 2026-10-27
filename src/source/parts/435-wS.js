function wS(e, t) {
    if (Oy(e)) return new Map(e);
    if (Ay(e)) return new Set(e);
    if (Dy(e)) return Array[Ny].slice.call(e);
    const r = k$(e);
    if (t === !0 || t === "class_only" && !r) {
        const s = Ra.getOwnPropertyDescriptors(e);
        delete s[Vi];
        let i = Reflect.ownKeys(s);
        for (let a = 0; a < i.length; a++) {
            const o = i[a],
                u = s[o];
            u[MB] === !1 && (u[MB] = !0, u[bS] = !0), (u.get || u.set) && (s[o] = {
                [bS]: !0,
                [MB]: !0,
                [g_]: u[g_],
                [_x]: e[o]
            })
        }
        return Ra.create(bf(e), s)
    } else {
        const s = bf(e);
        if (s !== null && r) return {
            ...e
        };
        const i = Ra.create(s);
        return Ra.assign(i, e)
    }
}

function xN(e, t = !1) {
    return Ty(e) || uc(e) || !Hl(e) || (Vx(e) > 1 && Ra.defineProperties(e, {
        set: sB,
        add: sB,
        clear: sB,
        delete: sB
    }), Ra.freeze(e), t && Ey(e, (r, s) => {
        xN(s, !0)
    }, !1)), e
}

function lae() {
    Rl(2)
}
var sB = {
    [_x]: lae
};

function Ty(e) {
    return e === null || !mN(e) ? !0 : Ra.isFrozen(e)
}
var B_ = "MapSet",
    jS = "Patches",
    WM = "ArrayMethods",
    N$ = {};

function Md(e) {
    const t = N$[e];
    return t || Rl(0, e), t
}
var JM = e => !!N$[e],
    yx, E$ = () => yx,
    oae = (e, t) => ({
        drafts_: [],
        parent_: e,
        immer_: t,
        canAutoFreeze_: !0,
        unfinalizedDrafts_: 0,
        handledSet_: new Set,
        processedForPatches_: new Set,
        mapSetPlugin_: JM(B_) ? Md(B_) : void 0,
        arrayMethodsPlugin_: JM(WM) ? Md(WM) : void 0
    });

function VM(e, t) {
    t && (e.patchPlugin_ = Md(jS), e.patches_ = [], e.inversePatches_ = [], e.patchListener_ = t)
}

function SS(e) {
    kS(e), e.drafts_.forEach(cae), e.drafts_ = null
}

function kS(e) {
    e === yx && (yx = e.parent_)
}
var YM = e => yx = oae(yx, e);

function cae(e) {
    const t = e[Vi];
    t.type_ === 0 || t.type_ === 1 ? t.revoke_() : t.revoked_ = !0
}

