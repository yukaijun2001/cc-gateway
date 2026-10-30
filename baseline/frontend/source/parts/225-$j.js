var $j = class {
    constructor(e, t) {
        this._renderService = e, this._charSizeService = t
    }
    getCoords(e, t, r, s, i) {
        return nQ(window, e, t, r, s, this._charSizeService.hasValidSize, this._renderService.dimensions.css.cell.width, this._renderService.dimensions.css.cell.height, i)
    }
    getMouseReportCoords(e, t) {
        let r = Kk(window, e, t);
        if (this._charSizeService.hasValidSize) return r[0] = Math.min(Math.max(r[0], 0), this._renderService.dimensions.css.canvas.width - 1), r[1] = Math.min(Math.max(r[1], 0), this._renderService.dimensions.css.canvas.height - 1), {
            col: Math.floor(r[0] / this._renderService.dimensions.css.cell.width),
            row: Math.floor(r[1] / this._renderService.dimensions.css.cell.height),
            x: Math.floor(r[0]),
            y: Math.floor(r[1])
        }
    }
};
$j = ls([ft(0, xc), ft(1, By)], $j);
