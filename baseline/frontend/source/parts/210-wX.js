function wX(e, t, r) {
    let s = null,
        i = null;
    if (typeof r.value == "function" ? (s = "value", i = r.value, i.length !== 0 && console.warn("Memoize should only be used in functions with zero parameters")) : typeof r.get == "function" && (s = "get", i = r.get), !i) throw new Error("not supported");
    let a = `$memoize$${t}`;
    r[s] = function(...o) {
        return this.hasOwnProperty(a) || Object.defineProperty(this, a, {
            configurable: !1,
            enumerable: !1,
            writable: !1,
            value: i.apply(this, o)
        }), this[a]
    }
}
var no;
(e => (e.Tap = "-xterm-gesturetap", e.Change = "-xterm-gesturechange", e.Start = "-xterm-gesturestart", e.End = "-xterm-gesturesend", e.Contextmenu = "-xterm-gesturecontextmenu"))(no || (no = {}));
