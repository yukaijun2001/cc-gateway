var tu = class hu {
        static charClassToString(t, r) {
            let s = "[";
            for (let i = 0; i < r; i += 2) {
                i > 0 && (s += " ");
                const a = t[i],
                    o = t[i + 1];
                a === o ? s += `0x${a.toString(16)}` : s += `0x${a.toString(16)}-0x${o.toString(16)}`
            }
            return s += "]", s
        }
        static cmp(t, r, s, i) {
            const a = t[r] - s;
            return a !== 0 ? a : i - t[r + 1]
        }
        static qsortIntPair(t, r, s) {
            const i = ((r + s) / 2 | 0) & -2,
                a = t[i],
                o = t[i + 1];
            let u = r,
                d = s;
            for (; u <= d;) {
                for (; u < s && hu.cmp(t, u, a, o) < 0;) u += 2;
                for (; d > r && hu.cmp(t, d, a, o) > 0;) d -= 2;
                if (u <= d) {
                    if (u !== d) {
                        let h = t[u];
                        t[u] = t[d], t[d] = h, h = t[u + 1], t[u + 1] = t[d + 1], t[d + 1] = h
                    }
                    u += 2, d -= 2
                }
            }
            r < d && hu.qsortIntPair(t, r, d), u < s && hu.qsortIntPair(t, u, s)
        }
        constructor(t = Dt.emptyInts()) {
            this.r = t, this.len = t.length
        }
        toArray() {
            return this.len === this.r.length ? this.r : this.r.slice(0, this.len)
        }
        cleanClass() {
            if (this.len < 4) return this;
            hu.qsortIntPair(this.r, 0, this.len - 2);
            let t = 2;
            for (let r = 2; r < this.len; r += 2) {
                const s = this.r[r],
                    i = this.r[r + 1];
                if (s <= this.r[t - 1] + 1) {
                    i > this.r[t - 1] && (this.r[t - 1] = i);
                    continue
                }
                this.r[t] = s, this.r[t + 1] = i, t += 2
            }
            return this.len = t, this
        }
        appendLiteral(t, r) {
            return (r & Ge.FOLD_CASE) !== 0 ? this.appendFoldedRange(t, t) : this.appendRange(t, t)
        }
        appendRange(t, r) {
            if (this.len > 0) {
                for (let s = 2; s <= 4; s += 2)
                    if (this.len >= s) {
                        const i = this.r[this.len - s],
                            a = this.r[this.len - s + 1];
                        if (t <= a + 1 && i <= r + 1) return t < i && (this.r[this.len - s] = t), r > a && (this.r[this.len - s + 1] = r), this
                    }
            }
            return this.r[this.len++] = t, this.r[this.len++] = r, this
        }
        appendFoldedRange(t, r) {
            if (t <= ot.MIN_FOLD && r >= ot.MAX_FOLD) return this.appendRange(t, r);
            if (r < ot.MIN_FOLD || t > ot.MAX_FOLD) return this.appendRange(t, r);
            t < ot.MIN_FOLD && (this.appendRange(t, ot.MIN_FOLD - 1), t = ot.MIN_FOLD), r > ot.MAX_FOLD && (this.appendRange(ot.MAX_FOLD + 1, r), r = ot.MAX_FOLD);
            for (let s = t; s <= r; s++) {
                this.appendRange(s, s);
                for (let i = ot.simpleFold(s); i !== s; i = ot.simpleFold(i)) this.appendRange(i, i)
            }
            return this
        }
        appendClass(t) {
            for (let r = 0; r < t.length; r += 2) this.appendRange(t[r], t[r + 1]);
            return this
        }
        appendFoldedClass(t) {
            for (let r = 0; r < t.length; r += 2) this.appendFoldedRange(t[r], t[r + 1]);
            return this
        }
        appendNegatedClass(t) {
            let r = 0;
            for (let s = 0; s < t.length; s += 2) {
                const i = t[s],
                    a = t[s + 1];
                r <= i - 1 && this.appendRange(r, i - 1), r = a + 1
            }
            return r <= ot.MAX_RUNE && this.appendRange(r, ot.MAX_RUNE), this
        }
        appendTable(t) {
            for (let r = 0; r < t.length; ++r) {
                const s = t.getLo(r),
                    i = t.getHi(r),
                    a = t.getStride(r);
                if (a === 1) {
                    this.appendRange(s, i);
                    continue
                }
                for (let o = s; o <= i; o += a) this.appendRange(o, o)
            }
            return this
        }
        appendNegatedTable(t) {
            let r = 0;
            for (let s = 0; s < t.length; ++s) {
                const i = t.getLo(s),
                    a = t.getHi(s),
                    o = t.getStride(s);
                if (o === 1) {
                    r <= i - 1 && this.appendRange(r, i - 1), r = a + 1;
                    continue
                }
                for (let u = i; u <= a; u += o) r <= u - 1 && this.appendRange(r, u - 1), r = u + 1
            }
            return r <= ot.MAX_RUNE && this.appendRange(r, ot.MAX_RUNE), this
        }
        appendTableWithSign(t, r) {
            return r < 0 ? this.appendNegatedTable(t) : this.appendTable(t)
        }
        negateClass() {
            let t = 0,
                r = 0;
            for (let s = 0; s < this.len; s += 2) {
                const i = this.r[s],
                    a = this.r[s + 1];
                t <= i - 1 && (this.r[r] = t, this.r[r + 1] = i - 1, r += 2), t = a + 1
            }
            return this.len = r, t <= ot.MAX_RUNE && (this.r[this.len++] = t, this.r[this.len++] = ot.MAX_RUNE), this
        }
        appendClassWithSign(t, r) {
            return r < 0 ? this.appendNegatedClass(t) : this.appendClass(t)
        }
        appendGroup(t, r) {
            let s = t.cls;
            return r && (s = new hu().appendFoldedClass(s).cleanClass().toArray()), this.appendClassWithSign(s, t.sign)
        }
        toString() {
            return hu.charClassToString(this.r, this.len)
        }
    },
    qJ = class {
        constructor(e) {
            this.str = e, this.position = 0
        }
        pos() {
            return this.position
        }
        rewindTo(e) {
            this.position = e
        }
        more() {
            return this.position < this.str.length
        }
        peek() {
            return this.str.codePointAt(this.position)
        }
        skip(e) {
            this.position += e
        }
        skipString(e) {
            this.position += e.length
        }
        pop() {
            const e = this.str.codePointAt(this.position);
            return this.position += Dt.charCount(e), e
        }
        lookingAt(e) {
            return this.str.startsWith(e, this.position)
        }
        rest() {
            return this.str.substring(this.position)
        }
        from(e) {
            return this.str.substring(e, this.position)
        }
        toString() {
            return this.rest()
        }
    },
    et, KJ = (et = class {
        static unicodeTable(t) {
            return t === "Any" ? {
                tab: et.ANY_TABLE,
                fold: et.ANY_TABLE,
                sign: 1
            } : t === "Ascii" ? {
                tab: et.ASCII_TABLE,
                fold: et.ASCII_FOLD_TABLE,
                sign: 1
            } : t === "Assigned" ? {
                tab: fa.CATEGORIES.get("Cn"),
                fold: fa.CATEGORIES.get("Cn"),
                sign: -1
            } : t === "Lc" ? {
                tab: fa.CATEGORIES.get("LC"),
                fold: fa.FOLD_CATEGORIES.get("LC"),
                sign: 1
            } : fa.CATEGORIES.has(t) ? {
                tab: fa.CATEGORIES.get(t),
                fold: fa.FOLD_CATEGORIES.get(t),
                sign: 1
            } : fa.SCRIPTS.has(t) ? {
                tab: fa.SCRIPTS.get(t),
                fold: fa.FOLD_SCRIPT.get(t),
                sign: 1
            } : null
        }
        static minFoldRune(t) {
            if (t < ot.MIN_FOLD || t > ot.MAX_FOLD) return t;
            let r = t;
            const s = t;
            for (t = ot.simpleFold(t); t !== s; t = ot.simpleFold(t)) r > t && (r = t);
            return r
        }
        static leadingRegexp(t) {
            if (t.op === me.Op.EMPTY_MATCH) return null;
            if (t.op === me.Op.CONCAT && t.subs.length > 0) {
                const r = t.subs[0];
                return r.op === me.Op.EMPTY_MATCH ? null : r
            }
            return t
        }
        static literalRegexp(t, r) {
            const s = new me(me.Op.LITERAL);
            return s.flags = r, s.runes = Dt.stringToRunes(t), s
        }
        static parse(t, r) {
            return new et(t, r).parseInternal()
        }
        static parseRepeat(t) {
            const r = t.pos();
            if (!t.more() || !t.lookingAt("{")) return -1;
            t.skip(1);
            const s = et.parseInt(t);
            if (s === -1 || !t.more()) return -1;
            let i;
            if (!t.lookingAt(",")) i = s;
            else {
                if (t.skip(1), !t.more()) return -1;
                if (t.lookingAt("}")) i = -1;
                else if ((i = et.parseInt(t)) === -1) return -1
            }
            if (!t.more() || !t.lookingAt("}")) return -1;
            if (t.skip(1), s < 0 || s > 1e3 || i === -2 || i > 1e3 || i >= 0 && s > i) throw new kn(et.ERR_INVALID_REPEAT_SIZE, t.from(r));
            return s << 16 | i & ot.MAX_BMP
        }
        static isValidCaptureName(t) {
            if (t.length === 0) return !1;
            for (let r = 0; r < t.length; r++) {
                const s = t.codePointAt(r);
                if (s !== Pe.CODES.get("_") && !Dt.isalnum(s)) return !1
            }
            return !0
        }
        static parseInt(t) {
            const r = t.pos();
            for (; t.more() && t.peek() >= Pe.CODES.get("0") && t.peek() <= Pe.CODES.get("9");) t.skip(1);
            const s = t.from(r);
            return s.length === 0 || s.length > 1 && s.codePointAt(0) === Pe.CODES.get("0") ? -1 : s.length > 8 ? -2 : parseInt(s, 10)
        }
        static isCharClass(t) {
            return t.op === me.Op.LITERAL && t.runes.length === 1 || t.op === me.Op.CHAR_CLASS || t.op === me.Op.ANY_CHAR_NOT_NL || t.op === me.Op.ANY_CHAR
        }
        static matchRune(t, r) {
            switch (t.op) {
                case me.Op.LITERAL:
                    return t.runes.length === 1 && t.runes[0] === r;
                case me.Op.CHAR_CLASS:
                    for (let s = 0; s < t.runes.length; s += 2)
                        if (t.runes[s] <= r && r <= t.runes[s + 1]) return !0;
                    return !1;
                case me.Op.ANY_CHAR_NOT_NL:
                    return r !== Pe.CODES.get(`
`);
                case me.Op.ANY_CHAR:
                    return !0
            }
            return !1
        }
        static mergeCharClass(t, r) {
            switch (t.op) {
                case me.Op.ANY_CHAR:
                    break;
                case me.Op.ANY_CHAR_NOT_NL:
                    et.matchRune(r, Pe.CODES.get(`
`)) && (t.op = me.Op.ANY_CHAR);
                    break;
                case me.Op.CHAR_CLASS:
                    r.op === me.Op.LITERAL ? t.runes = new tu(t.runes).appendLiteral(r.runes[0], r.flags).toArray() : t.runes = new tu(t.runes).appendClass(r.runes).toArray();
                    break;
                case me.Op.LITERAL:
                    if (r.runes[0] === t.runes[0] && r.flags === t.flags) break;
                    t.op = me.Op.CHAR_CLASS, t.runes = new tu().appendLiteral(t.runes[0], t.flags).appendLiteral(r.runes[0], r.flags).toArray();
                    break
            }
        }
        static parseEscape(t) {
            const r = t.pos();
            if (t.skip(1), !t.more()) throw new kn(et.ERR_TRAILING_BACKSLASH);
            let s = t.pop();
            e: switch (s) {
                case Pe.CODES.get("1"):
                case Pe.CODES.get("2"):
                case Pe.CODES.get("3"):
                case Pe.CODES.get("4"):
                case Pe.CODES.get("5"):
                case Pe.CODES.get("6"):
                case Pe.CODES.get("7"):
                    if (!t.more() || t.peek() < Pe.CODES.get("0") || t.peek() > Pe.CODES.get("7")) break;
                case Pe.CODES.get("0"): {
                    let i = s - Pe.CODES.get("0");
                    for (let a = 1; a < 3 && !(!t.more() || t.peek() < Pe.CODES.get("0") || t.peek() > Pe.CODES.get("7")); a++) i = i * 8 + t.peek() - Pe.CODES.get("0"), t.skip(1);
                    return i
                }
                case Pe.CODES.get("x"): {
                    if (!t.more()) break;
                    if (s = t.pop(), s === Pe.CODES.get("{")) {
                        let o = 0,
                            u = 0;
                        for (;;) {
                            if (!t.more()) break e;
                            if (s = t.pop(), s === Pe.CODES.get("}")) break;
                            const d = Dt.unhex(s);
                            if (d < 0 || (u = u * 16 + d, u > ot.MAX_RUNE)) break e;
                            o++
                        }
                        if (o === 0) break e;
                        return u
                    }
                    const i = Dt.unhex(s);
                    if (!t.more()) break;
                    s = t.pop();
                    const a = Dt.unhex(s);
                    if (i < 0 || a < 0) break;
                    return i * 16 + a
                }
                case Pe.CODES.get("a"):
                    return Pe.CODES.get("\x07");
                case Pe.CODES.get("f"):
                    return Pe.CODES.get("\f");
                case Pe.CODES.get("n"):
                    return Pe.CODES.get(`
`);
                case Pe.CODES.get("r"):
                    return Pe.CODES.get("\r");
                case Pe.CODES.get("t"):
                    return Pe.CODES.get("	");
                case Pe.CODES.get("v"):
                    return Pe.CODES.get("\v");
                default:
                    if (s <= ot.MAX_ASCII && !Dt.isalnum(s)) return s;
                    break
            }
            throw new kn(et.ERR_INVALID_ESCAPE, t.from(r))
        }
        static parseClassChar(t, r) {
            if (!t.more()) throw new kn(et.ERR_MISSING_BRACKET, t.from(r));
            return t.lookingAt("\\") ? et.parseEscape(t) : t.pop()
        }
        static concatRunes(t, r) {
            for (let s = 0; s < r.length; s++) t.push(r[s]);
            return t
        }
        static hasCapture(t) {
            if (t === null) return !1;
            if (t.op === me.Op.CAPTURE) return !0;
            if (t.subs) {
                for (let r of t.subs)
                    if (et.hasCapture(r)) return !0
            }
            return !1
        }
        constructor(t, r = 0) {
            this.wholeRegexp = t, this.flags = r, this.numCap = 0, this.namedGroups = Object.create(null), this.stack = [], this.free = null, this.numRegexp = 0, this.numRunes = 0, this.repeats = 0, this.height = null, this.size = null, this.nlb = 0
        }
        newRegexp(t) {
            let r = this.free;
            return r !== null && r.subs !== null && r.subs.length > 0 ? (this.free = r.subs[0], r.reinit(), r.op = t) : (r = new me(t), this.numRegexp += 1), r
        }
        reuse(t) {
            this.height !== null && this.height.has(t) && this.height.delete(t), t.subs !== null && t.subs.length > 0 && (t.subs[0] = this.free), this.free = t
        }
        checkLimits(t) {
            if (this.numRunes > et.MAX_RUNES) throw new kn(et.ERR_LARGE);
            this.checkSize(t), this.checkHeight(t)
        }
        checkSize(t) {
            if (this.size === null) {
                if (this.repeats === 0 && (this.repeats = 1), t.op === me.Op.REPEAT) {
                    let r = t.max;
                    r === -1 && (r = t.min), r <= 0 && (r = 1), r > Math.floor(et.MAX_SIZE / this.repeats) ? this.repeats = et.MAX_SIZE : this.repeats *= r
                }
                if (this.numRegexp < Math.floor(et.MAX_SIZE / this.repeats)) return;
                this.size = new Map;
                for (let r of this.stack) this.checkSize(r)
            }
            if (this.calcSize(t, !0) > et.MAX_SIZE) throw new kn(et.ERR_LARGE)
        }
        calcSize(t, r = !1) {
            if (!r && this.size !== null && this.size.has(t)) return this.size.get(t);
            let s = 0;
            switch (t.op) {
                case me.Op.LITERAL:
                    s = t.runes.length;
                    break;
                case me.Op.PLB:
                case me.Op.NLB:
                case me.Op.CAPTURE:
                case me.Op.STAR:
                    s = 2 + this.calcSize(t.subs[0]);
                    break;
                case me.Op.PLUS:
                case me.Op.QUEST:
                    s = 1 + this.calcSize(t.subs[0]);
                    break;
                case me.Op.CONCAT:
                    for (let i of t.subs) s = s + this.calcSize(i);
                    break;
                case me.Op.ALTERNATE:
                    for (let i of t.subs) s = s + this.calcSize(i);
                    t.subs.length > 1 && (s = s + t.subs.length - 1);
                    break;
                case me.Op.REPEAT: {
                    let i = this.calcSize(t.subs[0]);
                    if (t.max === -1) {
                        t.min === 0 ? s = 2 + i : s = 1 + t.min * i;
                        break
                    }
                    s = t.max * i + (t.max - t.min);
                    break
                }
            }
            return s = Math.max(1, s), this.size === null && (this.size = new Map), this.size.set(t, s), s
        }
        checkHeight(t) {
            if (!(this.numRegexp < et.MAX_HEIGHT)) {
                if (this.height === null) {
                    this.height = new Map;
                    for (let r of this.stack) this.checkHeight(r)
                }
                if (this.calcHeight(t, !0) > et.MAX_HEIGHT) throw new kn(et.ERR_NESTING_DEPTH)
            }
        }
        calcHeight(t, r = !1) {
            if (!r && this.height !== null && this.height.has(t)) return this.height.get(t);
            let s = 1;
            for (let i of t.subs) {
                const a = this.calcHeight(i);
                s < 1 + a && (s = 1 + a)
            }
            return this.height === null && (this.height = new Map), this.height.set(t, s), s
        }
        pop() {
            return this.stack.pop()
        }
        popToPseudo() {
            const t = this.stack.length;
            let r = t;
            for (; r > 0 && !me.isPseudoOp(this.stack[r - 1].op);) r--;
            const s = this.stack.slice(r, t);
            return this.stack = this.stack.slice(0, r), s
        }
        push(t) {
            if (this.numRunes += t.runes.length, t.op === me.Op.CHAR_CLASS && t.runes.length === 2 && t.runes[0] === t.runes[1]) {
                if (this.maybeConcat(t.runes[0], this.flags & -2)) return null;
                t.op = me.Op.LITERAL, t.runes = [t.runes[0]], t.flags = this.flags & -2
            } else if (t.op === me.Op.CHAR_CLASS && t.runes.length === 4 && t.runes[0] === t.runes[1] && t.runes[2] === t.runes[3] && ot.simpleFold(t.runes[0]) === t.runes[2] && ot.simpleFold(t.runes[2]) === t.runes[0] || t.op === me.Op.CHAR_CLASS && t.runes.length === 2 && t.runes[0] + 1 === t.runes[1] && ot.simpleFold(t.runes[0]) === t.runes[1] && ot.simpleFold(t.runes[1]) === t.runes[0]) {
                if (this.maybeConcat(t.runes[0], this.flags | Ge.FOLD_CASE)) return null;
                t.op = me.Op.LITERAL, t.runes = [t.runes[0]], t.flags = this.flags | Ge.FOLD_CASE
            } else this.maybeConcat(-1, 0);
            return this.stack.push(t), this.checkLimits(t), t
        }
        maybeConcat(t, r) {
            const s = this.stack.length;
            if (s < 2) return !1;
            const i = this.stack[s - 1],
                a = this.stack[s - 2];
            return i.op !== me.Op.LITERAL || a.op !== me.Op.LITERAL || (i.flags & Ge.FOLD_CASE) !== (a.flags & Ge.FOLD_CASE) ? !1 : (a.runes = et.concatRunes(a.runes, i.runes), t >= 0 ? (i.runes = [t], i.flags = r, !0) : (this.pop(), this.reuse(i), !1))
        }
        newLiteral(t, r) {
            const s = this.newRegexp(me.Op.LITERAL);
            return s.flags = r, (r & Ge.FOLD_CASE) !== 0 && (t = et.minFoldRune(t)), s.runes = [t], s
        }
        literal(t) {
            this.push(this.newLiteral(t, this.flags))
        }
        op(t) {
            const r = this.newRegexp(t);
            return r.flags = this.flags, this.push(r)
        }
        repeat(t, r, s, i, a, o) {
            let u = this.flags;
            if ((u & Ge.PERL_X) !== 0 && (a.more() && a.lookingAt("?") && (a.skip(1), u ^= Ge.NON_GREEDY), o !== -1)) throw new kn(et.ERR_INVALID_REPEAT_OP, a.from(o));
            const d = this.stack.length;
            if (d === 0) throw new kn(et.ERR_MISSING_REPEAT_ARGUMENT, a.from(i));
            const h = this.stack[d - 1];
            if (me.isPseudoOp(h.op)) throw new kn(et.ERR_MISSING_REPEAT_ARGUMENT, a.from(i));
            const m = this.newRegexp(t);
            if (m.min = r, m.max = s, m.flags = u, m.subs = [h], this.stack[d - 1] = m, this.checkLimits(m), t === me.Op.REPEAT && (r >= 2 || s >= 2) && !this.repeatIsValid(m, 1e3)) throw new kn(et.ERR_INVALID_REPEAT_SIZE, a.from(i))
        }
        repeatIsValid(t, r) {
            if (t.op === me.Op.REPEAT) {
                let s = t.max;
                if (s === 0) return !0;
                if (s < 0 && (s = t.min), s > r) return !1;
                s > 0 && (r = Math.trunc(r / s))
            }
            for (let s of t.subs)
                if (!this.repeatIsValid(s, r)) return !1;
            return !0
        }
        concat() {
            this.maybeConcat(-1, 0);
            const t = this.popToPseudo();
            return t.length === 0 ? this.push(this.newRegexp(me.Op.EMPTY_MATCH)) : this.push(this.collapse(t, me.Op.CONCAT))
        }
        alternate() {
            const t = this.popToPseudo();
            return t.length > 0 && this.cleanAlt(t[t.length - 1]), t.length === 0 ? this.push(this.newRegexp(me.Op.NO_MATCH)) : this.push(this.collapse(t, me.Op.ALTERNATE))
        }
        cleanAlt(t) {
            t.op === me.Op.CHAR_CLASS && (t.runes = new tu(t.runes).cleanClass().toArray(), t.runes.length === 2 && t.runes[0] === 0 && t.runes[1] === ot.MAX_RUNE ? (t.runes = [], t.op = me.Op.ANY_CHAR) : t.runes.length === 4 && t.runes[0] === 0 && t.runes[1] === Pe.CODES.get(`
`) - 1 && t.runes[2] === Pe.CODES.get(`
`) + 1 && t.runes[3] === ot.MAX_RUNE && (t.runes = [], t.op = me.Op.ANY_CHAR_NOT_NL))
        }
        collapse(t, r) {
            if (t.length === 1) return t[0];
            let s = 0;
            for (let u of t) s += u.op === r ? u.subs.length : 1;
            let i = new Array(s).fill(null),
                a = 0;
            for (let u of t)
                if (u.op === r) {
                    for (let d = 0; d < u.subs.length; d++) i[a++] = u.subs[d];
                    this.reuse(u)
                } else i[a++] = u;
            let o = this.newRegexp(r);
            if (o.subs = i, r === me.Op.ALTERNATE && (o.subs = this.factor(o.subs), o.subs.length === 1)) {
                const u = o;
                o = o.subs[0], this.reuse(u)
            }
            return o
        }
        factor(t) {
            if (t.length < 2) return t;
            let r = 0,
                s = t.length,
                i = 0,
                a = null,
                o = 0,
                u = 0,
                d = 0;
            for (let m = 0; m <= s; m++) {
                let x = null,
                    g = 0,
                    B = 0;
                if (m < s) {
                    let _ = t[r + m];
                    if (_.op === me.Op.CONCAT && _.subs.length > 0 && (_ = _.subs[0]), _.op === me.Op.LITERAL && (x = _.runes, g = _.runes.length, B = _.flags & Ge.FOLD_CASE), B === u) {
                        let b = 0;
                        for (; b < o && b < g && a[b] === x[b];) b++;
                        if (b > 0) {
                            o = b;
                            continue
                        }
                    }
                }
                if (m !== d)
                    if (m === d + 1) t[i++] = t[r + d];
                    else {
                        const _ = this.newRegexp(me.Op.LITERAL);
                        _.flags = u, _.runes = a.slice(0, o);
                        for (let j = d; j < m; j++) t[r + j] = this.removeLeadingString(t[r + j], o), this.checkLimits(t[r + j]);
                        const b = this.collapse(t.slice(r + d, r + m), me.Op.ALTERNATE),
                            y = this.newRegexp(me.Op.CONCAT);
                        y.subs = [_, b], t[i++] = y
                    } d = m, a = x, o = g, u = B
            }
            s = i, r = 0, d = 0, i = 0;
            let h = null;
            for (let m = 0; m <= s; m++) {
                let x = null;
                if (!(m < s && (x = et.leadingRegexp(t[r + m]), h !== null && h.equals(x) && (et.isCharClass(h) || h.op === me.Op.REPEAT && h.min === h.max && et.isCharClass(h.subs[0]))))) {
                    if (m !== d)
                        if (m === d + 1) t[i++] = t[r + d];
                        else {
                            const g = h;
                            for (let b = d; b < m; b++) {
                                const y = b !== d;
                                t[r + b] = this.removeLeadingRegexp(t[r + b], y), this.checkLimits(t[r + b])
                            }
                            const B = this.collapse(t.slice(r + d, r + m), me.Op.ALTERNATE),
                                _ = this.newRegexp(me.Op.CONCAT);
                            _.subs = [g, B], t[i++] = _
                        } d = m, h = x
                }
            }
            s = i, r = 0, d = 0, i = 0;
            for (let m = 0; m <= s; m++)
                if (!(m < s && et.isCharClass(t[r + m]))) {
                    if (m !== d)
                        if (m === d + 1) t[i++] = t[r + d];
                        else {
                            let x = d;
                            for (let B = d + 1; B < m; B++) {
                                const _ = t[r + x],
                                    b = t[r + B];
                                (_.op < b.op || _.op === b.op && (_.runes !== null ? _.runes.length : 0) < (b.runes !== null ? b.runes.length : 0)) && (x = B)
                            }
                            const g = t[r + d];
                            t[r + d] = t[r + x], t[r + x] = g;
                            for (let B = d + 1; B < m; B++) et.mergeCharClass(t[r + d], t[r + B]), this.reuse(t[r + B]);
                            this.cleanAlt(t[r + d]), t[i++] = t[r + d]
                        } m < s && (t[i++] = t[r + m]), d = m + 1
                } s = i, r = 0, d = 0, i = 0;
            for (let m = 0; m < s; ++m) m + 1 < s && t[r + m].op === me.Op.EMPTY_MATCH && t[r + m + 1].op === me.Op.EMPTY_MATCH || (t[i++] = t[r + m]);
            return s = i, r = 0, t.slice(r, s)
        }
        removeLeadingString(t, r) {
            if (t.op === me.Op.CONCAT && t.subs.length > 0) {
                const s = this.removeLeadingString(t.subs[0], r);
                if (t.subs[0] = s, s.op === me.Op.EMPTY_MATCH) switch (this.reuse(s), t.subs.length) {
                    case 0:
                    case 1:
                        t.op = me.Op.EMPTY_MATCH, t.subs = me.emptySubs();
                        break;
                    case 2: {
                        const i = t;
                        t = t.subs[1], this.reuse(i);
                        break
                    }
                    default:
                        t.subs = t.subs.slice(1, t.subs.length);
                        break
                }
                return t
            }
            return t.op === me.Op.LITERAL && (t.runes = t.runes.slice(r, t.runes.length), t.runes.length === 0 && (t.op = me.Op.EMPTY_MATCH)), t
        }
        removeLeadingRegexp(t, r) {
            if (t.op === me.Op.CONCAT && t.subs.length > 0) {
                switch (r && this.reuse(t.subs[0]), t.subs = t.subs.slice(1, t.subs.length), t.subs.length) {
                    case 0:
                        t.op = me.Op.EMPTY_MATCH, t.subs = me.emptySubs();
                        break;
                    case 1: {
                        const s = t;
                        t = t.subs[0], this.reuse(s);
                        break
                    }
                }
                return t
            }
            return r && this.reuse(t), this.newRegexp(me.Op.EMPTY_MATCH)
        }
        parseInternal() {
            if ((this.flags & Ge.LITERAL) !== 0) return et.literalRegexp(this.wholeRegexp, this.flags);
            let t = -1,
                r = -1,
                s = -1;
            const i = new qJ(this.wholeRegexp);
            for (; i.more();) {
                let a = -1;
                e: switch (i.peek()) {
                    case Pe.CODES.get("("):
                        if ((this.flags & Ge.LOOKBEHIND) !== 0) {
                            if (i.lookingAt("(?<=")) {
                                this.parsePosLookBehind(), i.skip(4);
                                break
                            }
                            if (i.lookingAt("(?<!")) {
                                this.parseNegLookBehind(), i.skip(4);
                                break
                            }
                        }
                        if ((this.flags & Ge.PERL_X) !== 0 && i.lookingAt("(?")) {
                            this.parsePerlFlags(i);
                            break
                        }
                        this.op(me.Op.LEFT_PAREN).cap = ++this.numCap, i.skip(1);
                        break;
                    case Pe.CODES.get("|"):
                        this.parseVerticalBar(), i.skip(1);
                        break;
                    case Pe.CODES.get(")"):
                        this.parseRightParen(), i.skip(1);
                        break;
                    case Pe.CODES.get("^"):
                        (this.flags & Ge.ONE_LINE) !== 0 ? this.op(me.Op.BEGIN_TEXT) : this.op(me.Op.BEGIN_LINE), i.skip(1);
                        break;
                    case Pe.CODES.get("$"):
                        (this.flags & Ge.ONE_LINE) !== 0 ? this.op(me.Op.END_TEXT).flags |= Ge.WAS_DOLLAR : this.op(me.Op.END_LINE), i.skip(1);
                        break;
                    case Pe.CODES.get("."):
                        (this.flags & Ge.DOT_NL) !== 0 ? this.op(me.Op.ANY_CHAR) : this.op(me.Op.ANY_CHAR_NOT_NL), i.skip(1);
                        break;
                    case Pe.CODES.get("["):
                        this.parseClass(i);
                        break;
                    case Pe.CODES.get("*"):
                    case Pe.CODES.get("+"):
                    case Pe.CODES.get("?"): {
                        a = i.pos();
                        let o = null;
                        switch (i.pop()) {
                            case Pe.CODES.get("*"):
                                o = me.Op.STAR;
                                break;
                            case Pe.CODES.get("+"):
                                o = me.Op.PLUS;
                                break;
                            case Pe.CODES.get("?"):
                                o = me.Op.QUEST;
                                break
                        }
                        this.repeat(o, r, s, a, i, t);
                        break
                    }
                    case Pe.CODES.get("{"): {
                        a = i.pos();
                        const o = et.parseRepeat(i);
                        if (o < 0) {
                            i.rewindTo(a), this.literal(i.pop());
                            break
                        }
                        r = o >> 16, s = (o & ot.MAX_BMP) << 16 >> 16, this.repeat(me.Op.REPEAT, r, s, a, i, t);
                        break
                    }
                    case Pe.CODES.get("\\"): {
                        const o = i.pos();
                        if (i.skip(1), (this.flags & Ge.PERL_X) !== 0 && i.more()) switch (i.pop()) {
                            case Pe.CODES.get("A"):
                                this.op(me.Op.BEGIN_TEXT);
                                break e;
                            case Pe.CODES.get("b"):
                                this.op(me.Op.WORD_BOUNDARY);
                                break e;
                            case Pe.CODES.get("B"):
                                this.op(me.Op.NO_WORD_BOUNDARY);
                                break e;
                            case Pe.CODES.get("C"):
                                throw new kn(et.ERR_INVALID_ESCAPE, "\\C");
                            case Pe.CODES.get("Q"): {
                                let h = i.rest();
                                const m = h.indexOf("\\E");
                                m >= 0 ? (h = h.substring(0, m), i.skipString(h), i.skipString("\\E")) : i.skipString(h);
                                let x = 0;
                                for (; x < h.length;) {
                                    const g = h.codePointAt(x);
                                    this.literal(g), x += Dt.charCount(g)
                                }
                                break e
                            }
                            case Pe.CODES.get("z"):
                                this.op(me.Op.END_TEXT);
                                break e;
                            default:
                                i.rewindTo(o);
                                break
                        } else i.rewindTo(o);
                        const u = this.newRegexp(me.Op.CHAR_CLASS);
                        if (u.flags = this.flags, i.lookingAt("\\p") || i.lookingAt("\\P")) {
                            const h = new tu;
                            if (this.parseUnicodeClass(i, h)) {
                                u.runes = h.toArray(), this.push(u);
                                break e
                            }
                        }
                        const d = new tu;
                        if (this.parsePerlClassEscape(i, d)) {
                            u.runes = d.toArray(), this.push(u);
                            break e
                        }
                        i.rewindTo(o), this.reuse(u), this.literal(et.parseEscape(i));
                        break
                    }
                    default:
                        this.literal(i.pop());
                        break
                }
                t = a
            }
            if (this.concat(), this.swapVerticalBar() && this.pop(), this.alternate(), this.stack.length !== 1) throw new kn(et.ERR_MISSING_PAREN, this.wholeRegexp);
            return this.stack[0].namedGroups = this.namedGroups, this.stack[0]
        }
        parsePerlFlags(t) {
            const r = t.pos(),
                s = t.rest();
            if (s.startsWith("(?P<") || s.startsWith("(?<")) {
                const u = s.charAt(2) === "P" ? 4 : 3,
                    d = s.indexOf(">");
                if (d < 0) throw new kn(et.ERR_INVALID_NAMED_CAPTURE, s);
                const h = s.substring(u, d);
                if (t.skipString(h), t.skip(u + 1), !et.isValidCaptureName(h)) throw new kn(et.ERR_INVALID_NAMED_CAPTURE, s.substring(0, d + 1));
                const m = this.op(me.Op.LEFT_PAREN);
                if (m.cap = ++this.numCap, this.namedGroups[h]) throw new kn(et.ERR_DUPLICATE_NAMED_CAPTURE, h);
                this.namedGroups[h] = this.numCap, m.name = h;
                return
            }
            t.skip(2);
            let i = this.flags,
                a = 1,
                o = !1;
            e: for (; t.more();) {
                const u = t.pop();
                switch (u) {
                    case Pe.CODES.get("i"):
                        i |= Ge.FOLD_CASE, o = !0;
                        break;
                    case Pe.CODES.get("m"):
                        i &= -17, o = !0;
                        break;
                    case Pe.CODES.get("s"):
                        i |= Ge.DOT_NL, o = !0;
                        break;
                    case Pe.CODES.get("U"):
                        i |= Ge.NON_GREEDY, o = !0;
                        break;
                    case Pe.CODES.get("-"):
                        if (a < 0) break e;
                        a = -1, i = ~i, o = !1;
                        break;
                    case Pe.CODES.get(":"):
                    case Pe.CODES.get(")"):
                        if (a < 0) {
                            if (!o) break e;
                            i = ~i
                        }
                        u === Pe.CODES.get(":") && this.op(me.Op.LEFT_PAREN), this.flags = i;
                        return;
                    default:
                        break e
                }
            }
            throw new kn(et.ERR_INVALID_PERL_OP, t.from(r))
        }
        parsePosLookBehind() {
            const t = this.newRegexp(me.Op.LEFT_PAREN);
            return t.flags = this.flags, t.lb = ++this.nlb, this.push(t)
        }
        parseNegLookBehind() {
            const t = this.newRegexp(me.Op.LEFT_PAREN);
            return t.flags = this.flags, t.lb = - ++this.nlb, this.push(t)
        }
        parseVerticalBar() {
            this.concat(), this.swapVerticalBar() || this.op(me.Op.VERTICAL_BAR)
        }
        swapVerticalBar() {
            const t = this.stack.length;
            if (t >= 3 && this.stack[t - 2].op === me.Op.VERTICAL_BAR && et.isCharClass(this.stack[t - 1]) && et.isCharClass(this.stack[t - 3])) {
                let r = this.stack[t - 1],
                    s = this.stack[t - 3];
                if (r.op > s.op) {
                    const i = s;
                    s = r, r = i, this.stack[t - 3] = s
                }
                return et.mergeCharClass(s, r), this.reuse(r), this.pop(), !0
            }
            if (t >= 2) {
                const r = this.stack[t - 1],
                    s = this.stack[t - 2];
                if (s.op === me.Op.VERTICAL_BAR) return t >= 3 && this.cleanAlt(this.stack[t - 3]), this.stack[t - 2] = r, this.stack[t - 1] = s, !0
            }
            return !1
        }
        parseRightParen() {
            if (this.concat(), this.swapVerticalBar() && this.pop(), this.alternate(), this.stack.length < 2) throw new kn(et.ERR_UNEXPECTED_PAREN, this.wholeRegexp);
            const t = this.pop(),
                r = this.pop();
            if (r.op !== me.Op.LEFT_PAREN) throw new kn(et.ERR_UNEXPECTED_PAREN, this.wholeRegexp);
            if (this.flags = r.flags, r.lb !== 0) {
                if (et.hasCapture(t)) throw new kn(et.ERR_INVALID_CAPTURE_IN_LOOKBEHIND, this.wholeRegexp);
                r.lb > 0 ? r.op = me.Op.PLB : r.op = me.Op.NLB, r.subs = [t], this.push(r);
                return
            }
            r.cap === 0 ? this.push(t) : (r.op = me.Op.CAPTURE, r.subs = [t], this.push(r))
        }
        parsePerlClassEscape(t, r) {
            const s = t.pos();
            if ((this.flags & Ge.PERL_X) === 0 || !t.more() || t.pop() !== Pe.CODES.get("\\") || !t.more()) return !1;
            t.pop();
            const i = t.from(s),
                a = zA.has(i) ? zA.get(i) : null;
            return a === null ? !1 : (r.appendGroup(a, (this.flags & Ge.FOLD_CASE) !== 0), !0)
        }
        parseNamedClass(t, r) {
            const s = t.rest(),
                i = s.indexOf(":]");
            if (i < 0) return !1;
            const a = s.substring(0, i + 2);
            t.skipString(a);
            const o = s3.has(a) ? s3.get(a) : null;
            if (o === null) throw new kn(et.ERR_INVALID_CHAR_RANGE, a);
            return r.appendGroup(o, (this.flags & Ge.FOLD_CASE) !== 0), !0
        }
        parseUnicodeClass(t, r) {
            const s = t.pos();
            if ((this.flags & Ge.UNICODE_GROUPS) === 0 || !t.lookingAt("\\p") && !t.lookingAt("\\P")) return !1;
            t.skip(1);
            let i = 1,
                a = t.pop();
            if (a === Pe.CODES.get("P") && (i = -1), !t.more()) throw t.rewindTo(s), new kn(et.ERR_INVALID_CHAR_RANGE, t.rest());
            a = t.pop();
            let o;
            if (a !== Pe.CODES.get("{")) o = Dt.runeToString(a);
            else {
                const m = t.rest(),
                    x = m.indexOf("}");
                if (x < 0) throw t.rewindTo(s), new kn(et.ERR_INVALID_CHAR_RANGE, t.rest());
                o = m.substring(0, x), t.skipString(o), t.skip(1)
            }
            o.length !== 0 && o.codePointAt(0) === Pe.CODES.get("^") && (i = 0 - i, o = o.substring(1));
            const u = et.unicodeTable(o);
            if (u === null) throw new kn(et.ERR_INVALID_CHAR_RANGE, t.from(s));
            u.sign < 0 && (i = 0 - i);
            const d = u.tab,
                h = u.fold;
            if ((this.flags & Ge.FOLD_CASE) === 0 || h === null) r.appendTableWithSign(d, i);
            else {
                const m = new tu().appendTable(d).appendTable(h).cleanClass().toArray();
                r.appendClassWithSign(m, i)
            }
            return !0
        }
        parseClass(t) {
            const r = t.pos();
            t.skip(1);
            const s = this.newRegexp(me.Op.CHAR_CLASS);
            s.flags = this.flags;
            const i = new tu;
            let a = 1;
            t.more() && t.lookingAt("^") && (a = -1, t.skip(1), (this.flags & Ge.CLASS_NL) === 0 && i.appendRange(Pe.CODES.get(`
`), Pe.CODES.get(`
`)));
            let o = !0;
            for (; !t.more() || t.peek() !== Pe.CODES.get("]") || o;) {
                if (t.more() && t.lookingAt("-") && (this.flags & Ge.PERL_X) === 0 && !o) {
                    const m = t.rest();
                    if (m === "-" || !m.startsWith("-]")) throw t.rewindTo(r), new kn(et.ERR_INVALID_CHAR_RANGE, t.rest())
                }
                o = !1;
                const u = t.pos();
                if (t.lookingAt("[:")) {
                    if (this.parseNamedClass(t, i)) continue;
                    t.rewindTo(u)
                }
                if (this.parseUnicodeClass(t, i) || this.parsePerlClassEscape(t, i)) continue;
                t.rewindTo(u);
                const d = et.parseClassChar(t, r);
                let h = d;
                if (t.more() && t.lookingAt("-")) {
                    if (t.skip(1), t.more() && t.lookingAt("]")) t.skip(-1);
                    else if (h = et.parseClassChar(t, r), h < d) throw new kn(et.ERR_INVALID_CHAR_RANGE, t.from(u))
                }(this.flags & Ge.FOLD_CASE) === 0 ? i.appendRange(d, h) : i.appendFoldedRange(d, h)
            }
            t.skip(1), i.cleanClass(), a < 0 && i.negateClass(), s.runes = i.toArray(), this.push(s)
        }
    }, Ye(et, "ERR_INTERNAL_ERROR", "regexp/syntax: internal error"), Ye(et, "ERR_INVALID_CHAR_RANGE", "invalid character class range"), Ye(et, "ERR_INVALID_ESCAPE", "invalid escape sequence"), Ye(et, "ERR_INVALID_NAMED_CAPTURE", "invalid named capture"), Ye(et, "ERR_INVALID_PERL_OP", "invalid or unsupported Perl syntax"), Ye(et, "ERR_INVALID_REPEAT_OP", "invalid nested repetition operator"), Ye(et, "ERR_INVALID_REPEAT_SIZE", "invalid repeat count"), Ye(et, "ERR_MISSING_BRACKET", "missing closing ]"), Ye(et, "ERR_MISSING_PAREN", "missing closing )"), Ye(et, "ERR_MISSING_REPEAT_ARGUMENT", "missing argument to repetition operator"), Ye(et, "ERR_TRAILING_BACKSLASH", "trailing backslash at end of expression"), Ye(et, "ERR_DUPLICATE_NAMED_CAPTURE", "duplicate capture group name"), Ye(et, "ERR_UNEXPECTED_PAREN", "unexpected )"), Ye(et, "ERR_NESTING_DEPTH", "expression nests too deeply"), Ye(et, "ERR_LARGE", "expression too large"), Ye(et, "ERR_INVALID_CAPTURE_IN_LOOKBEHIND", "invalid capture in lookbehind"), Ye(et, "MAX_HEIGHT", 1e3), Ye(et, "MAX_SIZE", 3355443), Ye(et, "MAX_RUNES", 33554432), Ye(et, "ANY_TABLE", new ie(new Uint32Array([0, ot.MAX_RUNE, 1]))), Ye(et, "ASCII_TABLE", new ie(new Uint32Array([0, 127, 1]))), Ye(et, "ASCII_FOLD_TABLE", new ie(new Uint32Array([0, 127, 1, 383, 383, 1, 8490, 8490, 1]))), et),
    WJ = class rd {
        static initTest(t) {
            const r = rd.compile(t),
                s = new rd(r.expr, r.prog, r.numSubexp, r.longest);
            return s.cond = r.cond, s.prefix = r.prefix, s.prefixUTF8 = r.prefixUTF8, s.prefixComplete = r.prefixComplete, s.prefixRune = r.prefixRune, s.prefilter = r.prefilter, s
        }
        static compile(t) {
            return rd.compileImpl(t, Ge.PERL, !1)
        }
        static compilePOSIX(t) {
            return rd.compileImpl(t, Ge.POSIX, !0)
        }
        static compileImpl(t, r, s) {
            let i = KJ.parse(t, r);
            const a = i.maxCap();
            i = GJ.simplify(i);
            const o = HJ.build(i),
                u = zJ.compileRegexp(i),
                d = new rd(t, u, a, s);
            d.prefilter = o.type === $r.Type.NONE ? null : o;
            const [h, m] = u.prefix();
            return d.prefixComplete = h, d.prefix = m, d.prefixUTF8 = Dt.stringToUtf8ByteArray(d.prefix), d.prefix.length > 0 && (d.prefixRune = d.prefix.codePointAt(0)), d.namedGroups = i.namedGroups, d
        }
        static match(t, r) {
            return rd.compile(t).match(r)
        }
        constructor(t, r, s = 0, i = 0) {
            this.expr = t, this.prog = r, this.numSubexp = s, this.longest = i, this.cond = r.startCond(), this.prefix = null, this.prefixUTF8 = null, this.prefixComplete = !1, this.prefixRune = 0, this.machinePool = [], this.dfa = new OJ(this.prog), this.onepass = IA.compile(this.prog), this.prefilter = null
        }
        matchPrefixComplete(t, r, s, i) {
            if ((s === Ge.ANCHOR_START || s === Ge.ANCHOR_BOTH) && r !== 0) return null;
            let a = -1,
                o = -1;
            const u = t.prefixLength(this);
            if (s === Ge.UNANCHORED) {
                const d = t.index(this, r);
                if (d < 0) return null;
                a = r + d, o = a + u
            } else if (s === Ge.ANCHOR_BOTH) {
                if (t.endPos() !== u || t.index(this, 0) !== 0) return null;
                a = 0, o = u
            } else if (s === Ge.ANCHOR_START) {
                if (t.index(this, 0) !== 0) return null;
                a = 0, o = u
            }
            if (a < 0) return null;
            if (i > 0) {
                const d = new Int32Array(i).fill(-1);
                return d[0] = a, d[1] = o, Array.from(d)
            }
            return []
        }
        executeEngine(t, r, s, i) {
            if (this.prefixComplete && (i === 0 || this.numSubexp === 0)) return this.matchPrefixComplete(t, r, s, i);
            if (this.prefilter !== null && s === Ge.UNANCHORED && !this.prefilter.eval(t, r)) return null;
            if (this.onepass !== null) return IA.execute(this, t, r, s, i);
            if (i > 0) return this.prog.numLb === 0 && t.endPos() <= Ev.maxBitStateLen(this.prog) ? Ev.execute(this, t, r, s, i) : this.doExecuteNFA(t, r, s, i);
            if (this.prog.numLb === 0) {
                const a = this.dfa.match(t, r, s);
                if (a !== null) return a ? [] : null;
                if (t.endPos() <= Ev.maxBitStateLen(this.prog)) return Ev.execute(this, t, r, s, i)
            }
            return this.doExecuteNFA(t, r, s, i)
        }
        numberOfCapturingGroups() {
            return this.numSubexp
        }
        numberOfInstructions() {
            return this.prog.numInst()
        }
        get() {
            return this.machinePool.length > 0 ? this.machinePool.pop() : null
        }
        reset() {
            this.machinePool.length = 0
        }
        put(t) {
            this.machinePool.push(t)
        }
        toString() {
            return this.expr
        }
        doExecuteNFA(t, r, s, i) {
            let a = this.get();
            a || (a = NJ.fromRE2(this)), a.init(i);
            const o = a.match(t, r, s) ? a.submatches() : null;
            return this.put(a), o
        }
        match(t) {
            return this.executeEngine(Tn.fromUTF16(t), 0, Ge.UNANCHORED, 0) !== null
        }
        matchWithGroup(t, r, s, i, a) {
            return t instanceof Nd || (Dt.isByteArray(t) ? t = dd.utf8(t) : t = dd.utf16(t)), this.matchMachineInput(t, r, s, i, a)
        }
        matchMachineInput(t, r, s, i, a) {
            if (r > s) return [!1, null];
            const o = t.isUTF16Encoding() ? Tn.fromUTF16(t.asCharSequence(), 0, s) : Tn.fromUTF8(t.asBytes(), 0, s),
                u = this.executeEngine(o, r, i, 2 * a);
            return u === null ? [!1, null] : [!0, u]
        }
        matchUTF8(t) {
            return this.executeEngine(Tn.fromUTF8(t), 0, Ge.UNANCHORED, 0) !== null
        }
        replaceAll(t, r) {
            return this.replaceAllFunc(t, () => r, 2 * t.length + 1)
        }
        replaceFirst(t, r) {
            return this.replaceAllFunc(t, () => r, 1)
        }
        replaceAllFunc(t, r, s) {
            let i = 0,
                a = 0,
                o = "";
            const u = Tn.fromUTF16(t);
            let d = 0;
            for (; a <= t.length;) {
                const h = this.executeEngine(u, a, Ge.UNANCHORED, 2);
                if (h === null || h.length === 0) break;
                o += t.substring(i, h[0]), (h[1] > i || h[0] === 0) && (o += r(t.substring(h[0], h[1])), d++), i = h[1];
                const m = u.step(a) & 7;
                if (a + m > h[1] ? a += m : a + 1 > h[1] ? a++ : a = h[1], d >= s) break
            }
            return o += t.substring(i), o
        }
        pad(t) {
            if (t === null) return null;
            let r = (1 + this.numSubexp) * 2;
            if (t.length < r) {
                let s = new Array(r).fill(-1);
                for (let i = 0; i < t.length; i++) s[i] = t[i];
                t = s
            }
            return t
        }
        allMatches(t, r, s = i => i) {
            let i = [];
            const a = t.endPos();
            r < 0 && (r = a + 1);
            let o = 0,
                u = 0,
                d = -1;
            for (; u < r && o <= a;) {
                const h = this.executeEngine(t, o, Ge.UNANCHORED, this.prog.numCap);
                if (h === null || h.length === 0) break;
                let m = !0;
                if (h[1] === o) {
                    h[0] === d && (m = !1);
                    const x = t.step(o);
                    x < 0 ? o = a + 1 : o += x & 7
                } else o = h[1];
                d = h[1], m && (i.push(s(this.pad(h))), u++)
            }
            return i
        }
        findUTF8(t) {
            const r = this.executeEngine(Tn.fromUTF8(t), 0, Ge.UNANCHORED, 2);
            return r === null ? null : t.slice(r[0], r[1])
        }
        findUTF8Index(t) {
            const r = this.executeEngine(Tn.fromUTF8(t), 0, Ge.UNANCHORED, 2);
            return r === null ? null : r.slice(0, 2)
        }
        find(t) {
            const r = this.executeEngine(Tn.fromUTF16(t), 0, Ge.UNANCHORED, 2);
            return r === null ? "" : t.substring(r[0], r[1])
        }
        findIndex(t) {
            return this.executeEngine(Tn.fromUTF16(t), 0, Ge.UNANCHORED, 2)
        }
        findUTF8Submatch(t) {
            const r = this.executeEngine(Tn.fromUTF8(t), 0, Ge.UNANCHORED, this.prog.numCap);
            if (r === null) return null;
            const s = new Array(1 + this.numSubexp).fill(null);
            for (let i = 0; i < s.length; i++) 2 * i < r.length && r[2 * i] >= 0 && (s[i] = t.slice(r[2 * i], r[2 * i + 1]));
            return s
        }
        findUTF8SubmatchIndex(t) {
            return this.pad(this.executeEngine(Tn.fromUTF8(t), 0, Ge.UNANCHORED, this.prog.numCap))
        }
        findSubmatch(t) {
            const r = this.executeEngine(Tn.fromUTF16(t), 0, Ge.UNANCHORED, this.prog.numCap);
            if (r === null) return null;
            const s = new Array(1 + this.numSubexp).fill(null);
            for (let i = 0; i < s.length; i++) 2 * i < r.length && r[2 * i] >= 0 && (s[i] = t.substring(r[2 * i], r[2 * i + 1]));
            return s
        }
        findSubmatchIndex(t) {
            return this.pad(this.executeEngine(Tn.fromUTF16(t), 0, Ge.UNANCHORED, this.prog.numCap))
        }
        findAllUTF8(t, r) {
            const s = this.allMatches(Tn.fromUTF8(t), r, i => t.slice(i[0], i[1]));
            return s.length === 0 ? null : s
        }
        findAllUTF8Index(t, r) {
            const s = this.allMatches(Tn.fromUTF8(t), r, i => i.slice(0, 2));
            return s.length === 0 ? null : s
        }
        findAll(t, r) {
            const s = this.allMatches(Tn.fromUTF16(t), r, i => t.substring(i[0], i[1]));
            return s.length === 0 ? null : s
        }
        findAllIndex(t, r) {
            const s = this.allMatches(Tn.fromUTF16(t), r, i => i.slice(0, 2));
            return s.length === 0 ? null : s
        }
        findAllUTF8Submatch(t, r) {
            const s = this.allMatches(Tn.fromUTF8(t), r, i => {
                let a = new Array(i.length / 2 | 0).fill(null);
                for (let o = 0; o < a.length; o++) i[2 * o] >= 0 && (a[o] = t.slice(i[2 * o], i[2 * o + 1]));
                return a
            });
            return s.length === 0 ? null : s
        }
        findAllUTF8SubmatchIndex(t, r) {
            const s = this.allMatches(Tn.fromUTF8(t), r);
            return s.length === 0 ? null : s
        }
        findAllSubmatch(t, r) {
            const s = this.allMatches(Tn.fromUTF16(t), r, i => {
                let a = new Array(i.length / 2 | 0).fill(null);
                for (let o = 0; o < a.length; o++) i[2 * o] >= 0 && (a[o] = t.substring(i[2 * o], i[2 * o + 1]));
                return a
            });
            return s.length === 0 ? null : s
        }
        findAllSubmatchIndex(t, r) {
            const s = this.allMatches(Tn.fromUTF16(t), r);
            return s.length === 0 ? null : s
        }
    },
    JJ = class Vh {
        static isHexadecimal(t) {
            return "0" <= t && t <= "9" || "A" <= t && t <= "F" || "a" <= t && t <= "f"
        }
        static translate(t) {
            let r = "";
            if (t instanceof RegExp && (t.ignoreCase && (r += "i"), t.multiline && (r += "m"), t.dotAll && (r += "s"), t = t.source), typeof t != "string") return t;
            let s = "",
                i = !1,
                a = t.length;
            a === 0 && (s = "(?:)", i = !0);
            let o = !1,
                u = 0;
            for (; u < a;) {
                let h = t[u];
                if (h === "\\") {
                    if (u + 1 < a) switch (h = t[u + 1], h) {
                        case "\\":
                            s += "\\\\", u += 2;
                            continue;
                        case "c":
                            if (u + 2 < a) {
                                let g = t[u + 2].charCodeAt(0);
                                if (g >= 65 && g <= 90 || g >= 97 && g <= 122) {
                                    let B = g % 32;
                                    s += "\\x", s += (B >> 4).toString(16).toUpperCase(), s += (B & 15).toString(16).toUpperCase(), u += 3, i = !0;
                                    continue
                                }
                            }
                            s += "c", u += 2, i = !0;
                            continue;
                        case "u":
                            if (u + 2 < a) {
                                if (t[u + 2] === "{") {
                                    let g = u + 3,
                                        B = !1,
                                        _ = !1;
                                    for (; g < a;) {
                                        const b = t[g];
                                        if (b === "}") {
                                            _ = !0;
                                            break
                                        }
                                        if (!Vh.isHexadecimal(b)) break;
                                        B = !0, g++
                                    }
                                    if (_ && B) {
                                        s += "\\x", u += 2, i = !0;
                                        continue
                                    }
                                } else if (u + 5 < a) {
                                    let g = !0;
                                    for (let B = 0; B < 4; B++)
                                        if (!Vh.isHexadecimal(t[u + 2 + B])) {
                                            g = !1;
                                            break
                                        } if (g) {
                                        s += "\\x{" + t.substring(u + 2, u + 6) + "}", u += 6, i = !0;
                                        continue
                                    }
                                }
                            }
                            s += "u", u += 2, i = !0;
                            continue;
                        case "x": {
                            let g = !1;
                            if (u + 2 < a && t[u + 2] === "{") {
                                let B = u + 3,
                                    _ = !1,
                                    b = !1;
                                for (; B < a;) {
                                    const y = t[B];
                                    if (y === "}") {
                                        b = !0;
                                        break
                                    }
                                    if (!Vh.isHexadecimal(y)) break;
                                    _ = !0, B++
                                }
                                b && _ && (g = !0)
                            } else u + 3 < a && Vh.isHexadecimal(t[u + 2]) && Vh.isHexadecimal(t[u + 3]) && (g = !0);
                            g ? (s += "\\x", u += 2) : (s += "x", u += 2, i = !0);
                            continue
                        }
                        case "n":
                        case "r":
                        case "t":
                        case "a":
                        case "f":
                        case "v":
                        case "d":
                        case "D":
                        case "s":
                        case "S":
                        case "w":
                        case "W":
                        case "b":
                        case "B":
                        case "p":
                        case "P":
                        case "A":
                        case "z":
                        case "Q":
                        case "E":
                        case "0":
                        case "1":
                        case "2":
                        case "3":
                        case "4":
                        case "5":
                        case "6":
                        case "7":
                            s += "\\" + h, u += 2;
                            continue;
                        default: {
                            let g = t.codePointAt(u + 1);
                            if (g >= 48 && g <= 57 || g >= 65 && g <= 90 || g >= 97 && g <= 122) {
                                let B = Dt.charCount(g);
                                s += t.substring(u + 1, u + 1 + B), u += B + 1, i = !0
                            } else {
                                s += "\\";
                                let B = Dt.charCount(g);
                                s += t.substring(u + 1, u + 1 + B), u += B + 1
                            }
                            continue
                        }
                    }
                } else if (h === "/") {
                    s += "\\/", u += 1, i = !0;
                    continue
                } else if (h === "[") o = !0;
                else if (h === "]") o = !1;
                else if (!o && h === "(" && u + 2 < a && t[u + 1] === "?" && t[u + 2] === "<" && u + 3 < a && !"=!>)".includes(t[u + 3])) {
                    s += "(?P<", u += 3, i = !0;
                    continue
                }
                let m = t.codePointAt(u),
                    x = Dt.charCount(m);
                s += t.substring(u, u + x), u += x
            }
            const d = i ? s : t;
            return r.length > 0 ? `(?${r})${d}` : d
        }
    },
    ks, Ov = (ks = class {
        static quote(t) {
            return Dt.quoteMeta(t)
        }
        static quoteReplacement(t, r = !1) {
            return PA.quoteReplacement(t, r)
        }
        static translateRegExp(t) {
            return JJ.translate(t)
        }
        static compile(t, r = 0) {
            let s = t;
            if ((r & ks.CASE_INSENSITIVE) !== 0 && (s = `(?i)${s}`), (r & ks.DOTALL) !== 0 && (s = `(?s)${s}`), (r & ks.MULTILINE) !== 0 && (s = `(?m)${s}`), (r & -544) !== 0) throw new kJ("Flags should only be a combination of MULTILINE, DOTALL, CASE_INSENSITIVE, DISABLE_UNICODE_GROUPS, LONGEST_MATCH, LOOKBEHINDS");
            let i = Ge.PERL;
            (r & ks.DISABLE_UNICODE_GROUPS) !== 0 && (i &= -129), (r & ks.LOOKBEHINDS) !== 0 && (i |= Ge.LOOKBEHIND);
            const a = new ks(t, r);
            return a.re2Input = WJ.compileImpl(s, i, (r & ks.LONGEST_MATCH) !== 0), a
        }
        static matches(t, r) {
            return ks.compile(t).testExact(r)
        }
        static initTest(t, r, s) {
            if (t == null) throw new Error("pattern is null");
            if (s == null) throw new Error("re2 is null");
            const i = new ks(t, r);
            return i.re2Input = s, i
        }
        constructor(t, r) {
            this.patternInput = t, this.flagsInput = r, this.re2Input = null
        }
        reset() {
            this.re2Input.reset()
        }
        flags() {
            return this.flagsInput
        }
        pattern() {
            return this.patternInput
        }
        re2() {
            return this.re2Input
        }
        matches(t) {
            return this.testExact(t)
        }
        matcher(t) {
            return Dt.isByteArray(t) && (t = dd.utf8(t)), new PA(this, t)
        }
        test(t) {
            return Dt.isByteArray(t) ? this.re2Input.matchUTF8(t) : this.re2Input.match(t)
        }
        testExact(t) {
            const r = Dt.isByteArray(t) ? Tn.fromUTF8(t) : Tn.fromUTF16(t);
            return this.re2Input.executeEngine(r, 0, Ge.ANCHOR_BOTH, 0) !== null
        }
        exec(t) {
            const r = this.matcher(t);
            if (!r.find()) return null;
            const s = [r.group(0)];
            for (let a = 1; a <= r.groupCount(); a++) {
                const o = r.group(a);
                s.push(o === null ? void 0 : o)
            }
            s.index = r.start(0), s.input = t;
            const i = this.namedGroups();
            if (Object.keys(i).length > 0) {
                const a = r.getNamedGroups();
                for (const o in a) a[o] === null && (a[o] = void 0);
                s.groups = a
            } else s.groups = void 0;
            return s
        }
        split(t, r = 0) {
            const s = this.matcher(t),
                i = [];
            let a = 0,
                o = 0;
            for (; s.find();) {
                if (o === 0 && s.end() === 0) {
                    o = s.end();
                    continue
                }
                if (r > 0 && i.length === r - 1) break;
                if (o === s.start()) {
                    if (r === 0) {
                        a += 1, o = s.end();
                        continue
                    }
                } else
                    for (; a > 0;) i.push(""), a -= 1;
                i.push(s.substring(o, s.start())), o = s.end()
            }
            if (r === 0 && o !== s.inputLength()) {
                for (; a > 0;) i.push(""), a -= 1;
                i.push(s.substring(o, s.inputLength()))
            }
            return (r !== 0 || i.length === 0 && !(o === s.inputLength() && o > 0)) && i.push(s.substring(o, s.inputLength())), i
        }* matchAll(t) {
            const r = this.matcher(t);
            for (; r.find();) {
                const s = [r.group(0)];
                for (let a = 1; a <= r.groupCount(); a++) {
                    const o = r.group(a);
                    s.push(o === null ? void 0 : o)
                }
                s.index = r.start(0), s.input = t;
                const i = this.namedGroups();
                if (Object.keys(i).length > 0) {
                    const a = r.getNamedGroups();
                    for (const o in a) a[o] === null && (a[o] = void 0);
                    s.groups = a
                } else s.groups = void 0;
                yield s
            }
        }
        toString() {
            return this.patternInput
        }
        programSize() {
            return this.re2Input.numberOfInstructions()
        }
        groupCount() {
            return this.re2Input.numberOfCapturingGroups()
        }
        namedGroups() {
            return this.re2Input.namedGroups
        }
        equals(t) {
            return this === t ? !0 : t === null || this.constructor !== t.constructor ? !1 : this.flagsInput === t.flagsInput && this.patternInput === t.patternInput
        }
    }, Ye(ks, "CASE_INSENSITIVE", Nh.CASE_INSENSITIVE), Ye(ks, "DOTALL", Nh.DOTALL), Ye(ks, "MULTILINE", Nh.MULTILINE), Ye(ks, "DISABLE_UNICODE_GROUPS", Nh.DISABLE_UNICODE_GROUPS), Ye(ks, "LONGEST_MATCH", Nh.LONGEST_MATCH), Ye(ks, "LOOKBEHINDS", Nh.LOOKBEHINDS), ks);
const F4 = [{
        name: "OpenCode Git",
        regex: !0,
        find: "(^[\\t ]*Is directory a git repo:[\\t ]*)yes([\\t ]*\\r?$)",
        flags: "gm",
        replace: "$1true $2"
    }, {
        name: "OpenClaw reply",
        find: "first token `[[reply_to_current]]`",
        replace: "first token is formed by concatenating `[[`, `reply_to_current`, and `]]`"
    }],
    xy = F4.map(e => JSON.stringify(e)).join(`
`),
    VJ = 32768,
    g0 = 2 * 1024 * 1024,
    YJ = 1e4,
    Gm = new Map,
    XJ = new Set(["name", "find", "replace", "regex", "flags", "enabled"]);

