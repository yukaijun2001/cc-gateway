function rE(e, t, r, s, i, a, o, u, d, h) {
    var m = UN(),
        x = m.invert,
        g = m.domain,
        B = h(".%L"),
        _ = h(":%S"),
        b = h("%I:%M"),
        y = h("%I %p"),
        j = h("%a %d"),
        k = h("%b %d"),
        D = h("%B"),
        O = h("%Y");

    function N(S) {
        return (d(S) < S ? B : u(S) < S ? _ : o(S) < S ? b : a(S) < S ? y : s(S) < S ? i(S) < S ? j : k : r(S) < S ? D : O)(S)
    }
    return m.invert = function(S) {
        return new Date(x(S))
    }, m.domain = function(S) {
        return arguments.length ? g(Array.from(S, Rhe)) : g().map(Lhe)
    }, m.ticks = function(S) {
        var E = g();
        return e(E[0], E[E.length - 1], S ?? 10)
    }, m.tickFormat = function(S, E) {
        return E == null ? N : h(E)
    }, m.nice = function(S) {
        var E = g();
        return (!S || typeof S.range != "function") && (S = t(E[0], E[E.length - 1], S ?? 10)), S ? g(cH(E, S)) : m
    }, m.copy = function() {
        return sg(m, rE(e, t, r, s, i, a, o, u, d, h))
    }, m
}

function Ihe() {
    return wl.apply(rE(Tde, Pde, hc, eE, tb, ig, QN, YN, vd, bH).domain([new Date(2e3, 0, 1), new Date(2e3, 0, 2)]), arguments)
}

function Fhe() {
    return wl.apply(rE(Ode, Ade, fc, tE, rb, eb, ZN, XN, vd, CH).domain([Date.UTC(2e3, 0, 1), Date.UTC(2e3, 0, 2)]), arguments)
}

