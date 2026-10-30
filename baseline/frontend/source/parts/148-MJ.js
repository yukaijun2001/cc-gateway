var MJ = class {
    constructor() {
        this.end = 0, this.cap = new Int32Array(0), this.matchcap = new Int32Array(0), this.ncap = 0, this.jobPc = new Int32Array(x0), this.jobArg = new Uint8Array(x0), this.jobPos = new Int32Array(x0), this.jobLen = 0, this.visited = new Uint32Array(0)
    }
    reset(e, t, r) {
        this.end = t, this.jobLen = 0, this.ncap = r;
        const s = e.numInst() * (t + 1) + AJ - 1 >>> 5;
        this.visited.length < s ? this.visited = new Uint32Array(s) : this.visited.fill(0, 0, s), this.cap.length < r ? this.cap = new Int32Array(r).fill(-1) : this.cap.fill(-1, 0, r), this.matchcap.length < r ? this.matchcap = new Int32Array(r).fill(-1) : this.matchcap.fill(-1, 0, r)
    }
    shouldVisit(e, t) {
        const r = e * (this.end + 1) + t,
            s = r >>> 5,
            i = 1 << (r & 31);
        return (this.visited[s] & i) !== 0 ? !1 : (this.visited[s] |= i, !0)
    }
    push(e, t, r, s) {
        if (e.prog.getInst(t).op !== Le.FAIL && (s || this.shouldVisit(t, r))) {
            if (this.jobLen >= this.jobPc.length) {
                const i = this.jobPc.length * 2,
                    a = new Int32Array(i);
                a.set(this.jobPc), this.jobPc = a;
                const o = new Uint8Array(i);
                o.set(this.jobArg), this.jobArg = o;
                const u = new Int32Array(i);
                u.set(this.jobPos), this.jobPos = u
            }
            this.jobPc[this.jobLen] = t, this.jobArg[this.jobLen] = s ? 1 : 0, this.jobPos[this.jobLen] = r, this.jobLen++
        }
    }
    tryBacktrack(e, t, r, s, i) {
        const a = e.longest;
        for (this.push(e, r, s, !1); this.jobLen > 0;) {
            this.jobLen--;
            let o = this.jobPc[this.jobLen],
                u = this.jobArg[this.jobLen] === 1,
                d = this.jobPos[this.jobLen],
                h = !0;
            for (; !(!h && !this.shouldVisit(o, d));) {
                h = !1;
                const m = e.prog.getInst(o);
                switch (m.op) {
                    case Le.FAIL:
                        throw new Vp("unexpected InstFail");
                    case Le.ALT:
                        if (u) {
                            u = !1, o = m.arg;
                            continue
                        } else {
                            this.push(e, o, d, !0), o = m.out;
                            continue
                        }
                    case Le.ALT_MATCH: {
                        const x = e.prog.getInst(m.out);
                        if (Le.isRuneOp(x.op)) {
                            this.push(e, m.arg, d, !1), o = m.arg, d = this.end;
                            continue
                        }
                        this.push(e, m.out, this.end, !1), o = m.out;
                        continue
                    }
                    case Le.RUNE: {
                        const x = t.step(d);
                        if (x === qi.EOF() || !m.matchRune(x >> 3)) break;
                        d += x & 7, o = m.out;
                        continue
                    }
                    case Le.RUNE1: {
                        const x = t.step(d);
                        if (x === qi.EOF() || x >> 3 !== m.runes[0]) break;
                        d += x & 7, o = m.out;
                        continue
                    }
                    case Le.RUNE_ANY_NOT_NL: {
                        const x = t.step(d);
                        if (x === qi.EOF() || x >> 3 === 10) break;
                        d += x & 7, o = m.out;
                        continue
                    }
                    case Le.RUNE_ANY: {
                        const x = t.step(d);
                        if (x === qi.EOF()) break;
                        d += x & 7, o = m.out;
                        continue
                    }
                    case Le.CAPTURE:
                        if (u) {
                            this.cap[m.arg] = d;
                            break
                        } else {
                            m.arg < this.ncap && (this.push(e, o, this.cap[m.arg], !0), this.cap[m.arg] = d), o = m.out;
                            continue
                        }
                    case Le.EMPTY_WIDTH: {
                        const x = t.context(d);
                        if ((m.arg & ~x) !== 0) break;
                        o = m.out;
                        continue
                    }
                    case Le.NOP:
                        o = m.out;
                        continue;
                    case Le.MATCH: {
                        if (i === Ge.ANCHOR_BOTH && d !== this.end) break;
                        if (this.ncap === 0) return !0;
                        this.ncap > 1 && (this.cap[1] = d);
                        const x = this.matchcap[1];
                        if ((x === -1 || a && d > 0 && d > x) && this.matchcap.set(this.cap), !a || d === this.end) return !0;
                        break
                    }
                    case Le.LB_WRITE:
                    case Le.LB_CHECK:
                        throw new Vp("Backtracker cannot evaluate Lookbehind instructions");
                    default:
                        throw new Vp("bad inst")
                }
                break
            }
        }
        return a && this.matchcap.length > 1 && this.matchcap[1] >= 0
    }
};
const Nv = [];
