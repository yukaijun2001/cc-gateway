var eoe = class {
    constructor(e) {
        this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !0, this.produce = (t, r, s) => {
            if (typeof t == "function" && typeof r != "function") {
                const a = r;
                r = t;
                const o = this;
                return function(d = a, ...h) {
                    return o.produce(d, m => r.call(this, m, ...h))
                }
            }
            typeof r != "function" && Il(6), s !== void 0 && typeof s != "function" && Il(7);
            let i;
            if (Ld(t)) {
                const a = BL(this),
                    o = IS(t, void 0);
                let u = !0;
                try {
                    i = r(o), u = !1
                } finally {
                    u ? MS(a) : LS(a)
                }
                return vL(a, s), _L(i, a)
            } else if (!t || typeof t != "object") {
                if (i = r(t), i === void 0 && (i = t), i === h8 && (i = void 0), this.autoFreeze_ && yN(i, !0), s) {
                    const a = [],
                        o = [];
                    Rd("Patches").generateReplacementPatches_(t, i, a, o), s(a, o)
                }
                return i
            } else Il(1, t)
        }, this.produceWithPatches = (t, r) => {
            if (typeof t == "function") return (o, ...u) => this.produceWithPatches(o, d => t(d, ...u));
            let s, i;
            return [this.produce(t, r, (o, u) => {
                s = o, i = u
            }), s, i]
        }, typeof(e == null ? void 0 : e.autoFreeze) == "boolean" && this.setAutoFreeze(e.autoFreeze), typeof(e == null ? void 0 : e.useStrictShallowCopy) == "boolean" && this.setUseStrictShallowCopy(e.useStrictShallowCopy), typeof(e == null ? void 0 : e.useStrictIteration) == "boolean" && this.setUseStrictIteration(e.useStrictIteration)
    }
    createDraft(e) {
        Ld(e) || Il(8), Cf(e) && (e = toe(e));
        const t = BL(this),
            r = IS(e, void 0);
        return r[Ha].isManual_ = !0, LS(t), r
    }
    finishDraft(e, t) {
        const r = e && e[Ha];
        (!r || !r.isManual_) && Il(9);
        const {
            scope_: s
        } = r;
        return vL(s, t), _L(void 0, s)
    }
    setAutoFreeze(e) {
        this.autoFreeze_ = e
    }
    setUseStrictShallowCopy(e) {
        this.useStrictShallowCopy_ = e
    }
    setUseStrictIteration(e) {
        this.useStrictIteration_ = e
    }
    shouldUseStrictIteration() {
        return this.useStrictIteration_
    }
    applyPatches(e, t) {
        let r;
        for (r = t.length - 1; r >= 0; r--) {
            const i = t[r];
            if (i.path.length === 0 && i.op === "replace") {
                e = i.value;
                break
            }
        }
        r > -1 && (t = t.slice(r + 1));
        const s = Rd("Patches").applyPatches_;
        return Cf(e) ? s(e, t) : this.produce(e, i => s(i, t))
    }
};

function IS(e, t) {
    const r = Zx(e) ? Rd("MapSet").proxyMap_(e, t) : zy(e) ? Rd("MapSet").proxySet_(e, t) : Qle(e, t);
    return (t ? t.scope_ : p8()).drafts_.push(r), r
}

function toe(e) {
    return Cf(e) || Il(10, e), g8(e)
}

