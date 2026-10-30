function axe() {
    var e = $t(EN),
        t = $t(DN),
        r = Ts();
    p.useEffect(() => {
        if (e == null) return Rf;
        var s = (i, a, o) => {
            t !== o && e === i && r(Xpe(a))
        };
        return Tx.on(y5, s), () => {
            Tx.off(y5, s)
        }
    }, [r, t, e])
}

function lxe() {
    var e = Ts();
    p.useEffect(() => {
        e(Jpe())
    }, [e]), ixe(), axe()
}

