function jY(e, t) {
    if (confirm(`Do you want to navigate to ${t}?

WARNING: This link could potentially be dangerous`)) {
        let r = window.open();
        if (r) {
            try {
                r.opener = null
            } catch {}
            r.location.href = t
        } else console.warn("Opening link blocked as opener could not be cleared")
    }
}
var By = li("CharSizeService"),
    pc = li("CoreBrowserService"),
    Fk = li("MouseService"),
    xc = li("RenderService"),
    SY = li("SelectionService"),
    hF = li("CharacterJoinerService"),
    Mf = li("ThemeService"),
    fF = li("LinkProviderService"),
    kY = class {
        constructor() {
            this.listeners = [], this.unexpectedErrorHandler = function(e) {
                setTimeout(() => {
                    throw e.stack ? v3.isErrorNoTelemetry(e) ? new v3(e.message + `

` + e.stack) : new Error(e.message + `

` + e.stack) : e
                }, 0)
            }
        }
        addListener(e) {
            return this.listeners.push(e), () => {
                this._removeListener(e)
            }
        }
        emit(e) {
            this.listeners.forEach(t => {
                t(e)
            })
        }
        _removeListener(e) {
            this.listeners.splice(this.listeners.indexOf(e), 1)
        }
        setUnexpectedErrorHandler(e) {
            this.unexpectedErrorHandler = e
        }
        getUnexpectedErrorHandler() {
            return this.unexpectedErrorHandler
        }
        onUnexpectedError(e) {
            this.unexpectedErrorHandler(e), this.emit(e)
        }
        onUnexpectedExternalError(e) {
            this.unexpectedErrorHandler(e)
        }
    },
    NY = new kY;

function jB(e) {
    EY(e) || NY.onUnexpectedError(e)
}
var Bj = "Canceled";

function EY(e) {
    return e instanceof DY ? !0 : e instanceof Error && e.name === Bj && e.message === Bj
}
