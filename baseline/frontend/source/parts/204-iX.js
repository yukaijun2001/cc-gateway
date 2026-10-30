var iX = class jF {
        constructor(t, r, s, i, a) {
            this.ctrlKey = t, this.shiftKey = r, this.altKey = s, this.metaKey = i, this.keyCode = a
        }
        equals(t) {
            return t instanceof jF && this.ctrlKey === t.ctrlKey && this.shiftKey === t.shiftKey && this.altKey === t.altKey && this.metaKey === t.metaKey && this.keyCode === t.keyCode
        }
        getHashCode() {
            let t = this.ctrlKey ? "1" : "0",
                r = this.shiftKey ? "1" : "0",
                s = this.altKey ? "1" : "0",
                i = this.metaKey ? "1" : "0";
            return `K${t}${r}${s}${i}${this.keyCode}`
        }
        isModifierKey() {
            return this.keyCode === 0 || this.keyCode === 5 || this.keyCode === 57 || this.keyCode === 6 || this.keyCode === 4
        }
        toKeybinding() {
            return new aX([this])
        }
        isDuplicateModifierCase() {
            return this.ctrlKey && this.keyCode === 5 || this.shiftKey && this.keyCode === 4 || this.altKey && this.keyCode === 6 || this.metaKey && this.keyCode === 57
        }
    },
    aX = class {
        constructor(e) {
            if (e.length === 0) throw OY("chords");
            this.chords = e
        }
        getHashCode() {
            let e = "";
            for (let t = 0, r = this.chords.length; t < r; t++) t !== 0 && (e += ";"), e += this.chords[t].getHashCode();
            return e
        }
        equals(e) {
            if (e === null || this.chords.length !== e.chords.length) return !1;
            for (let t = 0; t < this.chords.length; t++)
                if (!this.chords[t].equals(e.chords[t])) return !1;
            return !0
        }
    };

