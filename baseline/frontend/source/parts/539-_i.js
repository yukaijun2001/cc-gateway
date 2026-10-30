class _i {
    static parse(t) {
        var r, [, s, i] = (r = Oxe.exec(t)) !== null && r !== void 0 ? r : [];
        return s == null ? _i.NaN : new _i(parseFloat(s), i ?? "")
    }
    constructor(t, r) {
        this.num = t, this.unit = r, this.num = t, this.unit = r, cc(t) && (this.unit = ""), r !== "" && !Dxe.test(r) && (this.num = NaN, this.unit = ""), Pxe(r) && (this.num = Mxe(t, r), this.unit = "px")
    }
    add(t) {
        return this.unit !== t.unit ? new _i(NaN, "") : new _i(this.num + t.num, this.unit)
    }
    subtract(t) {
        return this.unit !== t.unit ? new _i(NaN, "") : new _i(this.num - t.num, this.unit)
    }
    multiply(t) {
        return this.unit !== "" && t.unit !== "" && this.unit !== t.unit ? new _i(NaN, "") : new _i(this.num * t.num, this.unit || t.unit)
    }
    divide(t) {
        return this.unit !== "" && t.unit !== "" && this.unit !== t.unit ? new _i(NaN, "") : new _i(this.num / t.num, this.unit || t.unit)
    }
    toString() {
        return "".concat(this.num).concat(this.unit)
    }
    isNaN() {
        return cc(this.num)
    }
}
WU = _i;
kxe(_i, "NaN", new WU(NaN, ""));

