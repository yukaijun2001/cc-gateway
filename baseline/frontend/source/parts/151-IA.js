var IA = class I4 {
        static compile(t) {
            if (t.start === 0 || t.numLb > 0) return null;
            const r = t.inst[t.start];
            if (r.op !== Le.EMPTY_WIDTH || (r.arg & Dt.EMPTY_BEGIN_TEXT) === 0) return null;
            let s = !1;
            for (let a = 0; a < t.inst.length; a++)
                if (t.inst[a].op === Le.ALT || t.inst[a].op === Le.ALT_MATCH) {
                    s = !0;
                    break
                } for (let a = 0; a < t.inst.length; a++) {
                const o = t.inst[a],
                    u = t.inst[o.out].op;
                switch (o.op) {
                    case Le.ALT:
                    case Le.ALT_MATCH:
                        if (u === Le.MATCH || t.inst[o.arg].op === Le.MATCH) return null;
                        break;
                    case Le.EMPTY_WIDTH:
                        if (u === Le.MATCH) {
                            if ((o.arg & Dt.EMPTY_END_TEXT) === Dt.EMPTY_END_TEXT) continue;
                            return null
                        }
                        break;
                    default:
                        if (u === Le.MATCH && s) return null;
                        break
                }
            }
            let i = IJ(t);
            return i = FJ(i), i !== null && $J(i, t), i
        }
        static next(t, r) {
            const s = t.matchRunePos(r);
            return s >= 0 ? t.next[s] : t.op === Le.ALT_MATCH ? t.out : 0
        }
        static execute(t, r, s, i, a) {
            const o = t.onepass;
            if (!o) return null;
            const u = new Int32Array(a).fill(-1);
            let d = !1,
                h = r.step(s),
                m = h >> 3,
                x = h & 7,
                g = qi.EOF(),
                B = -1,
                _ = 0;
            h !== qi.EOF() && (g = r.step(s + x), g !== qi.EOF() && (B = g >> 3, _ = g & 7));
            let b = s === 0 ? Dt.emptyOpContext(-1, m) : r.context(s),
                y = o.start,
                j;
            for (;;) {
                switch (j = o.inst[y], y = j.out, j.op) {
                    case Le.MATCH:
                        return i === Ge.ANCHOR_BOTH && s !== r.endPos() ? null : (d = !0, u.length > 0 && (u[0] = 0, u[1] = s), a === 0 ? [] : Dt.toArray(u));
                    case Le.RUNE:
                        if (!j.matchRune(m)) return null;
                        break;
                    case Le.RUNE1:
                        if (m !== j.runes[0]) return null;
                        break;
                    case Le.RUNE_ANY:
                        break;
                    case Le.RUNE_ANY_NOT_NL:
                        if (m === 10) return null;
                        break;
                    case Le.ALT:
                    case Le.ALT_MATCH:
                        y = I4.next(j, m);
                        continue;
                    case Le.FAIL:
                        return null;
                    case Le.NOP:
                        continue;
                    case Le.EMPTY_WIDTH:
                        if ((j.arg & ~b) !== 0) return null;
                        continue;
                    case Le.CAPTURE:
                        j.arg < u.length && (u[j.arg] = s);
                        continue;
                    default:
                        throw new Vp("bad inst")
                }
                if (x === 0) break;
                b = Dt.emptyOpContext(m, B), s += x, m = B, x = _, m !== -1 && (g = r.step(s + x), g !== qi.EOF() ? (B = g >> 3, _ = g & 7) : (B = -1, _ = 0))
            }
            return d ? a === 0 ? [] : Dt.toArray(u) : null
        }
    },
    Pt, me = (Pt = class {
        static isPseudoOp(t) {
            return t >= Pt.Op.LEFT_PAREN
        }
        static emptySubs() {
            return []
        }
        static quoteIfHyphen(t) {
            return t === Pe.CODES.get("-") ? "\\" : ""
        }
        static fromRegexp(t) {
            const r = new Pt(t.op);
            return r.flags = t.flags, r.subs = t.subs, r.runes = t.runes, r.cap = t.cap, r.min = t.min, r.max = t.max, r.name = t.name, r.namedGroups = t.namedGroups, r.lb = t.lb, r
        }
        constructor(t) {
            this.op = t, this.flags = 0, this.subs = Pt.emptySubs(), this.runes = [], this.min = 0, this.max = 0, this.cap = 0, this.name = null, this.namedGroups = Object.create(null), this.lb = 0
        }
        reinit() {
            this.flags = 0, this.subs = Pt.emptySubs(), this.runes = [], this.cap = 0, this.min = 0, this.max = 0, this.name = null, this.namedGroups = Object.create(null), this.lb = 0
        }
        toString() {
            return this.appendTo()
        }
        appendTo() {
            let t = "";
            switch (this.op) {
                case Pt.Op.NO_MATCH:
                    t += "[^\\x00-\\x{10FFFF}]";
                    break;
                case Pt.Op.EMPTY_MATCH:
                    t += "(?:)";
                    break;
                case Pt.Op.STAR:
                case Pt.Op.PLUS:
                case Pt.Op.QUEST:
                case Pt.Op.REPEAT: {
                    const r = this.subs[0];
                    switch (r.op > Pt.Op.CAPTURE || r.op === Pt.Op.LITERAL && r.runes.length > 1 ? t += `(?:${r.appendTo()})` : t += r.appendTo(), this.op) {
                        case Pt.Op.STAR:
                            t += "*";
                            break;
                        case Pt.Op.PLUS:
                            t += "+";
                            break;
                        case Pt.Op.QUEST:
                            t += "?";
                            break;
                        case Pt.Op.REPEAT:
                            t += `{${this.min}`, this.min !== this.max && (t += ",", this.max >= 0 && (t += this.max)), t += "}";
                            break
                    }(this.flags & Ge.NON_GREEDY) !== 0 && (t += "?");
                    break
                }
                case Pt.Op.CONCAT:
                    for (let r of this.subs) r.op === Pt.Op.ALTERNATE ? t += `(?:${r.appendTo()})` : t += r.appendTo();
                    break;
                case Pt.Op.ALTERNATE: {
                    let r = "";
                    for (let s of this.subs) t += r, r = "|", t += s.appendTo();
                    break
                }
                case Pt.Op.LITERAL:
                    (this.flags & Ge.FOLD_CASE) !== 0 && (t += "(?i:");
                    for (let r of this.runes) t += Dt.escapeRune(r);
                    (this.flags & Ge.FOLD_CASE) !== 0 && (t += ")");
                    break;
                case Pt.Op.ANY_CHAR_NOT_NL:
                    t += "(?-s:.)";
                    break;
                case Pt.Op.ANY_CHAR:
                    t += "(?s:.)";
                    break;
                case Pt.Op.PLB:
                    t += `(?<=${this.subs[0].appendTo()})`;
                    break;
                case Pt.Op.NLB:
                    t += `(?<!${this.subs[0].appendTo()})`;
                    break;
                case Pt.Op.CAPTURE:
                    this.name === null || this.name.length === 0 ? t += "(" : t += `(?P<${this.name}>`, this.subs[0].op !== Pt.Op.EMPTY_MATCH && (t += this.subs[0].appendTo()), t += ")";
                    break;
                case Pt.Op.BEGIN_TEXT:
                    t += "\\A";
                    break;
                case Pt.Op.END_TEXT:
                    (this.flags & Ge.WAS_DOLLAR) !== 0 ? t += "(?-m:$)" : t += "\\z";
                    break;
                case Pt.Op.BEGIN_LINE:
                    t += "^";
                    break;
                case Pt.Op.END_LINE:
                    t += "$";
                    break;
                case Pt.Op.WORD_BOUNDARY:
                    t += "\\b";
                    break;
                case Pt.Op.NO_WORD_BOUNDARY:
                    t += "\\B";
                    break;
                case Pt.Op.CHAR_CLASS:
                    if (this.runes.length % 2 !== 0) {
                        t += "[invalid char class]";
                        break
                    }
                    if (t += "[", this.runes.length === 0) t += "^\\x00-\\x{10FFFF}";
                    else if (this.runes[0] === 0 && this.runes[this.runes.length - 1] === ot.MAX_RUNE) {
                        t += "^";
                        for (let r = 1; r < this.runes.length - 1; r += 2) {
                            const s = this.runes[r] + 1,
                                i = this.runes[r + 1] - 1;
                            t += Pt.quoteIfHyphen(s), t += Dt.escapeRune(s), s !== i && (t += "-", t += Pt.quoteIfHyphen(i), t += Dt.escapeRune(i))
                        }
                    } else
                        for (let r = 0; r < this.runes.length; r += 2) {
                            const s = this.runes[r],
                                i = this.runes[r + 1];
                            t += Pt.quoteIfHyphen(s), t += Dt.escapeRune(s), s !== i && (t += "-", t += Pt.quoteIfHyphen(i), t += Dt.escapeRune(i))
                        }
                    t += "]";
                    break;
                default:
                    t += this.op;
                    break
            }
            return t
        }
        maxCap() {
            let t = 0;
            if (this.op === Pt.Op.CAPTURE && (t = this.cap), this.subs !== null)
                for (let r of this.subs) {
                    const s = r.maxCap();
                    t < s && (t = s)
                }
            return t
        }
        equals(t) {
            if (!(t !== null && t instanceof Pt) || this.op !== t.op) return !1;
            switch (this.op) {
                case Pt.Op.END_TEXT:
                    if ((this.flags & Ge.WAS_DOLLAR) !== (t.flags & Ge.WAS_DOLLAR)) return !1;
                    break;
                case Pt.Op.LITERAL:
                case Pt.Op.CHAR_CLASS:
                    if (this.runes === null && t.runes === null) break;
                    if (this.runes === null || t.runes === null || this.runes.length !== t.runes.length) return !1;
                    for (let r = 0; r < this.runes.length; r++)
                        if (this.runes[r] !== t.runes[r]) return !1;
                    break;
                case Pt.Op.ALTERNATE:
                case Pt.Op.CONCAT:
                    if (this.subs.length !== t.subs.length) return !1;
                    for (let r = 0; r < this.subs.length; ++r)
                        if (!this.subs[r].equals(t.subs[r])) return !1;
                    break;
                case Pt.Op.STAR:
                case Pt.Op.PLUS:
                case Pt.Op.QUEST:
                    if ((this.flags & Ge.NON_GREEDY) !== (t.flags & Ge.NON_GREEDY) || !this.subs[0].equals(t.subs[0])) return !1;
                    break;
                case Pt.Op.REPEAT:
                    if ((this.flags & Ge.NON_GREEDY) !== (t.flags & Ge.NON_GREEDY) || this.min !== t.min || this.max !== t.max || !this.subs[0].equals(t.subs[0])) return !1;
                    break;
                case Pt.Op.CAPTURE:
                    if (this.cap !== t.cap || (this.name === null ? t.name !== null : this.name !== t.name) || !this.subs[0].equals(t.subs[0])) return !1;
                    break;
                case Pt.Op.PLB:
                case Pt.Op.NLB:
                    if (this.lb !== t.lb || !this.subs[0].equals(t.subs[0])) return !1;
                    break
            }
            return !0
        }
    }, Ye(Pt, "Op", L4(["NO_MATCH", "EMPTY_MATCH", "LITERAL", "CHAR_CLASS", "ANY_CHAR_NOT_NL", "ANY_CHAR", "BEGIN_LINE", "END_LINE", "BEGIN_TEXT", "END_TEXT", "WORD_BOUNDARY", "NO_WORD_BOUNDARY", "CAPTURE", "STAR", "PLUS", "QUEST", "REPEAT", "CONCAT", "ALTERNATE", "PLB", "NLB", "LEFT_PAREN", "VERTICAL_BAR"])), Pt),
    FA = class {
        constructor(e) {
            this.next = [Object.create(null)], this.fail = [0], this.match = [!1];
            for (const r of e) {
                let s = 0;
                for (let i = 0; i < r.length; i++) {
                    const a = r[i];
                    a in this.next[s] || (this.next.push(Object.create(null)), this.fail.push(0), this.match.push(!1), this.next[s][a] = this.next.length - 1), s = this.next[s][a]
                }
                this.match[s] = !0
            }
            const t = [];
            for (const r in this.next[0])
                if (Object.prototype.hasOwnProperty.call(this.next[0], r)) {
                    const s = this.next[0][r];
                    this.fail[s] = 0, t.push(s)
                } for (; t.length > 0;) {
                const r = t.shift();
                for (const s in this.next[r])
                    if (Object.prototype.hasOwnProperty.call(this.next[r], s)) {
                        const i = this.next[r][s];
                        let a = this.fail[r];
                        for (; a !== 0 && !(s in this.next[a]);) a = this.fail[a];
                        s in this.next[a] ? this.fail[i] = this.next[a][s] : this.fail[i] = 0, this.match[i] = this.match[i] || this.match[this.fail[i]], t.push(i)
                    }
            }
        }
        searchUTF16(e, t, r) {
            let s = 0;
            for (let i = t; i < r; i++) {
                const a = e.charCodeAt(i);
                for (; s !== 0 && !(a in this.next[s]);) s = this.fail[s];
                if (a in this.next[s] && (s = this.next[s][a]), this.match[s]) return !0
            }
            return !1
        }
        searchUTF8(e, t, r) {
            let s = 0;
            for (let i = t; i < r; i++) {
                const a = e[i];
                for (; s !== 0 && !(a in this.next[s]);) s = this.fail[s];
                if (a in this.next[s] && (s = this.next[s][a]), this.match[s]) return !0
            }
            return !1
        }
    },
    uo, $r = (uo = class {
        constructor(t) {
            this.type = t, this.subs = [], this.str = "", this.bytes = null, this.ac16 = null, this.ac8 = null
        }
        eval(t, r) {
            switch (this.type) {
                case uo.Type.NONE:
                    return !0;
                case uo.Type.EXACT:
                    return t.hasString(this, r);
                case uo.Type.AND:
                    for (let s = 0; s < this.subs.length; s++)
                        if (!this.subs[s].eval(t, r)) return !1;
                    return !0;
                case uo.Type.OR:
                    if (this.ac16 && this.ac8) return t.hasAnyString(this, r);
                    for (let s = 0; s < this.subs.length; s++)
                        if (this.subs[s].eval(t, r)) return !0;
                    return !1;
                default:
                    return !0
            }
        }
    }, Ye(uo, "Type", {
        NONE: 0,
        EXACT: 1,
        AND: 2,
        OR: 3
    }), uo),
    HJ = class Xo {
        static build(t) {
            const r = Xo.fromRegexp(t);
            return Xo.simplify(r)
        }
        static fromRegexp(t) {
            if (!t) return new $r($r.Type.NONE);
            switch (t.op) {
                case me.Op.PLB:
                case me.Op.NLB:
                case me.Op.NO_MATCH:
                case me.Op.EMPTY_MATCH:
                case me.Op.BEGIN_LINE:
                case me.Op.END_LINE:
                case me.Op.BEGIN_TEXT:
                case me.Op.END_TEXT:
                case me.Op.WORD_BOUNDARY:
                case me.Op.NO_WORD_BOUNDARY:
                case me.Op.CHAR_CLASS:
                case me.Op.ANY_CHAR_NOT_NL:
                case me.Op.ANY_CHAR:
                    return new $r($r.Type.NONE);
                case me.Op.LITERAL: {
                    if (t.runes.length === 0 || (t.flags & Ge.FOLD_CASE) !== 0) return new $r($r.Type.NONE);
                    const r = new $r($r.Type.EXACT);
                    let s = "";
                    for (let i = 0; i < t.runes.length; i++) s += String.fromCodePoint(t.runes[i]);
                    return r.str = s, r.bytes = Dt.stringToUtf8ByteArray(r.str), r
                }
                case me.Op.CAPTURE:
                case me.Op.PLUS:
                    return Xo.fromRegexp(t.subs[0]);
                case me.Op.REPEAT:
                    return t.min >= 1 ? Xo.fromRegexp(t.subs[0]) : new $r($r.Type.NONE);
                case me.Op.CONCAT: {
                    const r = new $r($r.Type.AND);
                    for (const s of t.subs) r.subs.push(Xo.fromRegexp(s));
                    return r
                }
                case me.Op.ALTERNATE: {
                    const r = new $r($r.Type.OR);
                    for (const s of t.subs) r.subs.push(Xo.fromRegexp(s));
                    return r
                }
                default:
                    return new $r($r.Type.NONE)
            }
        }
        static simplify(t) {
            if (t.type === $r.Type.EXACT || t.type === $r.Type.NONE) return t;
            if (t.type === $r.Type.AND) {
                const r = [];
                for (const s of t.subs) {
                    const i = Xo.simplify(s);
                    if (i.type !== $r.Type.NONE)
                        if (i.type === $r.Type.AND)
                            for (let a = 0; a < i.subs.length; a++) r.push(i.subs[a]);
                        else r.push(i)
                }
                return r.length === 0 ? new $r($r.Type.NONE) : r.length === 1 ? r[0] : (t.subs = r, t)
            }
            if (t.type === $r.Type.OR) {
                const r = [];
                for (const o of t.subs) {
                    const u = Xo.simplify(o);
                    if (u.type === $r.Type.NONE) return new $r($r.Type.NONE);
                    if (u.type === $r.Type.OR)
                        for (let d = 0; d < u.subs.length; d++) r.push(u.subs[d]);
                    else r.push(u)
                }
                if (r.length === 0) return new $r($r.Type.NONE);
                if (r.length === 1) return r[0];
                const s = new Set,
                    i = [];
                for (const o of r) o.type === $r.Type.EXACT ? s.has(o.str) || (s.add(o.str), i.push(o)) : i.push(o);
                t.subs = i;
                let a = !0;
                for (const o of i)
                    if (o.type !== $r.Type.EXACT) {
                        a = !1;
                        break
                    } return a && i.length > 1 && (t.ac16 = new FA(i.map(o => {
                    const u = [];
                    for (let d = 0; d < o.str.length; d++) u.push(o.str.charCodeAt(d));
                    return u
                })), t.ac8 = new FA(i.map(o => o.bytes))), t
            }
            return t
        }
    },
    hl = class {
        constructor(e = 0, t = 0) {
            this.head = e, this.tail = t
        }
    },
    UJ = class {
        constructor() {
            this.inst = [], this.start = 0, this.numCap = 2, this.lbStarts = [], this.numLb = 0
        }
        getInst(e) {
            return this.inst[e]
        }
        numInst() {
            return this.inst.length
        }
        addInst(e) {
            this.inst.push(new Le(e))
        }
        skipNop(e) {
            let t = this.inst[e];
            for (; t.op === Le.NOP || t.op === Le.CAPTURE;) t = this.inst[e], e = t.out;
            return t
        }
        prefix() {
            let e = "",
                t = this.skipNop(this.start);
            if (!Le.isRuneOp(t.op) || t.runes.length !== 1) return [t.op === Le.MATCH, e];
            for (; Le.isRuneOp(t.op) && t.runes.length === 1 && (t.arg & Ge.FOLD_CASE) === 0;) e += String.fromCodePoint(t.runes[0]), t = this.skipNop(t.out);
            return [t.op === Le.MATCH, e]
        }
        startCond() {
            let e = 0,
                t = this.start;
            e: for (;;) {
                const r = this.inst[t];
                switch (r.op) {
                    case Le.EMPTY_WIDTH:
                        e |= r.arg;
                        break;
                    case Le.FAIL:
                        return -1;
                    case Le.CAPTURE:
                    case Le.NOP:
                        break;
                    default:
                        break e
                }
                t = r.out
            }
            return e
        }
        patch(e, t) {
            let r = e.head;
            for (; r !== 0;) {
                const s = this.inst[r >> 1];
                (r & 1) === 0 ? (r = s.out, s.out = t) : (r = s.arg, s.arg = t)
            }
        }
        append(e, t) {
            if (e.head === 0) return t;
            if (t.head === 0) return e;
            const r = this.inst[e.tail >> 1];
            return (e.tail & 1) === 0 ? r.out = t.head : r.arg = t.head, new hl(e.head, t.tail)
        }
        toString() {
            let e = "";
            for (let t = 0; t < this.inst.length; t++) {
                const r = e.length;
                e += t, t === this.start && (e += "*"), e += "        ".substring(e.length - r), e += this.inst[t], e += `
`
            }
            return e
        }
    },
    Dv = class {
        constructor(e = 0, t = new hl, r = !1) {
            this.i = e, this.out = t, this.nullable = r
        }
    },
    zJ = class Jh {
        static ANY_RUNE_NOT_NL() {
            return [0, Pe.CODES.get(`
`) - 1, Pe.CODES.get(`
`) + 1, ot.MAX_RUNE]
        }
        static ANY_RUNE() {
            return [0, ot.MAX_RUNE]
        }
        static compileRegexp(t) {
            const r = new Jh,
                s = r.compile(t);
            return r.prog.patch(s.out, r.newInst(Le.MATCH).i), r.prog.start = s.i, r.prog
        }
        static compileSet(t) {
            const r = new Jh;
            if (t.length === 0) return r.prog.start = r.newInst(Le.FAIL).i, r.prog;
            let s = [];
            for (let a = 0; a < t.length; a++) {
                const o = r.compile(t[a]),
                    u = r.newInst(Le.MATCH);
                r.prog.getInst(u.i).arg = a, r.prog.patch(o.out, u.i), s.push(o.i)
            }
            let i = s[0];
            for (let a = 1; a < s.length; a++) {
                const o = r.newInst(Le.ALT),
                    u = r.prog.getInst(o.i);
                u.out = i, u.arg = s[a], i = o.i
            }
            return r.prog.start = i, r.prog
        }
        constructor() {
            this.prog = new UJ, this.newInst(Le.FAIL)
        }
        newInst(t) {
            return this.prog.addInst(t), new Dv(this.prog.numInst() - 1, new hl, !0)
        }
        nop() {
            const t = this.newInst(Le.NOP);
            return t.out = new hl(t.i << 1, t.i << 1), t
        }
        fail() {
            return new Dv
        }
        cap(t) {
            const r = this.newInst(Le.CAPTURE);
            return r.out = new hl(r.i << 1, r.i << 1), this.prog.getInst(r.i).arg = t, this.prog.numCap < t + 1 && (this.prog.numCap = t + 1), r
        }
        cat(t, r) {
            return t.i === 0 || r.i === 0 ? this.fail() : (this.prog.patch(t.out, r.i), new Dv(t.i, r.out, t.nullable && r.nullable))
        }
        alt(t, r) {
            if (t.i === 0) return r;
            if (r.i === 0) return t;
            const s = this.newInst(Le.ALT),
                i = this.prog.getInst(s.i);
            return i.out = t.i, i.arg = r.i, s.out = this.prog.append(t.out, r.out), s.nullable = t.nullable || r.nullable, s
        }
        loop(t, r) {
            const s = this.newInst(Le.ALT),
                i = this.prog.getInst(s.i);
            return r ? (i.arg = t.i, s.out = new hl(s.i << 1, s.i << 1)) : (i.out = t.i, s.out = new hl(s.i << 1 | 1, s.i << 1 | 1)), this.prog.patch(t.out, s.i), s
        }
        quest(t, r) {
            const s = this.newInst(Le.ALT),
                i = this.prog.getInst(s.i);
            return r ? (i.arg = t.i, s.out = new hl(s.i << 1, s.i << 1)) : (i.out = t.i, s.out = new hl(s.i << 1 | 1, s.i << 1 | 1)), s.out = this.prog.append(s.out, t.out), s
        }
        star(t, r) {
            return t.nullable ? this.quest(this.plus(t, r), r) : this.loop(t, r)
        }
        plus(t, r) {
            return new Dv(t.i, this.loop(t, r).out, t.nullable)
        }
        empty(t) {
            const r = this.newInst(Le.EMPTY_WIDTH);
            return this.prog.getInst(r.i).arg = t, r.out = new hl(r.i << 1, r.i << 1), r
        }
        rune(t, r) {
            const s = this.newInst(Le.RUNE);
            s.nullable = !1;
            const i = this.prog.getInst(s.i);
            return i.runes = t, r &= Ge.FOLD_CASE, (t.length !== 1 || ot.simpleFold(t[0]) === t[0]) && (r &= -2), i.arg = r, s.out = new hl(s.i << 1, s.i << 1), (r & Ge.FOLD_CASE) === 0 && t.length === 1 || t.length === 2 && t[0] === t[1] ? i.op = Le.RUNE1 : t.length === 2 && t[0] === 0 && t[1] === ot.MAX_RUNE ? i.op = Le.RUNE_ANY : t.length === 4 && t[0] === 0 && t[1] === Pe.CODES.get(`
`) - 1 && t[2] === Pe.CODES.get(`
`) + 1 && t[3] === ot.MAX_RUNE && (i.op = Le.RUNE_ANY_NOT_NL), s
        }
        lookBehind(t, r) {
            const s = this.newInst(Le.LB_WRITE);
            this.prog.getInst(s.i).arg = r;
            const i = this.rune(Jh.ANY_RUNE(), 0),
                a = this.star(i, !0),
                o = this.cat(a, t);
            this.prog.patch(o.out, s.i);
            const u = this.newInst(Le.LB_CHECK);
            return this.prog.getInst(u.i).arg = r, this.prog.lbStarts.push(o.i), Math.abs(r) > this.prog.numLb && (this.prog.numLb = Math.abs(r)), u.out = new hl(u.i << 1, u.i << 1), u
        }
        compile(t) {
            switch (t.op) {
                case me.Op.NO_MATCH:
                    return this.fail();
                case me.Op.EMPTY_MATCH:
                    return this.nop();
                case me.Op.LITERAL:
                    if (t.runes.length === 0) return this.nop();
                    {
                        let r = null;
                        for (let s of t.runes) {
                            const i = this.rune([s], t.flags);
                            r = r === null ? i : this.cat(r, i)
                        }
                        return r
                    }
                case me.Op.CHAR_CLASS:
                    return this.rune(t.runes, t.flags);
                case me.Op.ANY_CHAR_NOT_NL:
                    return this.rune(Jh.ANY_RUNE_NOT_NL(), 0);
                case me.Op.ANY_CHAR:
                    return this.rune(Jh.ANY_RUNE(), 0);
                case me.Op.BEGIN_LINE:
                    return this.empty(Dt.EMPTY_BEGIN_LINE);
                case me.Op.END_LINE:
                    return this.empty(Dt.EMPTY_END_LINE);
                case me.Op.BEGIN_TEXT:
                    return this.empty(Dt.EMPTY_BEGIN_TEXT);
                case me.Op.END_TEXT:
                    return this.empty(Dt.EMPTY_END_TEXT);
                case me.Op.WORD_BOUNDARY:
                    return this.empty(Dt.EMPTY_WORD_BOUNDARY);
                case me.Op.NO_WORD_BOUNDARY:
                    return this.empty(Dt.EMPTY_NO_WORD_BOUNDARY);
                case me.Op.PLB:
                case me.Op.NLB:
                    return this.lookBehind(this.compile(t.subs[0]), t.lb);
                case me.Op.CAPTURE: {
                    const r = this.cap(t.cap << 1),
                        s = this.compile(t.subs[0]),
                        i = this.cap(t.cap << 1 | 1);
                    return this.cat(this.cat(r, s), i)
                }
                case me.Op.STAR:
                    return this.star(this.compile(t.subs[0]), (t.flags & Ge.NON_GREEDY) !== 0);
                case me.Op.PLUS:
                    return this.plus(this.compile(t.subs[0]), (t.flags & Ge.NON_GREEDY) !== 0);
                case me.Op.QUEST:
                    return this.quest(this.compile(t.subs[0]), (t.flags & Ge.NON_GREEDY) !== 0);
                case me.Op.CONCAT:
                    if (t.subs.length === 0) return this.nop();
                    {
                        let r = null;
                        for (let s of t.subs) {
                            const i = this.compile(s);
                            r = r === null ? i : this.cat(r, i)
                        }
                        return r
                    }
                case me.Op.ALTERNATE:
                    if (t.subs.length === 0) return this.nop();
                    {
                        let r = null;
                        for (let s of t.subs) {
                            const i = this.compile(s);
                            r = r === null ? i : this.alt(r, i)
                        }
                        return r
                    }
                default:
                    throw new SJ("regexp: unhandled case in compile")
            }
        }
    },
    GJ = class Ta {
        static simplify(t) {
            if (t === null) return null;
            switch (t.op) {
                case me.Op.PLB:
                case me.Op.NLB:
                case me.Op.CAPTURE: {
                    const r = Ta.simplify(t.subs[0]);
                    if (r !== t.subs[0]) {
                        const s = me.fromRegexp(t);
                        return s.runes = [], s.subs = [r], s
                    }
                    return t
                }
                case me.Op.CONCAT:
                case me.Op.ALTERNATE: {
                    const r = [];
                    let s = !1;
                    for (let i = 0; i < t.subs.length; i++) {
                        const a = t.subs[i],
                            o = Ta.simplify(a);
                        if (o !== a && (s = !0), t.op === me.Op.CONCAT) {
                            if (o.op === me.Op.NO_MATCH) return new me(me.Op.NO_MATCH);
                            if (o.op === me.Op.EMPTY_MATCH) {
                                s = !0;
                                continue
                            }
                            if (o.op === me.Op.CONCAT) {
                                s = !0;
                                for (let u = 0; u < o.subs.length; u++) r.push(o.subs[u]);
                                continue
                            }
                        } else if (t.op === me.Op.ALTERNATE) {
                            if (o.op === me.Op.NO_MATCH) {
                                s = !0;
                                continue
                            }
                            if (o.op === me.Op.ALTERNATE) {
                                s = !0;
                                for (let u = 0; u < o.subs.length; u++) r.push(o.subs[u]);
                                continue
                            }
                        }
                        r.push(o)
                    }
                    if (s) {
                        if (r.length === 0) return new me(t.op === me.Op.CONCAT ? me.Op.EMPTY_MATCH : me.Op.NO_MATCH);
                        if (r.length === 1) return r[0];
                        const i = me.fromRegexp(t);
                        return i.runes = [], i.subs = r, i
                    }
                    return t
                }
                case me.Op.CHAR_CLASS:
                    return t.runes === null ? t : t.runes.length === 0 ? new me(me.Op.NO_MATCH) : t.runes.length === 2 && t.runes[0] === 0 && t.runes[1] === ot.MAX_RUNE ? new me(me.Op.ANY_CHAR) : t.runes.length === 4 && t.runes[0] === 0 && t.runes[1] === Pe.CODES.get(`
`) - 1 && t.runes[2] === Pe.CODES.get(`
`) + 1 && t.runes[3] === ot.MAX_RUNE ? new me(me.Op.ANY_CHAR_NOT_NL) : t;
                case me.Op.STAR:
                case me.Op.PLUS:
                case me.Op.QUEST: {
                    const r = Ta.simplify(t.subs[0]);
                    return Ta.simplify1(t.op, t.flags, r, t)
                }
                case me.Op.REPEAT: {
                    if (t.min === 0 && t.max === 0) return new me(me.Op.EMPTY_MATCH);
                    const r = Ta.simplify(t.subs[0]);
                    if (t.max === -1) {
                        if (t.min === 0) return Ta.simplify1(me.Op.STAR, t.flags, r, null);
                        if (t.min === 1) return Ta.simplify1(me.Op.PLUS, t.flags, r, null);
                        const i = new me(me.Op.CONCAT),
                            a = [];
                        for (let o = 0; o < t.min - 1; o++) a.push(r);
                        return a.push(Ta.simplify1(me.Op.PLUS, t.flags, r, null)), i.subs = a.slice(0), Ta.simplify(i)
                    }
                    if (t.min === 1 && t.max === 1) return r;
                    let s = null;
                    if (t.min > 0) {
                        s = [];
                        for (let i = 0; i < t.min; i++) s.push(r)
                    }
                    if (t.max > t.min) {
                        let i = Ta.simplify1(me.Op.QUEST, t.flags, r, null);
                        for (let a = t.min + 1; a < t.max; a++) {
                            const o = new me(me.Op.CONCAT);
                            o.subs = [r, i], i = Ta.simplify1(me.Op.QUEST, t.flags, o, null)
                        }
                        if (s === null) return i;
                        s.push(i)
                    }
                    if (s !== null) {
                        const i = new me(me.Op.CONCAT);
                        return i.subs = s.slice(0), Ta.simplify(i)
                    }
                    return new me(me.Op.NO_MATCH)
                }
            }
            return t
        }
        static simplify1(t, r, s, i) {
            if (s.op === me.Op.EMPTY_MATCH) return s;
            if (s.op === me.Op.NO_MATCH) return t === me.Op.PLUS ? s : new me(me.Op.EMPTY_MATCH);
            if (t === s.op && (r & Ge.NON_GREEDY) === (s.flags & Ge.NON_GREEDY)) return s;
            if (i !== null && i.op === t && (i.flags & Ge.NON_GREEDY) === (r & Ge.NON_GREEDY) && s === i.subs[0]) return i;
            const a = new me(t);
            return a.flags = r, a.subs = [s], a
        }
    },
    Ir = class {
        constructor(e, t) {
            this.sign = e, this.cls = t
        }
    };
