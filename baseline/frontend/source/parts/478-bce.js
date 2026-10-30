class bce {
    setTimeout(t) {
        var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0,
            s = performance.now(),
            i = null,
            a = o => {
                o - s >= r ? t(o) : typeof requestAnimationFrame == "function" && (i = requestAnimationFrame(a))
            };
        return i = requestAnimationFrame(a), () => {
            i != null && cancelAnimationFrame(i)
        }
    }
}

function Cce() {
    return yce(new bce)
}
var wce = p.createContext(Cce);

function jce(e, t) {
    var r = p.useContext(wce);
    return p.useMemo(() => t ?? r(e), [e, t, r])
}
var Sce = {
        begin: 0,
        duration: 1e3,
        easing: "ease",
        isActive: !0,
        canBegin: !0,
        onAnimationEnd: () => {},
        onAnimationStart: () => {}
    },
    $L = {
        t: 0
    },
    Bw = {
        t: 1
    };

