function l_e(e) {
    var {
        clipPathId: t,
        props: r,
        pathRef: s,
        previousPointsRef: i,
        longestAnimatedLengthRef: a
    } = e, {
        points: o,
        strokeDasharray: u,
        isAnimationActive: d,
        animationBegin: h,
        animationDuration: m,
        animationEasing: x,
        animateNewValues: g,
        width: B,
        height: _,
        onAnimationEnd: b,
        onAnimationStart: y
    } = r, j = i.current, k = wN(o, "recharts-line-"), D = p.useRef(k), [O, N] = p.useState(!1), S = !O, E = p.useCallback(() => {
        typeof b == "function" && b(), N(!1)
    }, [b]), M = p.useCallback(() => {
        typeof y == "function" && y(), N(!0)
    }, [y]), A = a_e(s.current), z = p.useRef(0);
    D.current !== k && (z.current = a.current, D.current = k);
    var G = z.current;
    return p.createElement(i_e, {
        points: o,
        showLabels: S
    }, r.children, p.createElement(CN, {
        animationId: k,
        begin: h,
        duration: m,
        isActive: d,
        easing: x,
        onAnimationEnd: E,
        onAnimationStart: M,
        key: k
    }, R => {
        var K = ma(G, A + G, R),
            P = Math.min(K, A),
            I;
        if (d)
            if (u) {
                var $ = "".concat(u).split(/[,\s]+/gim).map(W => parseFloat(W));
                I = n_e(P, A, $)
            } else I = bz(A, P);
        else I = u == null ? void 0 : String(u);
        if (R > 0 && A > 0 && (i.current = o, a.current = Math.max(a.current, P)), j) {
            var Y = j.length / o.length,
                V = R === 1 ? o : o.map((W, X) => {
                    var L = Math.floor(X * Y);
                    if (j[L]) {
                        var H = j[L];
                        return ao(ao({}, W), {}, {
                            x: ma(H.x, W.x, R),
                            y: ma(H.y, W.y, R)
                        })
                    }
                    return g ? ao(ao({}, W), {}, {
                        x: ma(B * 2, W.x, R),
                        y: ma(_ / 2, W.y, R)
                    }) : ao(ao({}, W), {}, {
                        x: W.x,
                        y: W.y
                    })
                });
            return i.current = V, p.createElement(oI, {
                props: r,
                points: V,
                clipPathId: t,
                pathRef: s,
                strokeDasharray: I
            })
        }
        return p.createElement(oI, {
            props: r,
            points: o,
            clipPathId: t,
            pathRef: s,
            strokeDasharray: I
        })
    }), p.createElement(yge, {
        label: r.label
    }))
}

