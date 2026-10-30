function h7() {
    if (IO) return Rm;
    IO = 1;
    var e = Symbol.for("react.transitional.element"),
        t = Symbol.for("react.fragment");

    function r(s, i, a) {
        var o = null;
        if (a !== void 0 && (o = "" + a), i.key !== void 0 && (o = "" + i.key), "key" in i) {
            a = {};
            for (var u in i) u !== "key" && (a[u] = i[u])
        } else a = i;
        return i = a.ref, {
            $$typeof: e,
            type: s,
            key: o,
            ref: i !== void 0 ? i : null,
            props: a
        }
    }
    return Rm.Fragment = t, Rm.jsx = r, Rm.jsxs = r, Rm
}
var FO;

function f7() {
    return FO || (FO = 1, XC.exports = h7()), XC.exports
}
var n = f7(),
    QC = {
        exports: {}
    },
    or = {};
/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var $O;

