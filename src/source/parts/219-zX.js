var zX = class extends Gx {
        constructor(e, t, r) {
            super(), this.content = 0, this.combinedData = "", this.fg = e.fg, this.bg = e.bg, this.combinedData = t, this._width = r
        }
        isCombined() {
            return 2097152
        }
        getWidth() {
            return this._width
        }
        getChars() {
            return this.combinedData
        }
        getCode() {
            return 2097151
        }
        setFromCharData(e) {
            throw new Error("not implemented")
        }
        getAsCharData() {
            return [this.fg, this.getChars(), this.getWidth(), this.getCode()]
        }
    },
    e_ = class {
        constructor(e) {
            this._bufferService = e, this._characterJoiners = [], this._nextCharacterJoinerId = 0, this._workCell = new Bl
        }
        register(e) {
            let t = {
                id: this._nextCharacterJoinerId++,
                handler: e
            };
            return this._characterJoiners.push(t), t.id
        }
        deregister(e) {
            for (let t = 0; t < this._characterJoiners.length; t++)
                if (this._characterJoiners[t].id === e) return this._characterJoiners.splice(t, 1), !0;
            return !1
        }
        getJoinedCharacters(e) {
            if (this._characterJoiners.length === 0) return [];
            let t = this._bufferService.buffer.lines.get(e);
            if (!t || t.length === 0) return [];
            let r = [],
                s = t.translateToString(!0),
                i = 0,
                a = 0,
                o = 0,
                u = t.getFg(0),
                d = t.getBg(0);
            for (let h = 0; h < t.getTrimmedLength(); h++)
                if (t.loadCell(h, this._workCell), this._workCell.getWidth() !== 0) {
                    if (this._workCell.fg !== u || this._workCell.bg !== d) {
                        if (h - i > 1) {
                            let m = this._getJoinedRanges(s, o, a, t, i);
                            for (let x = 0; x < m.length; x++) r.push(m[x])
                        }
                        i = h, o = a, u = this._workCell.fg, d = this._workCell.bg
                    }
                    a += this._workCell.getChars().length || Bu.length
                } if (this._bufferService.cols - i > 1) {
                let h = this._getJoinedRanges(s, o, a, t, i);
                for (let m = 0; m < h.length; m++) r.push(h[m])
            }
            return r
        }
        _getJoinedRanges(e, t, r, s, i) {
            let a = e.substring(t, r),
                o = [];
            try {
                o = this._characterJoiners[0].handler(a)
            } catch (u) {
                console.error(u)
            }
            for (let u = 1; u < this._characterJoiners.length; u++) try {
                let d = this._characterJoiners[u].handler(a);
                for (let h = 0; h < d.length; h++) e_._mergeRanges(o, d[h])
            } catch (d) {
                console.error(d)
            }
            return this._stringRangesToCellRanges(o, s, i), o
        }
        _stringRangesToCellRanges(e, t, r) {
            let s = 0,
                i = !1,
                a = 0,
                o = e[s];
            if (o) {
                for (let u = r; u < this._bufferService.cols; u++) {
                    let d = t.getWidth(u),
                        h = t.getString(u).length || Bu.length;
                    if (d !== 0) {
                        if (!i && o[0] <= a && (o[0] = u, i = !0), o[1] <= a) {
                            if (o[1] = u, o = e[++s], !o) break;
                            o[0] <= a ? (o[0] = u, i = !0) : i = !1
                        }
                        a += h
                    }
                }
                o && (o[1] = this._bufferService.cols)
            }
        }
        static _mergeRanges(e, t) {
            let r = !1;
            for (let s = 0; s < e.length; s++) {
                let i = e[s];
                if (r) {
                    if (t[1] <= i[0]) return e[s - 1][1] = t[1], e;
                    if (t[1] <= i[1]) return e[s - 1][1] = Math.max(t[1], i[1]), e.splice(s, 1), e;
                    e.splice(s, 1), s--
                } else {
                    if (t[1] <= i[0]) return e.splice(s, 0, t), e;
                    if (t[1] <= i[1]) return i[0] = Math.min(t[0], i[0]), e;
                    t[0] < i[1] && (i[0] = Math.min(t[0], i[0]), r = !0);
                    continue
                }
            }
            return r ? e[e.length - 1][1] = t[1] : e.push(t), e
        }
    };
e_ = ls([ft(0, Yi)], e_);

function GX(e) {
    return 57508 <= e && e <= 57558
}

function qX(e) {
    return 9472 <= e && e <= 9631
}

function KX(e) {
    return GX(e) || qX(e)
}

