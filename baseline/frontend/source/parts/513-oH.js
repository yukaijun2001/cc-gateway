function oH(e) {
    var t;

    function r(s) {
        return s == null || isNaN(s = +s) ? t : s
    }
    return r.invert = r, r.domain = r.range = function(s) {
        return arguments.length ? (e = Array.from(s, $_), r) : e.slice()
    }, r.unknown = function(s) {
        return arguments.length ? (t = s, r) : t
    }, r.copy = function() {
        return oH(e).unknown(t)
    }, e = arguments.length ? Array.from(e, $_) : [0, 1], Ou(r)
}

function cH(e, t) {
    e = e.slice();
    var r = 0,
        s = e.length - 1,
        i = e[r],
        a = e[s],
        o;
    return a < i && (o = r, r = s, s = o, o = i, i = a, a = o), e[r] = t.floor(i), e[s] = t.ceil(a), e
}

function UR(e) {
    return Math.log(e)
}

function zR(e) {
    return Math.exp(e)
}

function mde(e) {
    return -Math.log(-e)
}

function pde(e) {
    return -Math.exp(-e)
}

function xde(e) {
    return isFinite(e) ? +("1e" + e) : e < 0 ? 0 : e
}

function gde(e) {
    return e === 10 ? xde : e === Math.E ? Math.exp : t => Math.pow(e, t)
}

function vde(e) {
    return e === Math.E ? Math.log : e === 10 && Math.log10 || e === 2 && Math.log2 || (e = Math.log(e), t => Math.log(t) / e)
}

function GR(e) {
    return (t, r) => -e(-t, r)
}

