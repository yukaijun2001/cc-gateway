function x7() {
    return UO || (UO = 1, (function(e) {
        function t($, Y) {
            var V = $.length;
            $.push(Y);
            e: for (; 0 < V;) {
                var W = V - 1 >>> 1,
                    X = $[W];
                if (0 < i(X, Y)) $[W] = Y, $[V] = X, V = W;
                else break e
            }
        }

        function r($) {
            return $.length === 0 ? null : $[0]
        }

        function s($) {
            if ($.length === 0) return null;
            var Y = $[0],
                V = $.pop();
            if (V !== Y) {
                $[0] = V;
                e: for (var W = 0, X = $.length, L = X >>> 1; W < L;) {
                    var H = 2 * (W + 1) - 1,
                        re = $[H],
                        ue = H + 1,
                        ye = $[ue];
                    if (0 > i(re, V)) ue < X && 0 > i(ye, re) ? ($[W] = ye, $[ue] = V, W = ue) : ($[W] = re, $[H] = V, W = H);
                    else if (ue < X && 0 > i(ye, V)) $[W] = ye, $[ue] = V, W = ue;
                    else break e
                }
            }
            return Y
        }

        function i($, Y) {
            var V = $.sortIndex - Y.sortIndex;
            return V !== 0 ? V : $.id - Y.id
        }
        if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
            var a = performance;
            e.unstable_now = function() {
                return a.now()
            }
        } else {
            var o = Date,
                u = o.now();
            e.unstable_now = function() {
                return o.now() - u
            }
        }
        var d = [],
            h = [],
            m = 1,
            x = null,
            g = 3,
            B = !1,
            _ = !1,
            b = !1,
            y = !1,
            j = typeof setTimeout == "function" ? setTimeout : null,
            k = typeof clearTimeout == "function" ? clearTimeout : null,
            D = typeof setImmediate < "u" ? setImmediate : null;

        function O($) {
            for (var Y = r(h); Y !== null;) {
                if (Y.callback === null) s(h);
                else if (Y.startTime <= $) s(h), Y.sortIndex = Y.expirationTime, t(d, Y);
                else break;
                Y = r(h)
            }
        }

        function N($) {
            if (b = !1, O($), !_)
                if (r(d) !== null) _ = !0, S || (S = !0, R());
                else {
                    var Y = r(h);
                    Y !== null && I(N, Y.startTime - $)
                }
        }
        var S = !1,
            E = -1,
            M = 5,
            A = -1;

        function z() {
            return y ? !0 : !(e.unstable_now() - A < M)
        }

        function G() {
            if (y = !1, S) {
                var $ = e.unstable_now();
                A = $;
                var Y = !0;
                try {
                    e: {
                        _ = !1,
                        b && (b = !1, k(E), E = -1),
                        B = !0;
                        var V = g;
                        try {
                            t: {
                                for (O($), x = r(d); x !== null && !(x.expirationTime > $ && z());) {
                                    var W = x.callback;
                                    if (typeof W == "function") {
                                        x.callback = null, g = x.priorityLevel;
                                        var X = W(x.expirationTime <= $);
                                        if ($ = e.unstable_now(), typeof X == "function") {
                                            x.callback = X, O($), Y = !0;
                                            break t
                                        }
                                        x === r(d) && s(d), O($)
                                    } else s(d);
                                    x = r(d)
                                }
                                if (x !== null) Y = !0;
                                else {
                                    var L = r(h);
                                    L !== null && I(N, L.startTime - $), Y = !1
                                }
                            }
                            break e
                        }
                        finally {
                            x = null, g = V, B = !1
                        }
                        Y = void 0
                    }
                }
                finally {
                    Y ? R() : S = !1
                }
            }
        }
        var R;
        if (typeof D == "function") R = function() {
            D(G)
        };
        else if (typeof MessageChannel < "u") {
            var K = new MessageChannel,
                P = K.port2;
            K.port1.onmessage = G, R = function() {
                P.postMessage(null)
            }
        } else R = function() {
            j(G, 0)
        };

        function I($, Y) {
            E = j(function() {
                $(e.unstable_now())
            }, Y)
        }
        e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function($) {
            $.callback = null
        }, e.unstable_forceFrameRate = function($) {
            0 > $ || 125 < $ ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : M = 0 < $ ? Math.floor(1e3 / $) : 5
        }, e.unstable_getCurrentPriorityLevel = function() {
            return g
        }, e.unstable_next = function($) {
            switch (g) {
                case 1:
                case 2:
                case 3:
                    var Y = 3;
                    break;
                default:
                    Y = g
            }
            var V = g;
            g = Y;
            try {
                return $()
            } finally {
                g = V
            }
        }, e.unstable_requestPaint = function() {
            y = !0
        }, e.unstable_runWithPriority = function($, Y) {
            switch ($) {
                case 1:
                case 2:
                case 3:
                case 4:
                case 5:
                    break;
                default:
                    $ = 3
            }
            var V = g;
            g = $;
            try {
                return Y()
            } finally {
                g = V
            }
        }, e.unstable_scheduleCallback = function($, Y, V) {
            var W = e.unstable_now();
            switch (typeof V == "object" && V !== null ? (V = V.delay, V = typeof V == "number" && 0 < V ? W + V : W) : V = W, $) {
                case 1:
                    var X = -1;
                    break;
                case 2:
                    X = 250;
                    break;
                case 5:
                    X = 1073741823;
                    break;
                case 4:
                    X = 1e4;
                    break;
                default:
                    X = 5e3
            }
            return X = V + X, $ = {
                id: m++,
                callback: Y,
                priorityLevel: $,
                startTime: V,
                expirationTime: X,
                sortIndex: -1
            }, V > W ? ($.sortIndex = V, t(h, $), r(d) === null && $ === r(h) && (b ? (k(E), E = -1) : b = !0, I(N, V - W))) : ($.sortIndex = X, t(d, $), _ || B || (_ = !0, S || (S = !0, R()))), $
        }, e.unstable_shouldYield = z, e.unstable_wrapCallback = function($) {
            var Y = g;
            return function() {
                var V = g;
                g = Y;
                try {
                    return $.apply(this, arguments)
                } finally {
                    g = V
                }
            }
        }
    })(t0)), t0
}
var zO;

function g7() {
    return zO || (zO = 1, e0.exports = x7()), e0.exports
}
var r0 = {
        exports: {}
    },
    Di = {};
/**
 * @license React
 * react-dom.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var GO;

