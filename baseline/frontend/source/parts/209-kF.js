var kF = class {
    constructor() {
        this._hooks = new Cu, this._pointerMoveCallback = null, this._onStopCallback = null
    }
    dispose() {
        this.stopMonitoring(!1), this._hooks.dispose()
    }
    stopMonitoring(e, t) {
        if (!this.isMonitoring()) return;
        this._hooks.clear(), this._pointerMoveCallback = null;
        let r = this._onStopCallback;
        this._onStopCallback = null, e && r && r(t)
    }
    isMonitoring() {
        return !!this._pointerMoveCallback
    }
    startMonitoring(e, t, r, s, i) {
        this.isMonitoring() && this.stopMonitoring(!1), this._pointerMoveCallback = s, this._onStopCallback = i;
        let a = e;
        try {
            e.setPointerCapture(t), this._hooks.add(Kn(() => {
                try {
                    e.releasePointerCapture(t)
                } catch {}
            }))
        } catch {
            a = lo(e)
        }
        this._hooks.add(nr(a, Qs.POINTER_MOVE, o => {
            if (o.buttons !== r) {
                this.stopMonitoring(!0);
                return
            }
            o.preventDefault(), this._pointerMoveCallback(o)
        })), this._hooks.add(nr(a, Qs.POINTER_UP, o => this.stopMonitoring(!0)))
    }
};

