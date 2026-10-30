var pX = class {
        constructor() {
            this._isCancelled = !1, this._emitter = null
        }
        cancel() {
            this._isCancelled || (this._isCancelled = !0, this._emitter && (this._emitter.fire(void 0), this.dispose()))
        }
        get isCancellationRequested() {
            return this._isCancelled
        }
        get onCancellationRequested() {
            return this._isCancelled ? SF : (this._emitter || (this._emitter = new tt), this._emitter.event)
        }
        dispose() {
            this._emitter && (this._emitter.dispose(), this._emitter = null)
        }
    },
    zk = class {
        constructor(e, t) {
            this._isDisposed = !1, this._token = -1, typeof e == "function" && typeof t == "number" && this.setIfNotSet(e, t)
        }
        dispose() {
            this.cancel(), this._isDisposed = !0
        }
        cancel() {
            this._token !== -1 && (clearTimeout(this._token), this._token = -1)
        }
        cancelAndSet(e, t) {
            if (this._isDisposed) throw new yj("Calling 'cancelAndSet' on a disposed TimeoutTimer");
            this.cancel(), this._token = setTimeout(() => {
                this._token = -1, e()
            }, t)
        }
        setIfNotSet(e, t) {
            if (this._isDisposed) throw new yj("Calling 'setIfNotSet' on a disposed TimeoutTimer");
            this._token === -1 && (this._token = setTimeout(() => {
                this._token = -1, e()
            }, t))
        }
    },
    xX = class {
        constructor() {
            this.disposable = void 0, this.isDisposed = !1
        }
        cancel() {
            var t;
            (t = this.disposable) == null || t.dispose(), this.disposable = void 0
        }
        cancelAndSet(t, r, s = globalThis) {
            if (this.isDisposed) throw new yj("Calling 'cancelAndSet' on a disposed IntervalTimer");
            this.cancel();
            let i = s.setInterval(() => {
                t()
            }, r);
            this.disposable = Kn(() => {
                s.clearInterval(i), this.disposable = void 0
            })
        }
        dispose() {
            this.cancel(), this.isDisposed = !0
        }
    },
    gX;
(e => {
    async function t(s) {
        let i, a = await Promise.all(s.map(o => o.then(u => u, u => {
            i || (i = u)
        })));
        if (typeof i < "u") throw i;
        return a
    }
    e.settled = t;

    function r(s) {
        return new Promise(async (i, a) => {
            try {
                await s(i, a)
            } catch (o) {
                a(o)
            }
        })
    }
    e.withAsyncBody = r
})(gX || (gX = {}));
