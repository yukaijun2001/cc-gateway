function cY({
    accountId: e,
    session: t
}) {
    const r = sY(e, t),
        s = p.useRef(null),
        i = p.useCallback(() => {
            const o = s.current;
            o && o.scrollHeight - o.scrollTop - o.clientHeight < 60 && r.loadMore()
        }, [r]),
        a = r.detail ? Object.entries(r.detail).filter(([o]) => o !== "id" && o !== "_wid") : [];
    return n.jsxs("div", {
        className: "flex flex-col gap-3 flex-1 min-h-0",
        children: [n.jsx("div", {
            className: "flex flex-wrap gap-1 shrink-0",
            children: mj.map(o => n.jsx("button", {
                type: "button",
                onClick: () => r.setMode(o.key),
                className: `font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded border transition-colors ${r.mode===o.key?"border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]":"border-[var(--rule)] text-[var(--ink-3)] hover:bg-[var(--mute-bg)]"}`,
                children: o.label
            }, o.key))
        }), n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)] leading-relaxed shrink-0",
            children: r.module.blurb
        }), n.jsxs("div", {
            className: "flex flex-wrap items-center gap-2 shrink-0",
            children: [r.module.filters.map(o => {
                var u;
                return o.kind === "select" ? n.jsx("select", {
                    value: r.filter[o.key] ?? "",
                    onChange: d => r.setFilter({
                        ...r.filter,
                        [o.key]: d.target.value
                    }),
                    className: "font-mono text-[11px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)]",
                    children: (u = o.options) == null ? void 0 : u.map(d => n.jsx("option", {
                        value: d.value,
                        children: d.label
                    }, d.value))
                }, o.key) : n.jsx("input", {
                    value: r.filter[o.key] ?? "",
                    placeholder: o.placeholder,
                    onChange: d => r.setFilter({
                        ...r.filter,
                        [o.key]: d.target.value
                    }),
                    className: "font-mono text-[11px] px-2 py-1 rounded border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-2)] w-[160px]"
                }, o.key)
            }), n.jsxs("label", {
                className: "flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] cursor-pointer",
                children: [n.jsx("input", {
                    type: "checkbox",
                    checked: r.auto,
                    onChange: o => r.setAuto(o.target.checked)
                }), "自动刷新"]
            }), n.jsx("button", {
                type: "button",
                onClick: () => void r.refresh(),
                disabled: r.loading,
                className: "font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded border border-[var(--rule)] text-[var(--ink-2)] hover:bg-[var(--mute-bg)] disabled:opacity-50",
                children: "刷新"
            }), n.jsxs("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)] tabular-nums",
                children: [r.items.length, " 条"]
            })]
        }), r.error && n.jsx("div", {
            className: "text-[11px] text-[var(--err)] shrink-0",
            children: r.error
        }), n.jsxs("div", {
            className: "grid grid-cols-2 gap-3 flex-1 min-h-0",
            children: [n.jsxs("div", {
                ref: s,
                onScroll: i,
                className: "min-h-0 overflow-auto rounded border border-[var(--rule)]",
                children: [r.loading && r.items.length === 0 && n.jsx("div", {
                    className: "p-3 text-[11px] text-[var(--ink-3)]",
                    children: "载入中…"
                }), !r.loading && r.items.length === 0 && n.jsx("div", {
                    className: "p-3 text-[11px] text-[var(--ink-3)] whitespace-pre-line",
                    children: r.module.empty
                }), r.items.map(o => {
                    const u = Mp(o),
                        d = r.selectedId === u;
                    return n.jsxs("button", {
                        type: "button",
                        onClick: () => r.select(u),
                        className: `w-full text-left px-2 py-1.5 flex items-center gap-2 font-mono text-[11px] border-b border-[var(--rule)] transition-colors ${d?"bg-[var(--surface-2)]":"hover:bg-[var(--mute-bg)]"}`,
                        children: [n.jsx("span", {
                            className: "text-[var(--ink-3)] tabular-nums shrink-0",
                            children: iY(o.time)
                        }), n.jsx(aY, {
                            mode: r.mode,
                            row: o
                        })]
                    }, u)
                }), r.loadingMore && n.jsx("div", {
                    className: "p-2 text-[11px] text-[var(--ink-3)]",
                    children: "载入更多…"
                }), r.exhausted && r.items.length > 0 && n.jsx("div", {
                    className: "p-2 text-[10px] text-[var(--ink-3)] text-center",
                    children: "— 到底了 —"
                })]
            }), n.jsxs("div", {
                className: "min-h-0 overflow-auto rounded border border-[var(--rule)] p-2",
                children: [r.selectedId === null && n.jsx("div", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: "选一条看详情"
                }), r.loadingDetail && n.jsx("div", {
                    className: "text-[11px] text-[var(--ink-3)]",
                    children: "载入中…"
                }), !r.loadingDetail && r.detail && a.map(([o, u]) => n.jsx(oY, {
                    accountId: e,
                    session: t,
                    name: o,
                    value: u
                }, `${r.selectedId}:${o}`))]
            })]
        })]
    })
}
/**
 * Copyright (c) 2014-2024 The xterm.js authors. All rights reserved.
 * @license MIT
 *
 * Copyright (c) 2012-2013, Christopher Jeffrey (MIT License)
 * @license MIT
 *
 * Originally forked from (with the author's permission):
 *   Fabrice Bellard's javascript vt100 for jslinux:
 *   http://bellard.org/jslinux/
 *   Copyright (c) 2011 Fabrice Bellard
 */
