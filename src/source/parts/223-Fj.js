var Fj = class extends yr {
    constructor(e, t, r) {
        super(), this._optionsService = r, this.width = 0, this.height = 0, this._onCharSizeChange = this._register(new tt), this.onCharSizeChange = this._onCharSizeChange.event;
        try {
            this._measureStrategy = this._register(new ZX(this._optionsService))
        } catch {
            this._measureStrategy = this._register(new QX(e, t, this._optionsService))
        }
        this._register(this._optionsService.onMultipleOptionChange(["fontFamily", "fontSize"], () => this.measure()))
    }
    get hasValidSize() {
        return this.width > 0 && this.height > 0
    }
    measure() {
        let e = this._measureStrategy.measure();
        (e.width !== this.width || e.height !== this.height) && (this.width = e.width, this.height = e.height, this._onCharSizeChange.fire())
    }
};
Fj = ls([ft(2, Xi)], Fj);
