var RJ = class {
    constructor(e) {
        this.start = e.start, this.numCap = e.numCap, this.inst = new Array(e.inst.length);
        for (let t = 0; t < e.inst.length; t++) {
            const r = e.inst[t],
                s = new Le(r.op);
            s.out = r.out, s.arg = r.arg, s.runes = r.runes ? r.runes.slice() : [], s.next = null, this.inst[t] = s
        }
    }
};
const IJ = e => {
        const t = new RJ(e);
        for (let r = 0; r < t.inst.length; r++) {
            const s = t.inst[r];
            if (s.op !== Le.ALT && s.op !== Le.ALT_MATCH) continue;
            let i = "out",
                a = "arg",
                o = t.inst[s[a]];
            if (o.op !== Le.ALT && o.op !== Le.ALT_MATCH && (i = "arg", a = "out", o = t.inst[s[a]], o.op !== Le.ALT && o.op !== Le.ALT_MATCH)) continue;
            const u = t.inst[s[i]];
            if (u.op === Le.ALT || u.op === Le.ALT_MATCH) continue;
            let d = "out",
                h = "arg",
                m = !1;
            o.out === r ? m = !0 : o.arg === r && (m = !0, d = "arg", h = "out"), m && (o[d] = s[i]), s[i] === o[d] && (s[a] = o[h])
        }
        return t
    },
    FJ = e => {
        if (e.inst.length >= 1e3) return null;
        const t = new RA(e.inst.length),
            r = new RA(e.inst.length),
            s = new Array(e.inst.length),
            i = new Array(e.inst.length).fill(!1),
            a = o => {
                let u = !0;
                const d = e.inst[o];
                if (r.contains(o)) return !0;
                switch (r.insert(o), d.op) {
                    case Le.ALT:
                    case Le.ALT_MATCH: {
                        u = a(d.out) && a(d.arg);
                        let h = i[d.out],
                            m = i[d.arg];
                        if (h && m) return !1;
                        if (m) {
                            const _ = d.out;
                            d.out = d.arg, d.arg = _;
                            const b = h;
                            h = m, m = b
                        }
                        h && (i[o] = !0, d.op = Le.ALT_MATCH);
                        const x = s[d.out] || [],
                            g = s[d.arg] || [],
                            B = LJ(x, g, d.out, d.arg);
                        if (!B) return !1;
                        s[o] = B.merged, d.next = new Uint32Array(B.next);
                        break
                    }
                    case Le.CAPTURE:
                    case Le.EMPTY_WIDTH:
                    case Le.NOP:
                        u = a(d.out), i[o] = i[d.out], s[o] = s[d.out] ? s[d.out].slice() : [], d.next = new Uint32Array(Math.floor(s[o].length / 2) + 1).fill(d.out);
                        break;
                    case Le.MATCH:
                    case Le.FAIL:
                        i[o] = d.op === Le.MATCH;
                        break;
                    case Le.RUNE: {
                        if (i[o] = !1, d.next && d.next.length > 0) break;
                        if (t.insert(d.out), !d.runes || d.runes.length === 0) {
                            s[o] = [], d.next = new Uint32Array([d.out]);
                            break
                        }
                        let h = [];
                        if (d.runes.length === 1 && (d.arg & Ge.FOLD_CASE) !== 0) {
                            const m = d.runes[0];
                            h.push(m, m);
                            for (let x = ot.simpleFold(m); x !== m; x = ot.simpleFold(x)) h.push(x, x);
                            h.sort((x, g) => x - g)
                        } else
                            for (let m = 0; m < d.runes.length; m++) h.push(d.runes[m]);
                        s[o] = h, d.next = new Uint32Array(Math.floor(h.length / 2) + 1).fill(d.out), d.op = Le.RUNE;
                        break
                    }
                    case Le.RUNE1: {
                        if (i[o] = !1, d.next && d.next.length > 0) break;
                        t.insert(d.out);
                        let h = [];
                        if ((d.arg & Ge.FOLD_CASE) !== 0) {
                            const m = d.runes[0];
                            h.push(m, m);
                            for (let x = ot.simpleFold(m); x !== m; x = ot.simpleFold(x)) h.push(x, x);
                            h.sort((x, g) => x - g)
                        } else h.push(d.runes[0], d.runes[0]);
                        s[o] = h, d.next = new Uint32Array(Math.floor(h.length / 2) + 1).fill(d.out), d.op = Le.RUNE;
                        break
                    }
                    case Le.RUNE_ANY:
                        if (i[o] = !1, d.next && d.next.length > 0) break;
                        t.insert(d.out), s[o] = [0, ot.MAX_RUNE], d.next = new Uint32Array([d.out]);
                        break;
                    case Le.RUNE_ANY_NOT_NL:
                        if (i[o] = !1, d.next && d.next.length > 0) break;
                        t.insert(d.out), s[o] = [0, 9, 11, ot.MAX_RUNE], d.next = new Uint32Array(Math.floor(s[o].length / 2) + 1).fill(d.out);
                        break
                }
                return u
            };
        for (t.clear(), t.insert(e.start); !t.empty();)
            if (r.clear(), !a(t.next())) return null;
        for (let o = 0; o < e.inst.length; o++) s[o] && (e.inst[o].runes = s[o]);
        return e
    },
    $J = (e, t) => {
        for (let r = 0; r < t.inst.length; r++) {
            const s = t.inst[r];
            switch (s.op) {
                case Le.ALT:
                case Le.ALT_MATCH:
                case Le.RUNE:
                    break;
                case Le.CAPTURE:
                case Le.EMPTY_WIDTH:
                case Le.NOP:
                case Le.MATCH:
                case Le.FAIL:
                    e.inst[r].next = null;
                    break;
                case Le.RUNE1:
                case Le.RUNE_ANY:
                case Le.RUNE_ANY_NOT_NL:
                    e.inst[r].next = null, e.inst[r].op = s.op, e.inst[r].runes = s.runes ? s.runes.slice() : [];
                    break
            }
        }
    };
