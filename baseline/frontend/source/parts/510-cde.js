function cde(e) {
    var t = e.grouping === void 0 || e.thousands === void 0 ? FR : sde($R.call(e.grouping, Number), e.thousands + ""),
        r = e.currency === void 0 ? "" : e.currency[0] + "",
        s = e.currency === void 0 ? "" : e.currency[1] + "",
        i = e.decimal === void 0 ? "." : e.decimal + "",
        a = e.numerals === void 0 ? FR : ide($R.call(e.numerals, String)),
        o = e.percent === void 0 ? "%" : e.percent + "",
        u = e.minus === void 0 ? "−" : e.minus + "",
        d = e.nan === void 0 ? "NaN" : e.nan + "";

    function h(x, g) {
        x = Ox(x);
        var B = x.fill,
            _ = x.align,
            b = x.sign,
            y = x.symbol,
            j = x.zero,
            k = x.width,
            D = x.comma,
            O = x.precision,
            N = x.trim,
            S = x.type;
        S === "n" ? (D = !0, S = "g") : IR[S] || (O === void 0 && (O = 12), N = !0, S = "g"), (j || B === "0" && _ === "=") && (j = !0, B = "0", _ = "=");
        var E = (g && g.prefix !== void 0 ? g.prefix : "") + (y === "$" ? r : y === "#" && /[boxX]/.test(S) ? "0" + S.toLowerCase() : ""),
            M = (y === "$" ? s : /[%p]/.test(S) ? o : "") + (g && g.suffix !== void 0 ? g.suffix : ""),
            A = IR[S],
            z = /[defgprs%]/.test(S);
        O = O === void 0 ? 6 : /[gprs]/.test(S) ? Math.max(1, Math.min(21, O)) : Math.max(0, Math.min(20, O));

        function G(R) {
            var K = E,
                P = M,
                I, $, Y;
            if (S === "c") P = A(R) + P, R = "";
            else {
                R = +R;
                var V = R < 0 || 1 / R < 0;
                if (R = isNaN(R) ? d : A(Math.abs(R), O), N && (R = lde(R)), V && +R == 0 && b !== "+" && (V = !1), K = (V ? b === "(" ? b : u : b === "-" || b === "(" ? "" : b) + K, P = (S === "s" && !isNaN(R) && U_ !== void 0 ? HR[8 + U_ / 3] : "") + P + (V && b === "(" ? ")" : ""), z) {
                    for (I = -1, $ = R.length; ++I < $;)
                        if (Y = R.charCodeAt(I), 48 > Y || Y > 57) {
                            P = (Y === 46 ? i + R.slice(I + 1) : R.slice(I)) + P, R = R.slice(0, I);
                            break
                        }
                }
            }
            D && !j && (R = t(R, 1 / 0));
            var W = K.length + R.length + P.length,
                X = W < k ? new Array(k - W + 1).join(B) : "";
            switch (D && j && (R = t(X + R, X.length ? k - P.length : 1 / 0), X = ""), _) {
                case "<":
                    R = K + R + P + X;
                    break;
                case "=":
                    R = K + X + R + P;
                    break;
                case "^":
                    R = X.slice(0, W = X.length >> 1) + K + R + P + X.slice(W);
                    break;
                default:
                    R = X + K + R + P;
                    break
            }
            return a(R)
        }
        return G.toString = function() {
            return x + ""
        }, G
    }

    function m(x, g) {
        var B = Math.max(-8, Math.min(8, Math.floor(wf(g) / 3))) * 3,
            _ = Math.pow(10, -B),
            b = h((x = Ox(x), x.type = "f", x), {
                suffix: HR[8 + B / 3]
            });
        return function(y) {
            return b(_ * y)
        }
    }
    return {
        format: h,
        formatPrefix: m
    }
}
var hB, GN, iH;
ude({
    thousands: ",",
    grouping: [3],
    currency: ["$", ""]
});

function ude(e) {
    return hB = cde(e), GN = hB.format, iH = hB.formatPrefix, hB
}

function dde(e) {
    return Math.max(0, -wf(Math.abs(e)))
}

function hde(e, t) {
    return Math.max(0, Math.max(-8, Math.min(8, Math.floor(wf(t) / 3))) * 3 - wf(Math.abs(e)))
}

function fde(e, t) {
    return e = Math.abs(e), t = Math.abs(t) - e, Math.max(0, wf(t) - wf(e)) + 1
}

