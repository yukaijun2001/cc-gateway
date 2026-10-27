var Rj = class {
    constructor(e, t, r, s, i, a, o) {
        this._document = e, this._characterJoinerService = t, this._optionsService = r, this._coreBrowserService = s, this._coreService = i, this._decorationService = a, this._themeService = o, this._workCell = new Bl, this._columnSelectMode = !1, this.defaultSpacing = 0
    }
    handleSelectionChanged(e, t, r) {
        this._selectionStart = e, this._selectionEnd = t, this._columnSelectMode = r
    }
    createRow(e, t, r, s, i, a, o, u, d, h, m) {
        let x = [],
            g = this._characterJoinerService.getJoinedCharacters(t),
            B = this._themeService.colors,
            _ = e.getNoBgTrimmedLength();
        r && _ < a + 1 && (_ = a + 1);
        let b, y = 0,
            j = "",
            k = 0,
            D = 0,
            O = 0,
            N = 0,
            S = !1,
            E = 0,
            M = !1,
            A = 0,
            z = 0,
            G = [],
            R = h !== -1 && m !== -1;
        for (let K = 0; K < _; K++) {
            e.loadCell(K, this._workCell);
            let P = this._workCell.getWidth();
            if (P === 0) continue;
            let I = !1,
                $ = K >= z,
                Y = K,
                V = this._workCell;
            if (g.length > 0 && K === g[0][0] && $) {
                let le = g.shift(),
                    Ue = this._isCellInSelection(le[0], t);
                for (k = le[0] + 1; k < le[1]; k++) $ && ($ = Ue === this._isCellInSelection(k, t));
                $ && ($ = !r || a < le[0] || a >= le[1]), $ ? (I = !0, V = new zX(this._workCell, e.translateToString(!0, le[0], le[1]), le[1] - le[0]), Y = le[1] - 1, P = V.getWidth()) : z = le[1]
            }
            let W = this._isCellInSelection(K, t),
                X = r && K === a,
                L = R && K >= h && K <= m,
                H = !1;
            this._decorationService.forEachDecorationAtCell(K, t, void 0, le => {
                H = !0
            });
            let re = V.getChars() || Bu;
            if (re === " " && (V.isUnderline() || V.isOverline()) && (re = " "), A = P * u - d.get(re, V.isBold(), V.isItalic()), !b) b = this._document.createElement("span");
            else if (y && (W && M || !W && !M && V.bg === D) && (W && M && B.selectionForeground || V.fg === O) && V.extended.ext === N && L === S && A === E && !X && !I && !H && $) {
                V.isInvisible() ? j += Bu : j += re, y++;
                continue
            } else y && (b.textContent = j), b = this._document.createElement("span"), y = 0, j = "";
            if (D = V.bg, O = V.fg, N = V.extended.ext, S = L, E = A, M = W, I && a >= K && a <= Y && (a = K), !this._coreService.isCursorHidden && X && this._coreService.isCursorInitialized) {
                if (G.push("xterm-cursor"), this._coreBrowserService.isFocused) o && G.push("xterm-cursor-blink"), G.push(s === "bar" ? "xterm-cursor-bar" : s === "underline" ? "xterm-cursor-underline" : "xterm-cursor-block");
                else if (i) switch (i) {
                    case "outline":
                        G.push("xterm-cursor-outline");
                        break;
                    case "block":
                        G.push("xterm-cursor-block");
                        break;
                    case "bar":
                        G.push("xterm-cursor-bar");
                        break;
                    case "underline":
                        G.push("xterm-cursor-underline");
                        break
                }
            }
            if (V.isBold() && G.push("xterm-bold"), V.isItalic() && G.push("xterm-italic"), V.isDim() && G.push("xterm-dim"), V.isInvisible() ? j = Bu : j = V.getChars() || Bu, V.isUnderline() && (G.push(`xterm-underline-${V.extended.underlineStyle}`), j === " " && (j = " "), !V.isUnderlineColorDefault()))
                if (V.isUnderlineColorRGB()) b.style.textDecorationColor = `rgb(${Gx.toColorRGB(V.getUnderlineColor()).join(",")})`;
                else {
                    let le = V.getUnderlineColor();
                    this._optionsService.rawOptions.drawBoldTextInBrightColors && V.isBold() && le < 8 && (le += 8), b.style.textDecorationColor = B.ansi[le].css
                } V.isOverline() && (G.push("xterm-overline"), j === " " && (j = " ")), V.isStrikethrough() && G.push("xterm-strikethrough"), L && (b.style.textDecoration = "underline");
            let ue = V.getFgColor(),
                ye = V.getFgColorMode(),
                Me = V.getBgColor(),
                Re = V.getBgColorMode(),
                We = !!V.isInverse();
            if (We) {
                let le = ue;
                ue = Me, Me = le;
                let Ue = ye;
                ye = Re, Re = Ue
            }
            let _e, Te, De = !1;
            this._decorationService.forEachDecorationAtCell(K, t, void 0, le => {
                le.options.layer !== "top" && De || (le.backgroundColorRGB && (Re = 50331648, Me = le.backgroundColorRGB.rgba >> 8 & 16777215, _e = le.backgroundColorRGB), le.foregroundColorRGB && (ye = 50331648, ue = le.foregroundColorRGB.rgba >> 8 & 16777215, Te = le.foregroundColorRGB), De = le.options.layer === "top")
            }), !De && W && (_e = this._coreBrowserService.isFocused ? B.selectionBackgroundOpaque : B.selectionInactiveBackgroundOpaque, Me = _e.rgba >> 8 & 16777215, Re = 50331648, De = !0, B.selectionForeground && (ye = 50331648, ue = B.selectionForeground.rgba >> 8 & 16777215, Te = B.selectionForeground)), De && G.push("xterm-decoration-top");
            let Z;
            switch (Re) {
                case 16777216:
                case 33554432:
                    Z = B.ansi[Me], G.push(`xterm-bg-${Me}`);
                    break;
                case 50331648:
                    Z = Es.toColor(Me >> 16, Me >> 8 & 255, Me & 255), this._addStyle(b, `background-color:#${M3((Me>>>0).toString(16),"0",6)}`);
                    break;
                case 0:
                default:
                    We ? (Z = B.foreground, G.push("xterm-bg-257")) : Z = B.background
            }
            switch (_e || V.isDim() && (_e = Pn.multiplyOpacity(Z, .5)), ye) {
                case 16777216:
                case 33554432:
                    V.isBold() && ue < 8 && this._optionsService.rawOptions.drawBoldTextInBrightColors && (ue += 8), this._applyMinimumContrast(b, Z, B.ansi[ue], V, _e, void 0) || G.push(`xterm-fg-${ue}`);
                    break;
                case 50331648:
                    let le = Es.toColor(ue >> 16 & 255, ue >> 8 & 255, ue & 255);
                    this._applyMinimumContrast(b, Z, le, V, _e, Te) || this._addStyle(b, `color:#${M3(ue.toString(16),"0",6)}`);
                    break;
                case 0:
                default:
                    this._applyMinimumContrast(b, Z, B.foreground, V, _e, Te) || We && G.push("xterm-fg-257")
            }
            G.length && (b.className = G.join(" "), G.length = 0), !X && !I && !H && $ ? y++ : b.textContent = j, A !== this.defaultSpacing && (b.style.letterSpacing = `${A}px`), x.push(b), K = Y
        }
        return b && y && (b.textContent = j), x
    }
    _applyMinimumContrast(e, t, r, s, i, a) {
        if (this._optionsService.rawOptions.minimumContrastRatio === 1 || KX(s.getCode())) return !1;
        let o = this._getContrastCache(s),
            u;
        if (!i && !a && (u = o.getColor(t.rgba, r.rgba)), u === void 0) {
            let d = this._optionsService.rawOptions.minimumContrastRatio / (s.isDim() ? 2 : 1);
            u = Pn.ensureContrastRatio(i || t, a || r, d), o.setColor((i || t).rgba, (a || r).rgba, u ?? null)
        }
        return u ? (this._addStyle(e, `color:${u.css}`), !0) : !1
    }
    _getContrastCache(e) {
        return e.isDim() ? this._themeService.colors.halfContrastCache : this._themeService.colors.contrastCache
    }
    _addStyle(e, t) {
        e.setAttribute("style", `${e.getAttribute("style")||""}${t};`)
    }
    _isCellInSelection(e, t) {
        let r = this._selectionStart,
            s = this._selectionEnd;
        return !r || !s ? !1 : this._columnSelectMode ? r[0] <= s[0] ? e >= r[0] && t >= r[1] && e < s[0] && t <= s[1] : e < r[0] && t >= r[1] && e >= s[0] && t <= s[1] : t > r[1] && t < s[1] || r[1] === s[1] && t === r[1] && e >= r[0] && e < s[0] || r[1] < s[1] && t === s[1] && e < s[0] || r[1] < s[1] && t === r[1] && e >= r[0]
    }
};
Rj = ls([ft(1, hF), ft(2, Xi), ft(3, pc), ft(4, Gd), ft(5, qx), ft(6, Mf)], Rj);

function M3(e, t, r) {
    for (; e.length < r;) e = t + e;
    return e
}