const $A = [48, 57],
    HA = [9, 10, 12, 13, 32, 32],
    UA = [48, 57, 65, 90, 95, 95, 97, 122],
    zA = new Map([
        ["\\d", new Ir(1, $A)],
        ["\\D", new Ir(-1, $A)],
        ["\\s", new Ir(1, HA)],
        ["\\S", new Ir(-1, HA)],
        ["\\w", new Ir(1, UA)],
        ["\\W", new Ir(-1, UA)]
    ]),
    GA = [48, 57, 65, 90, 97, 122],
    qA = [65, 90, 97, 122],
    KA = [0, 127],
    WA = [9, 9, 32, 32],
    JA = [0, 31, 127, 127],
    VA = [48, 57],
    YA = [33, 126],
    XA = [97, 122],
    QA = [32, 126],
    ZA = [33, 47, 58, 64, 91, 96, 123, 126],
    e3 = [9, 13, 32, 32],
    t3 = [65, 90],
    r3 = [48, 57, 65, 90, 95, 95, 97, 122],
    n3 = [48, 57, 65, 70, 97, 102],
    s3 = new Map([
        ["[:alnum:]", new Ir(1, GA)],
        ["[:^alnum:]", new Ir(-1, GA)],
        ["[:alpha:]", new Ir(1, qA)],
        ["[:^alpha:]", new Ir(-1, qA)],
        ["[:ascii:]", new Ir(1, KA)],
        ["[:^ascii:]", new Ir(-1, KA)],
        ["[:blank:]", new Ir(1, WA)],
        ["[:^blank:]", new Ir(-1, WA)],
        ["[:cntrl:]", new Ir(1, JA)],
        ["[:^cntrl:]", new Ir(-1, JA)],
        ["[:digit:]", new Ir(1, VA)],
        ["[:^digit:]", new Ir(-1, VA)],
        ["[:graph:]", new Ir(1, YA)],
        ["[:^graph:]", new Ir(-1, YA)],
        ["[:lower:]", new Ir(1, XA)],
        ["[:^lower:]", new Ir(-1, XA)],
        ["[:print:]", new Ir(1, QA)],
        ["[:^print:]", new Ir(-1, QA)],
        ["[:punct:]", new Ir(1, ZA)],
        ["[:^punct:]", new Ir(-1, ZA)],
        ["[:space:]", new Ir(1, e3)],
        ["[:^space:]", new Ir(-1, e3)],
        ["[:upper:]", new Ir(1, t3)],
        ["[:^upper:]", new Ir(-1, t3)],
        ["[:word:]", new Ir(1, r3)],
        ["[:^word:]", new Ir(-1, r3)],
        ["[:xdigit:]", new Ir(1, n3)],
        ["[:^xdigit:]", new Ir(-1, n3)]
    ]);
