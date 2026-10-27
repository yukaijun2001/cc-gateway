function Sie() {
    if (EM) return X1;
    EM = 1;
    var e = Ef();

    function t(x, g) {
        return x === g && (x !== 0 || 1 / x === 1 / g) || x !== x && g !== g
    }
    var r = typeof Object.is == "function" ? Object.is : t,
        s = e.useState,
        i = e.useEffect,
        a = e.useLayoutEffect,
        o = e.useDebugValue;

    function u(x, g) {
        var B = g(),
            _ = s({
                inst: {
                    value: B,
                    getSnapshot: g
                }
            }),
            b = _[0].inst,
            y = _[1];
        return a(function() {
            b.value = B, b.getSnapshot = g, d(b) && y({
                inst: b
            })
        }, [x, B, g]), i(function() {
            return d(b) && y({
                inst: b
            }), x(function() {
                d(b) && y({
                    inst: b
                })
            })
        }, [x]), o(B), B
    }

    function d(x) {
        var g = x.getSnapshot;
        x = x.value;
        try {
            var B = g();
            return !r(x, B)
        } catch {
            return !0
        }
    }

    function h(x, g) {
        return g()
    }
    var m = typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u" ? h : u;
    return X1.useSyncExternalStore = e.useSyncExternalStore !== void 0 ? e.useSyncExternalStore : m, X1
}
var DM;

function kie() {
    return DM || (DM = 1, Y1.exports = Sie()), Y1.exports
}
/**
 * @license React
 * use-sync-external-store-shim/with-selector.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var OM;

