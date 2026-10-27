var Uk = class {
        constructor() {
            this._keyCodeToStr = [], this._strToKeyCode = Object.create(null)
        }
        define(e, t) {
            this._keyCodeToStr[e] = t, this._strToKeyCode[t.toLowerCase()] = e
        }
        keyCodeToStr(e) {
            return this._keyCodeToStr[e]
        }
        strToKeyCode(e) {
            return this._strToKeyCode[e.toLowerCase()] || 0
        }
    },
    S0 = new Uk,
    b3 = new Uk,
    C3 = new Uk,
    sX = new Array(230),
    wF;
(e => {
    function t(u) {
        return S0.keyCodeToStr(u)
    }
    e.toString = t;

    function r(u) {
        return S0.strToKeyCode(u)
    }
    e.fromString = r;

    function s(u) {
        return b3.keyCodeToStr(u)
    }
    e.toUserSettingsUS = s;

    function i(u) {
        return C3.keyCodeToStr(u)
    }
    e.toUserSettingsGeneral = i;

    function a(u) {
        return b3.strToKeyCode(u) || C3.strToKeyCode(u)
    }
    e.fromUserSettings = a;

    function o(u) {
        if (u >= 98 && u <= 113) return null;
        switch (u) {
            case 16:
                return "Up";
            case 18:
                return "Down";
            case 15:
                return "Left";
            case 17:
                return "Right"
        }
        return S0.keyCodeToStr(u)
    }
    e.toElectronAccelerator = o
})(wF || (wF = {}));
