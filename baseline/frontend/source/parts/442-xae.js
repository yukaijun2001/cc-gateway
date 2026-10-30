var xae = class {
    constructor(t) {
        this.autoFreeze_ = !0, this.useStrictShallowCopy_ = !1, this.useStrictIteration_ = !1, this.produce = (r, s, i) => {
            if (Xh(r) && !Xh(s)) {
                const o = s;
                s = r;
                const u = this;
                return function(h = o, ...m) {
                    return u.produce(h, x => s.call(this, x, ...m))
                }
            }
            Xh(s) || Rl(6), i !== void 0 && !Xh(i) && Rl(7);
            let a;
            if (Hl(r)) {
                const o = YM(this),
                    u = ES(o, r, void 0);
                let d = !0;
                try {
                    a = s(u), d = !1
                } finally {
                    d ? SS(o) : kS(o)
                }
                return VM(o, i), XM(a, o)
            } else if (!r || !mN(r)) {
                if (a = s(r), a === void 0 && (a = r), a === S$ && (a = void 0), this.autoFreeze_ && xN(a, !0), i) {
                    const o = [],
                        u = [];
                    Md(jS).generateReplacementPatches_(r, a, {
                        patches_: o,
                        inversePatches_: u
                    }), i(o, u)
                }
                return a
            } else Rl(1, r)
        }, this.produceWithPatches = (r, s) => {
            if (Xh(r)) return (u, ...d) => this.produceWithPatches(u, h => r(h, ...d));
            let i, a;
            return [this.produce(r, s, (u, d) => {
                i = u, a = d
            }), i, a]
        }, lw(t == null ? void 0 : t.autoFreeze) && this.setAutoFreeze(t.autoFreeze), lw(t == null ? void 0 : t.useStrictShallowCopy) && this.setUseStrictShallowCopy(t.useStrictShallowCopy), lw(t == null ? void 0 : t.useStrictIteration) && this.setUseStrictIteration(t.useStrictIteration)
    }
    createDraft(t) {
        Hl(t) || Rl(8), uc(t) && (t = gl(t));
        const r = YM(this),
            s = ES(r, t, void 0);
        return s[Vi].isManual_ = !0, kS(r), s
    }
    finishDraft(t, r) {
        const s = t && t[Vi];
        (!s || !s.isManual_) && Rl(9);
        const {
            scope_: i
        } = s;
        return VM(i, r), XM(void 0, i)
    }
    setAutoFreeze(t) {
        this.autoFreeze_ = t
    }
    setUseStrictShallowCopy(t) {
        this.useStrictShallowCopy_ = t
    }
    setUseStrictIteration(t) {
        this.useStrictIteration_ = t
    }
    shouldUseStrictIteration() {
        return this.useStrictIteration_
    }
    applyPatches(t, r) {
        let s;
        for (s = r.length - 1; s >= 0; s--) {
            const a = r[s];
            if (a.path.length === 0 && a.op === "replace") {
                t = a.value;
                break
            }
        }
        s > -1 && (r = r.slice(s + 1));
        const i = Md(jS).applyPatches_;
        return uc(t) ? i(t, r) : this.produce(t, a => i(a, r))
    }
};

function ES(e, t, r, s) {
    const [i, a] = Oy(t) ? Md(B_).proxyMap_(t, r) : Ay(t) ? Md(B_).proxySet_(t, r) : mae(t, r);
    return ((r == null ? void 0 : r.scope_) ?? E$()).drafts_.push(i), a.callbacks_ = (r == null ? void 0 : r.callbacks_) ?? [], a.key_ = s, r && s !== void 0 ? hae(r, a, s) : a.callbacks_.push(function(d) {
        var m;
        (m = d.mapSetPlugin_) == null || m.fixSetContents(a);
        const {
            patchPlugin_: h
        } = d;
        a.modified_ && h && h.generatePatches_(a, [], d)
    }), i
}

function gl(e) {
    return uc(e) || Rl(10, e), P$(e)
}

