var DJ = class {
        constructor(e, t, r = []) {
            this.nfaStates = e, this.isMatch = t, this.matchIDs = r, this.nextLatin1 = new Array(ot.MAX_LATIN1 + 1).fill(null), this.nextLatin1Anchored = new Array(ot.MAX_LATIN1 + 1).fill(null), this.transKeys = [], this.transVals = [], this.lastSeen = 0
        }
    },
    tc, OJ = (tc = class {
        constructor(t, r = 8388608) {
            this.prog = t, this.stateCache = new Map, this.stateCount = 0, this.startState = null, this.stateLimit = Math.max(1, Math.floor(r / tc.STATE_MEMORY_ESTIMATE)), this.cacheClears = 0, this.failed = !1, this.clock = 0
        }
        computeClosure(t) {
            const r = new Set,
                s = [...t];
            let i = !1;
            const a = [];
            for (; s.length > 0;) {
                const u = s.pop();
                if (r.has(u)) continue;
                r.add(u);
                const d = this.prog.getInst(u);
                switch (d.op) {
                    case Le.MATCH:
                        i = !0, a.includes(d.arg) || a.push(d.arg);
                        break;
                    case Le.ALT:
                    case Le.ALT_MATCH:
                        s.push(d.out), s.push(d.arg);
                        break;
                    case Le.NOP:
                    case Le.CAPTURE:
                        s.push(d.out);
                        break;
                    case Le.EMPTY_WIDTH:
                    case Le.LB_WRITE:
                    case Le.LB_CHECK:
                        return null
                }
            }
            const o = Int32Array.from(r).sort();
            return a.sort((u, d) => u - d), {
                pcs: o,
                isMatch: i,
                matchIDs: a
            }
        }
        getState(t) {
            const r = this.computeClosure(t);
            if (!r) return null;
            const s = r.pcs,
                i = LA(s);
            let a = this.stateCache.get(i);
            if (a)
                for (let u = 0; u < a.length; u++) {
                    const d = a[u];
                    if (EJ(d.nfaStates, s)) return d.lastSeen = ++this.clock, d
                } else a = [], this.stateCache.set(i, a);
            if (this.failed) return null;
            if (this.stateCount >= this.stateLimit) {
                if (this.cacheClears++, this.cacheClears >= tc.MAX_CACHE_CLEARS) return this.failed = !0, this.stateCache.clear(), this.stateCount = 0, this.startState = null, null;
                this.evictCache(), a = this.stateCache.get(i), a || (a = [], this.stateCache.set(i, a))
            }
            const o = new DJ(s, r.isMatch, r.matchIDs);
            return o.lastSeen = ++this.clock, a.push(o), this.stateCount++, o
        }
        evictCache() {
            const t = [];
            for (const o of this.stateCache.values())
                for (let u = 0; u < o.length; u++) t.push(o[u]);
            t.sort((o, u) => o.lastSeen - u.lastSeen);
            const r = Math.max(1, Math.floor(this.stateLimit / 2)),
                s = t.length - r,
                i = t.slice(s),
                a = new Set(i);
            this.stateCache.clear(), this.stateCount = 0;
            for (let o = 0; o < i.length; o++) {
                const u = i[o];
                u.nextLatin1.fill(null), u.nextLatin1Anchored.fill(null), u.transKeys.length = 0, u.transVals.length = 0;
                const d = LA(u.nfaStates);
                let h = this.stateCache.get(d);
                h || (h = [], this.stateCache.set(d, h)), h.push(u), this.stateCount++
            }
            this.startState && !a.has(this.startState) && (this.startState = null)
        }
        step(t, r, s) {
            if (r <= ot.MAX_LATIN1)
                if (s === Ge.UNANCHORED) {
                    const o = t.nextLatin1[r];
                    if (o !== null) return o
                } else {
                    const o = t.nextLatin1Anchored[r];
                    if (o !== null) return o
                }
            else {
                const o = r + (s === Ge.UNANCHORED ? 0 : ot.MAX_RUNE + 1),
                    u = t.transKeys,
                    d = u.length;
                for (let h = 0; h < d; h++)
                    if (u[h] === o) return t.transVals[h]
            }
            const i = [];
            for (let o = 0; o < t.nfaStates.length; o++) {
                const u = t.nfaStates[o],
                    d = this.prog.getInst(u);
                Le.isRuneOp(d.op) && d.matchRune(r) && i.push(d.out)
            }
            s === Ge.UNANCHORED && i.push(this.prog.start);
            const a = this.getState(i);
            if (r <= ot.MAX_LATIN1) s === Ge.UNANCHORED ? t.nextLatin1[r] = a : t.nextLatin1Anchored[r] = a;
            else {
                const o = r + (s === Ge.UNANCHORED ? 0 : ot.MAX_RUNE + 1);
                t.transKeys.push(o), t.transVals.push(a)
            }
            return a
        }
        match(t, r, s) {
            if ((s === Ge.ANCHOR_START || s === Ge.ANCHOR_BOTH) && r !== 0) return !1;
            if (!this.startState && (this.startState = this.getState([this.prog.start]), !this.startState)) return null;
            let i = t.endPos(),
                a = this.startState;
            if (a.isMatch)
                if (s === Ge.ANCHOR_BOTH) {
                    if (r === i) return !0
                } else return !0;
            let o = r;
            for (; o < i;) {
                const u = t.step(o),
                    d = u >> 3,
                    h = u & 7;
                if (h === 0) break;
                if (a = s === Ge.UNANCHORED && d <= ot.MAX_LATIN1 && a.nextLatin1[d] || this.step(a, d, s), a === null) return null;
                if (a.lastSeen = ++this.clock, a.isMatch)
                    if (s === Ge.ANCHOR_BOTH) {
                        if (o + h === i) return !0
                    } else return !0;
                if (a.nfaStates.length === 0 && s !== Ge.UNANCHORED) return !1;
                o += h
            }
            return !1
        }
        matchSet(t, r, s) {
            if ((s === Ge.ANCHOR_START || s === Ge.ANCHOR_BOTH) && r !== 0) return [];
            if (!this.startState && (this.startState = this.getState([this.prog.start]), !this.startState)) return null;
            let i = t.endPos(),
                a = this.startState;
            const o = new Set,
                u = (h, m) => {
                    h.isMatch && (s === Ge.ANCHOR_BOTH ? m === i && h.matchIDs.forEach(x => o.add(x)) : h.matchIDs.forEach(x => o.add(x)))
                };
            u(a, r);
            let d = r;
            for (; d < i;) {
                const h = t.step(d),
                    m = h >> 3,
                    x = h & 7;
                if (x === 0) break;
                if (a = s === Ge.UNANCHORED && m <= ot.MAX_LATIN1 && a.nextLatin1[m] || this.step(a, m, s), a === null) return null;
                if (a.lastSeen = ++this.clock, d += x, u(a, d), a.nfaStates.length === 0 && s !== Ge.UNANCHORED) break
            }
            return Array.from(o).sort((h, m) => h - m)
        }
    }, Ye(tc, "MAX_CACHE_CLEARS", 5), Ye(tc, "STATE_MEMORY_ESTIMATE", 838), tc);
const AJ = 32,
    TJ = 500,
    x0 = 256,
    PJ = 256 * 1024;
