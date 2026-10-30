function lX(e) {
    if (e.charCode) {
        let r = String.fromCharCode(e.charCode).toUpperCase();
        return wF.fromString(r)
    }
    let t = e.keyCode;
    if (t === 3) return 7;
    if (kj) switch (t) {
        case 59:
            return 85;
        case 60:
            if (eX) return 97;
            break;
        case 61:
            return 86;
        case 107:
            return 109;
        case 109:
            return 111;
        case 173:
            return 88;
        case 224:
            if (mo) return 57;
            break
    } else if (VY && (mo && t === 93 || !mo && t === 92)) return 57;
    return sX[t] || 0
}
var oX = mo ? 256 : 2048,
    cX = 512,
    uX = 1024,
    dX = mo ? 2048 : 256,
    w3 = class {
        constructor(e) {
            var r;
            this._standardKeyboardEventBrand = !0;
            let t = e;
            this.browserEvent = t, this.target = t.target, this.ctrlKey = t.ctrlKey, this.shiftKey = t.shiftKey, this.altKey = t.altKey, this.metaKey = t.metaKey, this.altGraphKey = (r = t.getModifierState) == null ? void 0 : r.call(t, "AltGraph"), this.keyCode = lX(t), this.code = t.code, this.ctrlKey = this.ctrlKey || this.keyCode === 5, this.altKey = this.altKey || this.keyCode === 6, this.shiftKey = this.shiftKey || this.keyCode === 4, this.metaKey = this.metaKey || this.keyCode === 57, this._asKeybinding = this._computeKeybinding(), this._asKeyCodeChord = this._computeKeyCodeChord()
        }
        preventDefault() {
            this.browserEvent && this.browserEvent.preventDefault && this.browserEvent.preventDefault()
        }
        stopPropagation() {
            this.browserEvent && this.browserEvent.stopPropagation && this.browserEvent.stopPropagation()
        }
        toKeyCodeChord() {
            return this._asKeyCodeChord
        }
        equals(e) {
            return this._asKeybinding === e
        }
        _computeKeybinding() {
            let e = 0;
            this.keyCode !== 5 && this.keyCode !== 4 && this.keyCode !== 6 && this.keyCode !== 57 && (e = this.keyCode);
            let t = 0;
            return this.ctrlKey && (t |= oX), this.altKey && (t |= cX), this.shiftKey && (t |= uX), this.metaKey && (t |= dX), t |= e, t
        }
        _computeKeyCodeChord() {
            let e = 0;
            return this.keyCode !== 5 && this.keyCode !== 4 && this.keyCode !== 6 && this.keyCode !== 57 && (e = this.keyCode), new iX(this.ctrlKey, this.shiftKey, this.altKey, this.metaKey, e)
        }
    },
    j3 = new WeakMap;

function hX(e) {
    if (!e.parent || e.parent === e) return null;
    try {
        let t = e.location,
            r = e.parent.location;
        if (t.origin !== "null" && r.origin !== "null" && t.origin !== r.origin) return null
    } catch {
        return null
    }
    return e.parent
}
