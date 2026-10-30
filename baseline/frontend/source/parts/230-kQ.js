var kQ = class {
        constructor(...e) {
            this._entries = new Map;
            for (let [t, r] of e) this.set(t, r)
        }
        set(e, t) {
            let r = this._entries.get(e);
            return this._entries.set(e, t), r
        }
        forEach(e) {
            for (let [t, r] of this._entries.entries()) e(t, r)
        }
        has(e) {
            return this._entries.has(e)
        }
        get(e) {
            return this._entries.get(e)
        }
    },
    NQ = class {
        constructor() {
            this._services = new kQ, this._services.set(Ik, this)
        }
        setService(t, r) {
            this._services.set(t, r)
        }
        getService(t) {
            return this._services.get(t)
        }
        createInstance(t, ...r) {
            let s = yY(t).sort((o, u) => o.index - u.index),
                i = [];
            for (let o of s) {
                let u = this._services.get(o.id);
                if (!u) throw new Error(`[createInstance] ${t.name} depends on UNKNOWN service ${o.id._id}.`);
                i.push(u)
            }
            let a = s.length > 0 ? s[0].index : r.length;
            if (r.length !== a) throw new Error(`[createInstance] First service dependency of ${t.name} at position ${a+1} conflicts with ${r.length} static arguments`);
            return new t(...r, ...i)
        }
    },
    EQ = {
        trace: 0,
        debug: 1,
        info: 2,
        warn: 3,
        error: 4,
        off: 5
    },
    DQ = "xterm.js: ",
    Gj = class extends yr {
        constructor(e) {
            super(), this._optionsService = e, this._logLevel = 5, this._updateLogLevel(), this._register(this._optionsService.onSpecificOptionChange("logLevel", () => this._updateLogLevel()))
        }
        get logLevel() {
            return this._logLevel
        }
        _updateLogLevel() {
            this._logLevel = EQ[this._optionsService.rawOptions.logLevel]
        }
        _evalLazyOptionalParams(e) {
            for (let t = 0; t < e.length; t++) typeof e[t] == "function" && (e[t] = e[t]())
        }
        _log(e, t, r) {
            this._evalLazyOptionalParams(r), e.call(console, (this._optionsService.options.logger ? "" : DQ) + t, ...r)
        }
        trace(e, ...t) {
            var r;
            this._logLevel <= 0 && this._log(((r = this._optionsService.options.logger) == null ? void 0 : r.trace.bind(this._optionsService.options.logger)) ?? console.log, e, t)
        }
        debug(e, ...t) {
            var r;
            this._logLevel <= 1 && this._log(((r = this._optionsService.options.logger) == null ? void 0 : r.debug.bind(this._optionsService.options.logger)) ?? console.log, e, t)
        }
        info(e, ...t) {
            var r;
            this._logLevel <= 2 && this._log(((r = this._optionsService.options.logger) == null ? void 0 : r.info.bind(this._optionsService.options.logger)) ?? console.info, e, t)
        }
        warn(e, ...t) {
            var r;
            this._logLevel <= 3 && this._log(((r = this._optionsService.options.logger) == null ? void 0 : r.warn.bind(this._optionsService.options.logger)) ?? console.warn, e, t)
        }
        error(e, ...t) {
            var r;
            this._logLevel <= 4 && this._log(((r = this._optionsService.options.logger) == null ? void 0 : r.error.bind(this._optionsService.options.logger)) ?? console.error, e, t)
        }
    };
Gj = ls([ft(0, Xi)], Gj);
