function qie() {
    return RM || (RM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = _$(),
            r = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/,
            s = /^\w*$/;

        function i(a, o) {
            return Array.isArray(a) ? !1 : typeof a == "number" || typeof a == "boolean" || a == null || t.isSymbol(a) ? !0 : typeof a == "string" && (s.test(a) || !r.test(a)) || o != null && Object.hasOwn(o, a)
        }
        e.isKey = i
    })(tw)), tw
}
var IM;

