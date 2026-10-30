var xF = class gF {
    constructor() {
        this._toDispose = new Set, this._isDisposed = !1
    }
    dispose() {
        this._isDisposed || (this._isDisposed = !0, this.clear())
    }
    get isDisposed() {
        return this._isDisposed
    }
    clear() {
        if (this._toDispose.size !== 0) try {
            Od(this._toDispose)
        } finally {
            this._toDispose.clear()
        }
    }
    add(t) {
        if (!t) return t;
        if (t === this) throw new Error("Cannot register a disposable on itself!");
        return this._isDisposed ? gF.DISABLE_DISPOSED_WARNING || console.warn(new Error("Trying to add a disposable to a DisposableStore that has already been disposed of. The added object will be leaked!").stack) : this._toDispose.add(t), t
    }
    delete(t) {
        if (t) {
            if (t === this) throw new Error("Cannot dispose a disposable on itself!");
            this._toDispose.delete(t), t.dispose()
        }
    }
    deleteAndLeak(t) {
        t && this._toDispose.has(t) && (this._toDispose.delete(t), void 0)
    }
};
xF.DISABLE_DISPOSED_WARNING = !1;
var Cu = xF,
    yr = class {
        constructor() {
            this._store = new Cu, this._store
        }
        dispose() {
            this._store.dispose()
        }
        _register(e) {
            if (e === this) throw new Error("Cannot register a disposable on itself!");
            return this._store.add(e)
        }
    };
yr.None = Object.freeze({
    dispose() {}
});
