var Bn, Ge = (Bn = class {}, Ye(Bn, "FOLD_CASE", 1), Ye(Bn, "LITERAL", 2), Ye(Bn, "CLASS_NL", 4), Ye(Bn, "DOT_NL", 8), Ye(Bn, "ONE_LINE", 16), Ye(Bn, "NON_GREEDY", 32), Ye(Bn, "PERL_X", 64), Ye(Bn, "UNICODE_GROUPS", 128), Ye(Bn, "WAS_DOLLAR", 256), Ye(Bn, "LOOKBEHIND", 512), Ye(Bn, "MATCH_NL", Bn.CLASS_NL | Bn.DOT_NL), Ye(Bn, "PERL", Bn.CLASS_NL | Bn.ONE_LINE | Bn.PERL_X | Bn.UNICODE_GROUPS), Ye(Bn, "POSIX", 0), Ye(Bn, "UNANCHORED", 0), Ye(Bn, "ANCHOR_START", 1), Ye(Bn, "ANCHOR_BOTH", 2), Bn);
const Nh = {
        CASE_INSENSITIVE: 1,
        DOTALL: 2,
        MULTILINE: 4,
        DISABLE_UNICODE_GROUPS: 8,
        LONGEST_MATCH: 16,
        LOOKBEHINDS: 512
    },
    cx = 128,
    lj = new Int32Array(cx),
    oj = new Int32Array(cx),
    Sv = 65535;
for (let e = 0; e < cx; e++) e >= 97 && e <= 122 ? lj[e] = e - 32 : lj[e] = e, e >= 65 && e <= 90 ? oj[e] = e + 32 : oj[e] = e;
var Vw, Pe = (Vw = class {
        static toUpperCase(e) {
            if (e < cx) return lj[e];
            const t = String.fromCodePoint(e).toUpperCase(),
                r = t.codePointAt(0) > Sv ? 2 : 1;
            if (t.length > r) return e;
            const s = String.fromCodePoint(t.codePointAt(0)).toLowerCase(),
                i = s.codePointAt(0) > Sv ? 2 : 1;
            return s.length > i || s.codePointAt(0) !== e ? e : t.codePointAt(0)
        }
        static toLowerCase(e) {
            if (e < cx) return oj[e];
            const t = String.fromCodePoint(e).toLowerCase(),
                r = t.codePointAt(0) > Sv ? 2 : 1;
            if (t.length > r) return e;
            const s = String.fromCodePoint(t.codePointAt(0)).toUpperCase(),
                i = s.codePointAt(0) > Sv ? 2 : 1;
            return s.length > i || s.codePointAt(0) !== e ? e : t.codePointAt(0)
        }
    }, Ye(Vw, "CODES", new Map([
        ["\x07", 7],
        ["\b", 8],
        ["	", 9],
        [`
`, 10],
        ["\v", 11],
        ["\f", 12],
        ["\r", 13],
        [" ", 32],
        ['"', 34],
        ["$", 36],
        ["&", 38],
        ["'", 39],
        ["(", 40],
        [")", 41],
        ["*", 42],
        ["+", 43],
        ["-", 45],
        [".", 46],
        ["0", 48],
        ["1", 49],
        ["2", 50],
        ["3", 51],
        ["4", 52],
        ["5", 53],
        ["6", 54],
        ["7", 55],
        ["8", 56],
        ["9", 57],
        [":", 58],
        ["<", 60],
        [">", 62],
        ["?", 63],
        ["A", 65],
        ["B", 66],
        ["C", 67],
        ["F", 70],
        ["P", 80],
        ["Q", 81],
        ["U", 85],
        ["Z", 90],
        ["[", 91],
        ["\\", 92],
        ["]", 93],
        ["^", 94],
        ["_", 95],
        ["`", 96],
        ["a", 97],
        ["b", 98],
        ["f", 102],
        ["i", 105],
        ["m", 109],
        ["n", 110],
        ["r", 114],
        ["s", 115],
        ["t", 116],
        ["v", 118],
        ["x", 120],
        ["z", 122],
        ["{", 123],
        ["|", 124],
        ["}", 125]
    ])), Vw),
    ie = class {
        constructor(e, t = !1) {
            this.data = e, this.isStride1 = t, this.SIZE = t ? 2 : 3
        }
        getLo(e) {
            return this.data[e * this.SIZE]
        }
        getHi(e) {
            return this.data[e * this.SIZE + 1]
        }
        getStride(e) {
            return this.isStride1 ? 1 : this.data[e * this.SIZE + 2]
        }
        get length() {
            return this.data.length / this.SIZE
        }
    };
const T4 = new Uint8Array(256);
for (let e = 0, t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-"; e < 64; e++) T4[t.charCodeAt(e)] = e;
const P4 = e => {
        const t = [];
        let r = 0,
            s = 0;
        for (let i = 0; i < e.length; i++) {
            let a = T4[e.charCodeAt(i)];
            r |= (a & 31) << s, (a & 32) === 0 ? (t.push(r), r = 0, s = 0) : s += 5
        }
        return t
    },
    ae = (e, t) => {
        const r = P4(e),
            s = t ? r.length / 2 : r.length / 3,
            i = new Uint32Array(s * 3);
        let a = 0,
            o = 0;
        for (let u = 0; u < s; u++) a += r[o++], i[u * 3] = a, a += r[o++], i[u * 3 + 1] = a, i[u * 3 + 2] = t ? 1 : r[o++];
        return i
    },
    bJ = e => {
        const t = P4(e),
            r = new Map;
        let s = 0;
        for (let i = 0; i < t.length; i += 2) {
            s += t[i];
            const a = t[i + 1],
                o = a >>> 1 ^ -(a & 1);
            r.set(s, s + o)
        }
        return r
    };
