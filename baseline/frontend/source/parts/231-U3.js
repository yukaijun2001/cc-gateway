var U3 = class extends yr {
        constructor(e) {
            super(), this._maxLength = e, this.onDeleteEmitter = this._register(new tt), this.onDelete = this.onDeleteEmitter.event, this.onInsertEmitter = this._register(new tt), this.onInsert = this.onInsertEmitter.event, this.onTrimEmitter = this._register(new tt), this.onTrim = this.onTrimEmitter.event, this._array = new Array(this._maxLength), this._startIndex = 0, this._length = 0
        }
        get maxLength() {
            return this._maxLength
        }
        set maxLength(e) {
            if (this._maxLength === e) return;
            let t = new Array(e);
            for (let r = 0; r < Math.min(e, this.length); r++) t[r] = this._array[this._getCyclicIndex(r)];
            this._array = t, this._maxLength = e, this._startIndex = 0
        }
        get length() {
            return this._length
        }
        set length(e) {
            if (e > this._length)
                for (let t = this._length; t < e; t++) this._array[t] = void 0;
            this._length = e
        }
        get(e) {
            return this._array[this._getCyclicIndex(e)]
        }
        set(e, t) {
            this._array[this._getCyclicIndex(e)] = t
        }
        push(e) {
            this._array[this._getCyclicIndex(this._length)] = e, this._length === this._maxLength ? (this._startIndex = ++this._startIndex % this._maxLength, this.onTrimEmitter.fire(1)) : this._length++
        }
        recycle() {
            if (this._length !== this._maxLength) throw new Error("Can only recycle when the buffer is full");
            return this._startIndex = ++this._startIndex % this._maxLength, this.onTrimEmitter.fire(1), this._array[this._getCyclicIndex(this._length - 1)]
        }
        get isFull() {
            return this._length === this._maxLength
        }
        pop() {
            return this._array[this._getCyclicIndex(this._length-- - 1)]
        }
        splice(e, t, ...r) {
            if (t) {
                for (let s = e; s < this._length - t; s++) this._array[this._getCyclicIndex(s)] = this._array[this._getCyclicIndex(s + t)];
                this._length -= t, this.onDeleteEmitter.fire({
                    index: e,
                    amount: t
                })
            }
            for (let s = this._length - 1; s >= e; s--) this._array[this._getCyclicIndex(s + r.length)] = this._array[this._getCyclicIndex(s)];
            for (let s = 0; s < r.length; s++) this._array[this._getCyclicIndex(e + s)] = r[s];
            if (r.length && this.onInsertEmitter.fire({
                    index: e,
                    amount: r.length
                }), this._length + r.length > this._maxLength) {
                let s = this._length + r.length - this._maxLength;
                this._startIndex += s, this._length = this._maxLength, this.onTrimEmitter.fire(s)
            } else this._length += r.length
        }
        trimStart(e) {
            e > this._length && (e = this._length), this._startIndex += e, this._length -= e, this.onTrimEmitter.fire(e)
        }
        shiftElements(e, t, r) {
            if (!(t <= 0)) {
                if (e < 0 || e >= this._length) throw new Error("start argument out of range");
                if (e + r < 0) throw new Error("Cannot shift elements in list beyond index 0");
                if (r > 0) {
                    for (let i = t - 1; i >= 0; i--) this.set(e + i + r, this.get(e + i));
                    let s = e + t + r - this._length;
                    if (s > 0)
                        for (this._length += s; this._length > this._maxLength;) this._length--, this._startIndex++, this.onTrimEmitter.fire(1)
                } else
                    for (let s = 0; s < t; s++) this.set(e + s + r, this.get(e + s))
            }
        }
        _getCyclicIndex(e) {
            return (this._startIndex + e) % this._maxLength
        }
    },
    Br = 3,
    Ss = Object.freeze(new Gx),
    Rv = 0,
    D0 = 2,
    Ip = class $F {
        constructor(t, r, s = !1) {
            this.isWrapped = s, this._combined = {}, this._extendedAttrs = {}, this._data = new Uint32Array(t * Br);
            let i = r || Bl.fromCharData([0, iF, 1, 0]);
            for (let a = 0; a < t; ++a) this.setCell(a, i);
            this.length = t
        }
        get(t) {
            let r = this._data[t * Br + 0],
                s = r & 2097151;
            return [this._data[t * Br + 1], r & 2097152 ? this._combined[t] : s ? mu(s) : "", r >> 22, r & 2097152 ? this._combined[t].charCodeAt(this._combined[t].length - 1) : s]
        }
        set(t, r) {
            this._data[t * Br + 1] = r[0], r[1].length > 1 ? (this._combined[t] = r[1], this._data[t * Br + 0] = t | 2097152 | r[2] << 22) : this._data[t * Br + 0] = r[1].charCodeAt(0) | r[2] << 22
        }
        getWidth(t) {
            return this._data[t * Br + 0] >> 22
        }
        hasWidth(t) {
            return this._data[t * Br + 0] & 12582912
        }
        getFg(t) {
            return this._data[t * Br + 1]
        }
        getBg(t) {
            return this._data[t * Br + 2]
        }
        hasContent(t) {
            return this._data[t * Br + 0] & 4194303
        }
        getCodePoint(t) {
            let r = this._data[t * Br + 0];
            return r & 2097152 ? this._combined[t].charCodeAt(this._combined[t].length - 1) : r & 2097151
        }
        isCombined(t) {
            return this._data[t * Br + 0] & 2097152
        }
        getString(t) {
            let r = this._data[t * Br + 0];
            return r & 2097152 ? this._combined[t] : r & 2097151 ? mu(r & 2097151) : ""
        }
        isProtected(t) {
            return this._data[t * Br + 2] & 536870912
        }
        loadCell(t, r) {
            return Rv = t * Br, r.content = this._data[Rv + 0], r.fg = this._data[Rv + 1], r.bg = this._data[Rv + 2], r.content & 2097152 && (r.combinedData = this._combined[t]), r.bg & 268435456 && (r.extended = this._extendedAttrs[t]), r
        }
        setCell(t, r) {
            r.content & 2097152 && (this._combined[t] = r.combinedData), r.bg & 268435456 && (this._extendedAttrs[t] = r.extended), this._data[t * Br + 0] = r.content, this._data[t * Br + 1] = r.fg, this._data[t * Br + 2] = r.bg
        }
        setCellFromCodepoint(t, r, s, i) {
            i.bg & 268435456 && (this._extendedAttrs[t] = i.extended), this._data[t * Br + 0] = r | s << 22, this._data[t * Br + 1] = i.fg, this._data[t * Br + 2] = i.bg
        }
        addCodepointToCell(t, r, s) {
            let i = this._data[t * Br + 0];
            i & 2097152 ? this._combined[t] += mu(r) : i & 2097151 ? (this._combined[t] = mu(i & 2097151) + mu(r), i &= -2097152, i |= 2097152) : i = r | 1 << 22, s && (i &= -12582913, i |= s << 22), this._data[t * Br + 0] = i
        }
        insertCells(t, r, s) {
            if (t %= this.length, t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, s), r < this.length - t) {
                let i = new Bl;
                for (let a = this.length - t - r - 1; a >= 0; --a) this.setCell(t + r + a, this.loadCell(t + a, i));
                for (let a = 0; a < r; ++a) this.setCell(t + a, s)
            } else
                for (let i = t; i < this.length; ++i) this.setCell(i, s);
            this.getWidth(this.length - 1) === 2 && this.setCellFromCodepoint(this.length - 1, 0, 1, s)
        }
        deleteCells(t, r, s) {
            if (t %= this.length, r < this.length - t) {
                let i = new Bl;
                for (let a = 0; a < this.length - t - r; ++a) this.setCell(t + a, this.loadCell(t + r + a, i));
                for (let a = this.length - r; a < this.length; ++a) this.setCell(a, s)
            } else
                for (let i = t; i < this.length; ++i) this.setCell(i, s);
            t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, s), this.getWidth(t) === 0 && !this.hasContent(t) && this.setCellFromCodepoint(t, 0, 1, s)
        }
        replaceCells(t, r, s, i = !1) {
            if (i) {
                for (t && this.getWidth(t - 1) === 2 && !this.isProtected(t - 1) && this.setCellFromCodepoint(t - 1, 0, 1, s), r < this.length && this.getWidth(r - 1) === 2 && !this.isProtected(r) && this.setCellFromCodepoint(r, 0, 1, s); t < r && t < this.length;) this.isProtected(t) || this.setCell(t, s), t++;
                return
            }
            for (t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, s), r < this.length && this.getWidth(r - 1) === 2 && this.setCellFromCodepoint(r, 0, 1, s); t < r && t < this.length;) this.setCell(t++, s)
        }
        resize(t, r) {
            if (t === this.length) return this._data.length * 4 * D0 < this._data.buffer.byteLength;
            let s = t * Br;
            if (t > this.length) {
                if (this._data.buffer.byteLength >= s * 4) this._data = new Uint32Array(this._data.buffer, 0, s);
                else {
                    let i = new Uint32Array(s);
                    i.set(this._data), this._data = i
                }
                for (let i = this.length; i < t; ++i) this.setCell(i, r)
            } else {
                this._data = this._data.subarray(0, s);
                let i = Object.keys(this._combined);
                for (let o = 0; o < i.length; o++) {
                    let u = parseInt(i[o], 10);
                    u >= t && delete this._combined[u]
                }
                let a = Object.keys(this._extendedAttrs);
                for (let o = 0; o < a.length; o++) {
                    let u = parseInt(a[o], 10);
                    u >= t && delete this._extendedAttrs[u]
                }
            }
            return this.length = t, s * 4 * D0 < this._data.buffer.byteLength
        }
        cleanupMemory() {
            if (this._data.length * 4 * D0 < this._data.buffer.byteLength) {
                let t = new Uint32Array(this._data.length);
                return t.set(this._data), this._data = t, 1
            }
            return 0
        }
        fill(t, r = !1) {
            if (r) {
                for (let s = 0; s < this.length; ++s) this.isProtected(s) || this.setCell(s, t);
                return
            }
            this._combined = {}, this._extendedAttrs = {};
            for (let s = 0; s < this.length; ++s) this.setCell(s, t)
        }
        copyFrom(t) {
            this.length !== t.length ? this._data = new Uint32Array(t._data) : this._data.set(t._data), this.length = t.length, this._combined = {};
            for (let r in t._combined) this._combined[r] = t._combined[r];
            this._extendedAttrs = {};
            for (let r in t._extendedAttrs) this._extendedAttrs[r] = t._extendedAttrs[r];
            this.isWrapped = t.isWrapped
        }
        clone() {
            let t = new $F(0);
            t._data = new Uint32Array(this._data), t.length = this.length;
            for (let r in this._combined) t._combined[r] = this._combined[r];
            for (let r in this._extendedAttrs) t._extendedAttrs[r] = this._extendedAttrs[r];
            return t.isWrapped = this.isWrapped, t
        }
        getTrimmedLength() {
            for (let t = this.length - 1; t >= 0; --t)
                if (this._data[t * Br + 0] & 4194303) return t + (this._data[t * Br + 0] >> 22);
            return 0
        }
        getNoBgTrimmedLength() {
            for (let t = this.length - 1; t >= 0; --t)
                if (this._data[t * Br + 0] & 4194303 || this._data[t * Br + 2] & 50331648) return t + (this._data[t * Br + 0] >> 22);
            return 0
        }
        copyCellsFrom(t, r, s, i, a) {
            let o = t._data;
            if (a)
                for (let d = i - 1; d >= 0; d--) {
                    for (let h = 0; h < Br; h++) this._data[(s + d) * Br + h] = o[(r + d) * Br + h];
                    o[(r + d) * Br + 2] & 268435456 && (this._extendedAttrs[s + d] = t._extendedAttrs[r + d])
                } else
                    for (let d = 0; d < i; d++) {
                        for (let h = 0; h < Br; h++) this._data[(s + d) * Br + h] = o[(r + d) * Br + h];
                        o[(r + d) * Br + 2] & 268435456 && (this._extendedAttrs[s + d] = t._extendedAttrs[r + d])
                    }
            let u = Object.keys(t._combined);
            for (let d = 0; d < u.length; d++) {
                let h = parseInt(u[d], 10);
                h >= r && (this._combined[h - r + s] = t._combined[h])
            }
        }
        translateToString(t, r, s, i) {
            r = r ?? 0, s = s ?? this.length, t && (s = Math.min(s, this.getTrimmedLength())), i && (i.length = 0);
            let a = "";
            for (; r < s;) {
                let o = this._data[r * Br + 0],
                    u = o & 2097151,
                    d = o & 2097152 ? this._combined[r] : u ? mu(u) : Bu;
                if (a += d, i)
                    for (let h = 0; h < d.length; ++h) i.push(r);
                r += o >> 22 || 1
            }
            return i && i.push(r), a
        }
    };

