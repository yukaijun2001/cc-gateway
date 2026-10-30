function fie() {
    return pM || (pM = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            return ArrayBuffer.isView(r) && !(r instanceof DataView)
        }
        e.isTypedArray = t
    })($1)), $1
}
var xM;