var uY = 2,
    dY = 1,
    hY = class {
        activate(e) {
            this._terminal = e
        }
        dispose() {}
        fit() {
            let e = this.proposeDimensions();
            if (!e || !this._terminal || isNaN(e.cols) || isNaN(e.rows)) return;
            let t = this._terminal._core;
            (this._terminal.rows !== e.rows || this._terminal.cols !== e.cols) && (t._renderService.clear(), this._terminal.resize(e.cols, e.rows))
        }
        proposeDimensions() {
            var x;
            if (!this._terminal || !this._terminal.element || !this._terminal.element.parentElement) return;
            let e = this._terminal._core._renderService.dimensions;
            if (e.css.cell.width === 0 || e.css.cell.height === 0) return;
            let t = this._terminal.options.scrollback === 0 ? 0 : ((x = this._terminal.options.overviewRuler) == null ? void 0 : x.width) || 14,
                r = window.getComputedStyle(this._terminal.element.parentElement),
                s = parseInt(r.getPropertyValue("height")),
                i = Math.max(0, parseInt(r.getPropertyValue("width"))),
                a = window.getComputedStyle(this._terminal.element),
                o = {
                    top: parseInt(a.getPropertyValue("padding-top")),
                    bottom: parseInt(a.getPropertyValue("padding-bottom")),
                    right: parseInt(a.getPropertyValue("padding-right")),
                    left: parseInt(a.getPropertyValue("padding-left"))
                },
                u = o.top + o.bottom,
                d = o.right + o.left,
                h = s - u,
                m = i - d - t;
            return {
                cols: Math.max(uY, Math.floor(m / e.css.cell.width)),
                rows: Math.max(dY, Math.floor(h / e.css.cell.height))
            }
        }
    };
/**
 * Copyright (c) 2014-2024 The xterm.js authors. All rights reserved.
 * @license MIT
 *
 * Copyright (c) 2012-2013, Christopher Jeffrey (MIT License)
 * @license MIT
 *
 * Originally forked from (with the author's permission):
 *   Fabrice Bellard's javascript vt100 for jslinux:
 *   http://bellard.org/jslinux/
 *   Copyright (c) 2011 Fabrice Bellard
 */
var rF = Object.defineProperty,
    fY = Object.getOwnPropertyDescriptor,
    mY = (e, t) => {
        for (var r in t) rF(e, r, {
            get: t[r],
            enumerable: !0
        })
    },
    ls = (e, t, r, s) => {
        for (var i = s > 1 ? void 0 : s ? fY(t, r) : t, a = e.length - 1, o; a >= 0; a--)(o = e[a]) && (i = (s ? o(t, r, i) : o(i)) || i);
        return s && i && rF(t, r, i), i
    },
    ft = (e, t) => (r, s) => t(r, s, e),
    m3 = "Terminal input",
    pj = {
        get: () => m3,
        set: e => m3 = e
    },
    p3 = "Too much output to announce, navigate to rows manually to read",
    xj = {
        get: () => p3,
        set: e => p3 = e
    };

function pY(e) {
    return e.replace(/\r?\n/g, "\r")
}

function xY(e, t) {
    return t ? "\x1B[200~" + e + "\x1B[201~" : e
}

function gY(e, t) {
    e.clipboardData && e.clipboardData.setData("text/plain", t.selectionText), e.preventDefault()
}

function vY(e, t, r, s) {
    if (e.stopPropagation(), e.clipboardData) {
        let i = e.clipboardData.getData("text/plain");
        nF(i, t, r, s)
    }
}

function nF(e, t, r, s) {
    e = pY(e), e = xY(e, r.decPrivateModes.bracketedPasteMode && s.rawOptions.ignoreBracketedPasteMode !== !0), r.triggerDataEvent(e, !0), t.value = ""
}

function sF(e, t, r) {
    let s = r.getBoundingClientRect(),
        i = e.clientX - s.left - 10,
        a = e.clientY - s.top - 10;
    t.style.width = "20px", t.style.height = "20px", t.style.left = `${i}px`, t.style.top = `${a}px`, t.style.zIndex = "1000", t.focus()
}

function x3(e, t, r, s, i) {
    sF(e, t, r), i && s.rightClickSelect(e), t.value = s.selectionText, t.select()
}

function mu(e) {
    return e > 65535 ? (e -= 65536, String.fromCharCode((e >> 10) + 55296) + String.fromCharCode(e % 1024 + 56320)) : String.fromCharCode(e)
}

function vy(e, t = 0, r = e.length) {
    let s = "";
    for (let i = t; i < r; ++i) {
        let a = e[i];
        a > 65535 ? (a -= 65536, s += String.fromCharCode((a >> 10) + 55296) + String.fromCharCode(a % 1024 + 56320)) : s += String.fromCharCode(a)
    }
    return s
}
