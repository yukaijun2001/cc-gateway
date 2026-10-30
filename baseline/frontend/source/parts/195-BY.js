var BY = class {
        constructor() {
            this._interim = 0
        }
        clear() {
            this._interim = 0
        }
        decode(e, t) {
            let r = e.length;
            if (!r) return 0;
            let s = 0,
                i = 0;
            if (this._interim) {
                let a = e.charCodeAt(i++);
                56320 <= a && a <= 57343 ? t[s++] = (this._interim - 55296) * 1024 + a - 56320 + 65536 : (t[s++] = this._interim, t[s++] = a), this._interim = 0
            }
            for (let a = i; a < r; ++a) {
                let o = e.charCodeAt(a);
                if (55296 <= o && o <= 56319) {
                    if (++a >= r) return this._interim = o, s;
                    let u = e.charCodeAt(a);
                    56320 <= u && u <= 57343 ? t[s++] = (o - 55296) * 1024 + u - 56320 + 65536 : (t[s++] = o, t[s++] = u);
                    continue
                }
                o !== 65279 && (t[s++] = o)
            }
            return s
        }
    },
    _Y = class {
        constructor() {
            this.interim = new Uint8Array(3)
        }
        clear() {
            this.interim.fill(0)
        }
        decode(e, t) {
            let r = e.length;
            if (!r) return 0;
            let s = 0,
                i, a, o, u, d = 0,
                h = 0;
            if (this.interim[0]) {
                let g = !1,
                    B = this.interim[0];
                B &= (B & 224) === 192 ? 31 : (B & 240) === 224 ? 15 : 7;
                let _ = 0,
                    b;
                for (;
                    (b = this.interim[++_] & 63) && _ < 4;) B <<= 6, B |= b;
                let y = (this.interim[0] & 224) === 192 ? 2 : (this.interim[0] & 240) === 224 ? 3 : 4,
                    j = y - _;
                for (; h < j;) {
                    if (h >= r) return 0;
                    if (b = e[h++], (b & 192) !== 128) {
                        h--, g = !0;
                        break
                    } else this.interim[_++] = b, B <<= 6, B |= b & 63
                }
                g || (y === 2 ? B < 128 ? h-- : t[s++] = B : y === 3 ? B < 2048 || B >= 55296 && B <= 57343 || B === 65279 || (t[s++] = B) : B < 65536 || B > 1114111 || (t[s++] = B)), this.interim.fill(0)
            }
            let m = r - 4,
                x = h;
            for (; x < r;) {
                for (; x < m && !((i = e[x]) & 128) && !((a = e[x + 1]) & 128) && !((o = e[x + 2]) & 128) && !((u = e[x + 3]) & 128);) t[s++] = i, t[s++] = a, t[s++] = o, t[s++] = u, x += 4;
                if (i = e[x++], i < 128) t[s++] = i;
                else if ((i & 224) === 192) {
                    if (x >= r) return this.interim[0] = i, s;
                    if (a = e[x++], (a & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (d = (i & 31) << 6 | a & 63, d < 128) {
                        x--;
                        continue
                    }
                    t[s++] = d
                } else if ((i & 240) === 224) {
                    if (x >= r) return this.interim[0] = i, s;
                    if (a = e[x++], (a & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (x >= r) return this.interim[0] = i, this.interim[1] = a, s;
                    if (o = e[x++], (o & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (d = (i & 15) << 12 | (a & 63) << 6 | o & 63, d < 2048 || d >= 55296 && d <= 57343 || d === 65279) continue;
                    t[s++] = d
                } else if ((i & 248) === 240) {
                    if (x >= r) return this.interim[0] = i, s;
                    if (a = e[x++], (a & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (x >= r) return this.interim[0] = i, this.interim[1] = a, s;
                    if (o = e[x++], (o & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (x >= r) return this.interim[0] = i, this.interim[1] = a, this.interim[2] = o, s;
                    if (u = e[x++], (u & 192) !== 128) {
                        x--;
                        continue
                    }
                    if (d = (i & 7) << 18 | (a & 63) << 12 | (o & 63) << 6 | u & 63, d < 65536 || d > 1114111) continue;
                    t[s++] = d
                }
            }
            return s
        }
    },
    iF = "",
    Bu = " ",
    Gx = class aF {
        constructor() {
            this.fg = 0, this.bg = 0, this.extended = new QB
        }
        static toColorRGB(t) {
            return [t >>> 16 & 255, t >>> 8 & 255, t & 255]
        }
        static fromColorRGB(t) {
            return (t[0] & 255) << 16 | (t[1] & 255) << 8 | t[2] & 255
        }
        clone() {
            let t = new aF;
            return t.fg = this.fg, t.bg = this.bg, t.extended = this.extended.clone(), t
        }
        isInverse() {
            return this.fg & 67108864
        }
        isBold() {
            return this.fg & 134217728
        }
        isUnderline() {
            return this.hasExtendedAttrs() && this.extended.underlineStyle !== 0 ? 1 : this.fg & 268435456
        }
        isBlink() {
            return this.fg & 536870912
        }
        isInvisible() {
            return this.fg & 1073741824
        }
        isItalic() {
            return this.bg & 67108864
        }
        isDim() {
            return this.bg & 134217728
        }
        isStrikethrough() {
            return this.fg & 2147483648
        }
        isProtected() {
            return this.bg & 536870912
        }
        isOverline() {
            return this.bg & 1073741824
        }
        getFgColorMode() {
            return this.fg & 50331648
        }
        getBgColorMode() {
            return this.bg & 50331648
        }
        isFgRGB() {
            return (this.fg & 50331648) === 50331648
        }
        isBgRGB() {
            return (this.bg & 50331648) === 50331648
        }
        isFgPalette() {
            return (this.fg & 50331648) === 16777216 || (this.fg & 50331648) === 33554432
        }
        isBgPalette() {
            return (this.bg & 50331648) === 16777216 || (this.bg & 50331648) === 33554432
        }
        isFgDefault() {
            return (this.fg & 50331648) === 0
        }
        isBgDefault() {
            return (this.bg & 50331648) === 0
        }
        isAttributeDefault() {
            return this.fg === 0 && this.bg === 0
        }
        getFgColor() {
            switch (this.fg & 50331648) {
                case 16777216:
                case 33554432:
                    return this.fg & 255;
                case 50331648:
                    return this.fg & 16777215;
                default:
                    return -1
            }
        }
        getBgColor() {
            switch (this.bg & 50331648) {
                case 16777216:
                case 33554432:
                    return this.bg & 255;
                case 50331648:
                    return this.bg & 16777215;
                default:
                    return -1
            }
        }
        hasExtendedAttrs() {
            return this.bg & 268435456
        }
        updateExtended() {
            this.extended.isEmpty() ? this.bg &= -268435457 : this.bg |= 268435456
        }
        getUnderlineColor() {
            if (this.bg & 268435456 && ~this.extended.underlineColor) switch (this.extended.underlineColor & 50331648) {
                case 16777216:
                case 33554432:
                    return this.extended.underlineColor & 255;
                case 50331648:
                    return this.extended.underlineColor & 16777215;
                default:
                    return this.getFgColor()
            }
            return this.getFgColor()
        }
        getUnderlineColorMode() {
            return this.bg & 268435456 && ~this.extended.underlineColor ? this.extended.underlineColor & 50331648 : this.getFgColorMode()
        }
        isUnderlineColorRGB() {
            return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 50331648 : this.isFgRGB()
        }
        isUnderlineColorPalette() {
            return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 16777216 || (this.extended.underlineColor & 50331648) === 33554432 : this.isFgPalette()
        }
        isUnderlineColorDefault() {
            return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 0 : this.isFgDefault()
        }
        getUnderlineStyle() {
            return this.fg & 268435456 ? this.bg & 268435456 ? this.extended.underlineStyle : 1 : 0
        }
        getUnderlineVariantOffset() {
            return this.extended.underlineVariantOffset
        }
    },
    QB = class lF {
        constructor(t = 0, r = 0) {
            this._ext = 0, this._urlId = 0, this._ext = t, this._urlId = r
        }
        get ext() {
            return this._urlId ? this._ext & -469762049 | this.underlineStyle << 26 : this._ext
        }
        set ext(t) {
            this._ext = t
        }
        get underlineStyle() {
            return this._urlId ? 5 : (this._ext & 469762048) >> 26
        }
        set underlineStyle(t) {
            this._ext &= -469762049, this._ext |= t << 26 & 469762048
        }
        get underlineColor() {
            return this._ext & 67108863
        }
        set underlineColor(t) {
            this._ext &= -67108864, this._ext |= t & 67108863
        }
        get urlId() {
            return this._urlId
        }
        set urlId(t) {
            this._urlId = t
        }
        get underlineVariantOffset() {
            let t = (this._ext & 3758096384) >> 29;
            return t < 0 ? t ^ 4294967288 : t
        }
        set underlineVariantOffset(t) {
            this._ext &= 536870911, this._ext |= t << 29 & 3758096384
        }
        clone() {
            return new lF(this._ext, this._urlId)
        }
        isEmpty() {
            return this.underlineStyle === 0 && this._urlId === 0
        }
    },
    Bl = class oF extends Gx {
        constructor() {
            super(...arguments), this.content = 0, this.fg = 0, this.bg = 0, this.extended = new QB, this.combinedData = ""
        }
        static fromCharData(t) {
            let r = new oF;
            return r.setFromCharData(t), r
        }
        isCombined() {
            return this.content & 2097152
        }
        getWidth() {
            return this.content >> 22
        }
        getChars() {
            return this.content & 2097152 ? this.combinedData : this.content & 2097151 ? mu(this.content & 2097151) : ""
        }
        getCode() {
            return this.isCombined() ? this.combinedData.charCodeAt(this.combinedData.length - 1) : this.content & 2097151
        }
        setFromCharData(t) {
            this.fg = t[0], this.bg = 0;
            let r = !1;
            if (t[1].length > 2) r = !0;
            else if (t[1].length === 2) {
                let s = t[1].charCodeAt(0);
                if (55296 <= s && s <= 56319) {
                    let i = t[1].charCodeAt(1);
                    56320 <= i && i <= 57343 ? this.content = (s - 55296) * 1024 + i - 56320 + 65536 | t[2] << 22 : r = !0
                } else r = !0
            } else this.content = t[1].charCodeAt(0) | t[2] << 22;
            r && (this.combinedData = t[1], this.content = 2097152 | t[2] << 22)
        }
        getAsCharData() {
            return [this.fg, this.getChars(), this.getWidth(), this.getCode()]
        }
    },
    g3 = "di$target",
    gj = "di$dependencies",
    C0 = new Map;

function yY(e) {
    return e[gj] || []
}

function li(e) {
    if (C0.has(e)) return C0.get(e);
    let t = function(r, s, i) {
        if (arguments.length !== 3) throw new Error("@IServiceName-decorator can only be used to decorate a parameter");
        bY(t, r, i)
    };
    return t._id = e, C0.set(e, t), t
}

function bY(e, t, r) {
    t[g3] === t ? t[gj].push({
        id: e,
        index: r
    }) : (t[gj] = [{
        id: e,
        index: r
    }], t[g3] = t)
}
var Yi = li("BufferService"),
    cF = li("CoreMouseService"),
    Gd = li("CoreService"),
    CY = li("CharsetService"),
    Ik = li("InstantiationService"),
    uF = li("LogService"),
    Xi = li("OptionsService"),
    dF = li("OscLinkService"),
    wY = li("UnicodeService"),
    qx = li("DecorationService"),
    vj = class {
        constructor(e, t, r) {
            this._bufferService = e, this._optionsService = t, this._oscLinkService = r
        }
        provideLinks(e, t) {
            var m;
            let r = this._bufferService.buffer.lines.get(e - 1);
            if (!r) {
                t(void 0);
                return
            }
            let s = [],
                i = this._optionsService.rawOptions.linkHandler,
                a = new Bl,
                o = r.getTrimmedLength(),
                u = -1,
                d = -1,
                h = !1;
            for (let x = 0; x < o; x++)
                if (!(d === -1 && !r.hasContent(x))) {
                    if (r.loadCell(x, a), a.hasExtendedAttrs() && a.extended.urlId)
                        if (d === -1) {
                            d = x, u = a.extended.urlId;
                            continue
                        } else h = a.extended.urlId !== u;
                    else d !== -1 && (h = !0);
                    if (h || d !== -1 && x === o - 1) {
                        let g = (m = this._oscLinkService.getLinkData(u)) == null ? void 0 : m.uri;
                        if (g) {
                            let B = {
                                    start: {
                                        x: d + 1,
                                        y: e
                                    },
                                    end: {
                                        x: x + (!h && x === o - 1 ? 1 : 0),
                                        y: e
                                    }
                                },
                                _ = !1;
                            if (!(i != null && i.allowNonHttpProtocols)) try {
                                let b = new URL(g);
                                ["http:", "https:"].includes(b.protocol) || (_ = !0)
                            } catch {
                                _ = !0
                            }
                            _ || s.push({
                                text: g,
                                range: B,
                                activate: (b, y) => i ? i.activate(b, y, B) : jY(b, y),
                                hover: (b, y) => {
                                    var j;
                                    return (j = i == null ? void 0 : i.hover) == null ? void 0 : j.call(i, b, y, B)
                                },
                                leave: (b, y) => {
                                    var j;
                                    return (j = i == null ? void 0 : i.leave) == null ? void 0 : j.call(i, b, y, B)
                                }
                            })
                        }
                        h = !1, a.hasExtendedAttrs() && a.extended.urlId ? (d = x, u = a.extended.urlId) : (d = -1, u = -1)
                    }
                } t(s)
        }
    };
vj = ls([ft(0, Yi), ft(1, Xi), ft(2, dF)], vj);

