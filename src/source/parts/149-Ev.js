var Ev = class R4 {
        static shouldBacktrack(t) {
            return t.numInst() <= TJ
        }
        static maxBitStateLen(t) {
            return R4.shouldBacktrack(t) ? Math.floor(PJ / t.numInst()) : 0
        }
        static execute(t, r, s, i, a) {
            const o = t.cond;
            if (o === Dt.EMPTY_ALL || (i === Ge.ANCHOR_START || i === Ge.ANCHOR_BOTH) && s !== 0 || (o & Dt.EMPTY_BEGIN_TEXT) !== 0 && s !== 0) return null;
            const u = Nv.length > 0 ? Nv.pop() : new MJ,
                d = r.endPos();
            u.reset(t.prog, d, a);
            let h = !1;
            if ((o & Dt.EMPTY_BEGIN_TEXT) !== 0 || i === Ge.ANCHOR_START || i === Ge.ANCHOR_BOTH) u.ncap > 0 && (u.cap[0] = s), u.tryBacktrack(t, r, t.prog.start, s, i) && (h = !0);
            else {
                let x = -1;
                for (; s <= d && x !== 0; s += x) {
                    if (t.prefix.length > 0) {
                        const B = r.index(t, s);
                        if (B < 0) break;
                        s += B
                    }
                    if (u.ncap > 0 && (u.cap[0] = s), u.tryBacktrack(t, r, t.prog.start, s, i)) {
                        h = !0;
                        break
                    }
                    const g = r.step(s);
                    x = g === qi.EOF() ? 0 : g & 7
                }
            }
            if (!h) return Nv.push(u), null;
            const m = a === 0 ? [] : Dt.toArray(u.matchcap.subarray(0, a));
            return Nv.push(u), m
        }
    },
    RA = class {
        constructor(e) {
            this.sparse = new Uint32Array(e), this.dense = new Uint32Array(e), this.size = 0, this.nextIndex = 0
        }
        empty() {
            return this.nextIndex >= this.size
        }
        next() {
            return this.dense[this.nextIndex++]
        }
        clear() {
            this.size = 0, this.nextIndex = 0
        }
        contains(e) {
            return e < this.sparse.length && this.sparse[e] < this.size && this.dense[this.sparse[e]] === e
        }
        insert(e) {
            this.contains(e) || this.insertNew(e)
        }
        insertNew(e) {
            e >= this.sparse.length || (this.sparse[e] = this.size, this.dense[this.size] = e, this.size++)
        }
    };
const LJ = (e, t, r, s) => {
    const i = e.length,
        a = t.length;
    let o = 0,
        u = 0;
    const d = [],
        h = [];
    let m = !0,
        x = -1;
    const g = B => {
        const _ = B ? e : t,
            b = B ? o : u,
            y = B ? r : s;
        return x > 0 && _[b] <= d[x] ? !1 : (d.push(_[b], _[b + 1]), B ? o += 2 : u += 2, x += 2, h.push(y), !0)
    };
    for (; o < i || u < a;)
        if (u >= a ? m = g(!0) : o >= i || t[u] < e[o] ? m = g(!1) : m = g(!0), !m) return null;
    return {
        merged: d,
        next: h
    }
};
