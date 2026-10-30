function g8(e) {
    if (!Ld(e) || Gy(e)) return e;
    const t = e[Ha];
    let r, s = !0;
    if (t) {
        if (!t.modified_) return t.base_;
        t.finalized_ = !0, r = PS(e, t.scope_.immer_.useStrictShallowCopy_), s = t.scope_.immer_.shouldUseStrictIteration()
    } else r = PS(e, !0);
    return S_(r, (i, a) => {
        m8(r, i, g8(a))
    }, s), t && (t.finalized_ = !1), r
}
var roe = new eoe;
roe.produce;
var noe = {
        settings: {
            layout: "horizontal",
            align: "center",
            verticalAlign: "middle",
            itemSorter: "value"
        },
        size: {
            width: 0,
            height: 0
        },
        payload: []
    },
    v8 = Pi({
        name: "legend",
        initialState: noe,
        reducers: {
            setLegendSize(e, t) {
                e.size.width = t.payload.width, e.size.height = t.payload.height
            },
            setLegendSettings(e, t) {
                e.settings.align = t.payload.align, e.settings.layout = t.payload.layout, e.settings.verticalAlign = t.payload.verticalAlign, e.settings.itemSorter = t.payload.itemSorter
            },
            addLegendPayload: {
                reducer(e, t) {
                    e.payload.push(t.payload)
                },
                prepare: Ln()
            },
            replaceLegendPayload: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload, i = gl(e).payload.indexOf(r);
                    i > -1 && (e.payload[i] = s)
                },
                prepare: Ln()
            },
            removeLegendPayload: {
                reducer(e, t) {
                    var r = gl(e).payload.indexOf(t.payload);
                    r > -1 && e.payload.splice(r, 1)
                },
                prepare: Ln()
            }
        }
    }),
    {
        setLegendSize: zbe,
        setLegendSettings: Gbe,
        addLegendPayload: soe,
        replaceLegendPayload: ioe,
        removeLegendPayload: aoe
    } = v8.actions,
    loe = v8.reducer,
    pw = {
        exports: {}
    },
    xw = {};
/**
 * @license React
 * use-sync-external-store-with-selector.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var bL;

