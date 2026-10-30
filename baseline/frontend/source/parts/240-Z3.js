function Z3(e, t) {
    if (e > 24) return t.setWinLines || !1;
    switch (e) {
        case 1:
            return !!t.restoreWin;
        case 2:
            return !!t.minimizeWin;
        case 3:
            return !!t.setWinPosition;
        case 4:
            return !!t.setWinSizePixels;
        case 5:
            return !!t.raiseWin;
        case 6:
            return !!t.lowerWin;
        case 7:
            return !!t.refreshWin;
        case 8:
            return !!t.setWinSizeChars;
        case 9:
            return !!t.maximizeWin;
        case 10:
            return !!t.fullscreenWin;
        case 11:
            return !!t.getWinState;
        case 13:
            return !!t.getWinPosition;
        case 14:
            return !!t.getWinSizePixels;
        case 15:
            return !!t.getScreenSizePixels;
        case 16:
            return !!t.getCellSizePixels;
        case 18:
            return !!t.getWinSizeChars;
        case 19:
            return !!t.getScreenSizeChars;
        case 20:
            return !!t.getIconTitle;
        case 21:
            return !!t.getWinTitle;
        case 22:
            return !!t.pushTitle;
        case 23:
            return !!t.popTitle;
        case 24:
            return !!t.setWinLines
    }
    return !1
}
var eT = 5e3,
    tT = 0,
    eZ = class extends yr {
        constructor(e, t, r, s, i, a, o, u, d = new VQ) {
            super(), this._bufferService = e, this._charsetService = t, this._coreService = r, this._logService = s, this._optionsService = i, this._oscLinkService = a, this._coreMouseService = o, this._unicodeService = u, this._parser = d, this._parseBuffer = new Uint32Array(4096), this._stringDecoder = new BY, this._utf8Decoder = new _Y, this._windowTitle = "", this._iconName = "", this._windowTitleStack = [], this._iconNameStack = [], this._curAttrData = Ss.clone(), this._eraseAttrDataInternal = Ss.clone(), this._onRequestBell = this._register(new tt), this.onRequestBell = this._onRequestBell.event, this._onRequestRefreshRows = this._register(new tt), this.onRequestRefreshRows = this._onRequestRefreshRows.event, this._onRequestReset = this._register(new tt), this.onRequestReset = this._onRequestReset.event, this._onRequestSendFocus = this._register(new tt), this.onRequestSendFocus = this._onRequestSendFocus.event, this._onRequestSyncScrollBar = this._register(new tt), this.onRequestSyncScrollBar = this._onRequestSyncScrollBar.event, this._onRequestWindowsOptionsReport = this._register(new tt), this.onRequestWindowsOptionsReport = this._onRequestWindowsOptionsReport.event, this._onA11yChar = this._register(new tt), this.onA11yChar = this._onA11yChar.event, this._onA11yTab = this._register(new tt), this.onA11yTab = this._onA11yTab.event, this._onCursorMove = this._register(new tt), this.onCursorMove = this._onCursorMove.event, this._onLineFeed = this._register(new tt), this.onLineFeed = this._onLineFeed.event, this._onScroll = this._register(new tt), this.onScroll = this._onScroll.event, this._onTitleChange = this._register(new tt), this.onTitleChange = this._onTitleChange.event, this._onColor = this._register(new tt), this.onColor = this._onColor.event, this._parseStack = {
                paused: !1,
                cursorStartX: 0,
                cursorStartY: 0,
                decodedLength: 0,
                position: 0
            }, this._specialColors = [256, 257, 258], this._register(this._parser), this._dirtyRowTracker = new Vj(this._bufferService), this._activeBuffer = this._bufferService.buffer, this._register(this._bufferService.buffers.onBufferActivate(h => this._activeBuffer = h.activeBuffer)), this._parser.setCsiHandlerFallback((h, m) => {
                this._logService.debug("Unknown CSI code: ", {
                    identifier: this._parser.identToString(h),
                    params: m.toArray()
                })
            }), this._parser.setEscHandlerFallback(h => {
                this._logService.debug("Unknown ESC code: ", {
                    identifier: this._parser.identToString(h)
                })
            }), this._parser.setExecuteHandlerFallback(h => {
                this._logService.debug("Unknown EXECUTE code: ", {
                    code: h
                })
            }), this._parser.setOscHandlerFallback((h, m, x) => {
                this._logService.debug("Unknown OSC code: ", {
                    identifier: h,
                    action: m,
                    data: x
                })
            }), this._parser.setDcsHandlerFallback((h, m, x) => {
                m === "HOOK" && (x = x.toArray()), this._logService.debug("Unknown DCS code: ", {
                    identifier: this._parser.identToString(h),
                    action: m,
                    payload: x
                })
            }), this._parser.setPrintHandler((h, m, x) => this.print(h, m, x)), this._parser.registerCsiHandler({
                final: "@"
            }, h => this.insertChars(h)), this._parser.registerCsiHandler({
                intermediates: " ",
                final: "@"
            }, h => this.scrollLeft(h)), this._parser.registerCsiHandler({
                final: "A"
            }, h => this.cursorUp(h)), this._parser.registerCsiHandler({
                intermediates: " ",
                final: "A"
            }, h => this.scrollRight(h)), this._parser.registerCsiHandler({
                final: "B"
            }, h => this.cursorDown(h)), this._parser.registerCsiHandler({
                final: "C"
            }, h => this.cursorForward(h)), this._parser.registerCsiHandler({
                final: "D"
            }, h => this.cursorBackward(h)), this._parser.registerCsiHandler({
                final: "E"
            }, h => this.cursorNextLine(h)), this._parser.registerCsiHandler({
                final: "F"
            }, h => this.cursorPrecedingLine(h)), this._parser.registerCsiHandler({
                final: "G"
            }, h => this.cursorCharAbsolute(h)), this._parser.registerCsiHandler({
                final: "H"
            }, h => this.cursorPosition(h)), this._parser.registerCsiHandler({
                final: "I"
            }, h => this.cursorForwardTab(h)), this._parser.registerCsiHandler({
                final: "J"
            }, h => this.eraseInDisplay(h, !1)), this._parser.registerCsiHandler({
                prefix: "?",
                final: "J"
            }, h => this.eraseInDisplay(h, !0)), this._parser.registerCsiHandler({
                final: "K"
            }, h => this.eraseInLine(h, !1)), this._parser.registerCsiHandler({
                prefix: "?",
                final: "K"
            }, h => this.eraseInLine(h, !0)), this._parser.registerCsiHandler({
                final: "L"
            }, h => this.insertLines(h)), this._parser.registerCsiHandler({
                final: "M"
            }, h => this.deleteLines(h)), this._parser.registerCsiHandler({
                final: "P"
            }, h => this.deleteChars(h)), this._parser.registerCsiHandler({
                final: "S"
            }, h => this.scrollUp(h)), this._parser.registerCsiHandler({
                final: "T"
            }, h => this.scrollDown(h)), this._parser.registerCsiHandler({
                final: "X"
            }, h => this.eraseChars(h)), this._parser.registerCsiHandler({
                final: "Z"
            }, h => this.cursorBackwardTab(h)), this._parser.registerCsiHandler({
                final: "`"
            }, h => this.charPosAbsolute(h)), this._parser.registerCsiHandler({
                final: "a"
            }, h => this.hPositionRelative(h)), this._parser.registerCsiHandler({
                final: "b"
            }, h => this.repeatPrecedingCharacter(h)), this._parser.registerCsiHandler({
                final: "c"
            }, h => this.sendDeviceAttributesPrimary(h)), this._parser.registerCsiHandler({
                prefix: ">",
                final: "c"
            }, h => this.sendDeviceAttributesSecondary(h)), this._parser.registerCsiHandler({
                final: "d"
            }, h => this.linePosAbsolute(h)), this._parser.registerCsiHandler({
                final: "e"
            }, h => this.vPositionRelative(h)), this._parser.registerCsiHandler({
                final: "f"
            }, h => this.hVPosition(h)), this._parser.registerCsiHandler({
                final: "g"
            }, h => this.tabClear(h)), this._parser.registerCsiHandler({
                final: "h"
            }, h => this.setMode(h)), this._parser.registerCsiHandler({
                prefix: "?",
                final: "h"
            }, h => this.setModePrivate(h)), this._parser.registerCsiHandler({
                final: "l"
            }, h => this.resetMode(h)), this._parser.registerCsiHandler({
                prefix: "?",
                final: "l"
            }, h => this.resetModePrivate(h)), this._parser.registerCsiHandler({
                final: "m"
            }, h => this.charAttributes(h)), this._parser.registerCsiHandler({
                final: "n"
            }, h => this.deviceStatus(h)), this._parser.registerCsiHandler({
                prefix: "?",
                final: "n"
            }, h => this.deviceStatusPrivate(h)), this._parser.registerCsiHandler({
                intermediates: "!",
                final: "p"
            }, h => this.softReset(h)), this._parser.registerCsiHandler({
                intermediates: " ",
                final: "q"
            }, h => this.setCursorStyle(h)), this._parser.registerCsiHandler({
                final: "r"
            }, h => this.setScrollRegion(h)), this._parser.registerCsiHandler({
                final: "s"
            }, h => this.saveCursor(h)), this._parser.registerCsiHandler({
                final: "t"
            }, h => this.windowOptions(h)), this._parser.registerCsiHandler({
                final: "u"
            }, h => this.restoreCursor(h)), this._parser.registerCsiHandler({
                intermediates: "'",
                final: "}"
            }, h => this.insertColumns(h)), this._parser.registerCsiHandler({
                intermediates: "'",
                final: "~"
            }, h => this.deleteColumns(h)), this._parser.registerCsiHandler({
                intermediates: '"',
                final: "q"
            }, h => this.selectProtected(h)), this._parser.registerCsiHandler({
                intermediates: "$",
                final: "p"
            }, h => this.requestMode(h, !0)), this._parser.registerCsiHandler({
                prefix: "?",
                intermediates: "$",
                final: "p"
            }, h => this.requestMode(h, !1)), this._parser.setExecuteHandler(ze.BEL, () => this.bell()), this._parser.setExecuteHandler(ze.LF, () => this.lineFeed()), this._parser.setExecuteHandler(ze.VT, () => this.lineFeed()), this._parser.setExecuteHandler(ze.FF, () => this.lineFeed()), this._parser.setExecuteHandler(ze.CR, () => this.carriageReturn()), this._parser.setExecuteHandler(ze.BS, () => this.backspace()), this._parser.setExecuteHandler(ze.HT, () => this.tab()), this._parser.setExecuteHandler(ze.SO, () => this.shiftOut()), this._parser.setExecuteHandler(ze.SI, () => this.shiftIn()), this._parser.setExecuteHandler(NB.IND, () => this.index()), this._parser.setExecuteHandler(NB.NEL, () => this.nextLine()), this._parser.setExecuteHandler(NB.HTS, () => this.tabSet()), this._parser.registerOscHandler(0, new Aa(h => (this.setTitle(h), this.setIconName(h), !0))), this._parser.registerOscHandler(1, new Aa(h => this.setIconName(h))), this._parser.registerOscHandler(2, new Aa(h => this.setTitle(h))), this._parser.registerOscHandler(4, new Aa(h => this.setOrReportIndexedColor(h))), this._parser.registerOscHandler(8, new Aa(h => this.setHyperlink(h))), this._parser.registerOscHandler(10, new Aa(h => this.setOrReportFgColor(h))), this._parser.registerOscHandler(11, new Aa(h => this.setOrReportBgColor(h))), this._parser.registerOscHandler(12, new Aa(h => this.setOrReportCursorColor(h))), this._parser.registerOscHandler(104, new Aa(h => this.restoreIndexedColor(h))), this._parser.registerOscHandler(110, new Aa(h => this.restoreFgColor(h))), this._parser.registerOscHandler(111, new Aa(h => this.restoreBgColor(h))), this._parser.registerOscHandler(112, new Aa(h => this.restoreCursorColor(h))), this._parser.registerEscHandler({
                final: "7"
            }, () => this.saveCursor()), this._parser.registerEscHandler({
                final: "8"
            }, () => this.restoreCursor()), this._parser.registerEscHandler({
                final: "D"
            }, () => this.index()), this._parser.registerEscHandler({
                final: "E"
            }, () => this.nextLine()), this._parser.registerEscHandler({
                final: "H"
            }, () => this.tabSet()), this._parser.registerEscHandler({
                final: "M"
            }, () => this.reverseIndex()), this._parser.registerEscHandler({
                final: "="
            }, () => this.keypadApplicationMode()), this._parser.registerEscHandler({
                final: ">"
            }, () => this.keypadNumericMode()), this._parser.registerEscHandler({
                final: "c"
            }, () => this.fullReset()), this._parser.registerEscHandler({
                final: "n"
            }, () => this.setgLevel(2)), this._parser.registerEscHandler({
                final: "o"
            }, () => this.setgLevel(3)), this._parser.registerEscHandler({
                final: "|"
            }, () => this.setgLevel(3)), this._parser.registerEscHandler({
                final: "}"
            }, () => this.setgLevel(2)), this._parser.registerEscHandler({
                final: "~"
            }, () => this.setgLevel(1)), this._parser.registerEscHandler({
                intermediates: "%",
                final: "@"
            }, () => this.selectDefaultCharset()), this._parser.registerEscHandler({
                intermediates: "%",
                final: "G"
            }, () => this.selectDefaultCharset());
            for (let h in Ks) this._parser.registerEscHandler({
                intermediates: "(",
                final: h
            }, () => this.selectCharset("(" + h)), this._parser.registerEscHandler({
                intermediates: ")",
                final: h
            }, () => this.selectCharset(")" + h)), this._parser.registerEscHandler({
                intermediates: "*",
                final: h
            }, () => this.selectCharset("*" + h)), this._parser.registerEscHandler({
                intermediates: "+",
                final: h
            }, () => this.selectCharset("+" + h)), this._parser.registerEscHandler({
                intermediates: "-",
                final: h
            }, () => this.selectCharset("-" + h)), this._parser.registerEscHandler({
                intermediates: ".",
                final: h
            }, () => this.selectCharset("." + h)), this._parser.registerEscHandler({
                intermediates: "/",
                final: h
            }, () => this.selectCharset("/" + h));
            this._parser.registerEscHandler({
                intermediates: "#",
                final: "8"
            }, () => this.screenAlignmentPattern()), this._parser.setErrorHandler(h => (this._logService.error("Parsing error: ", h), h)), this._parser.registerDcsHandler({
                intermediates: "$",
                final: "q"
            }, new Y3((h, m) => this.requestStatusString(h, m)))
        }
        getAttrData() {
            return this._curAttrData
        }
        _preserveStack(e, t, r, s) {
            this._parseStack.paused = !0, this._parseStack.cursorStartX = e, this._parseStack.cursorStartY = t, this._parseStack.decodedLength = r, this._parseStack.position = s
        }
        _logSlowResolvingAsync(e) {
            this._logService.logLevel <= 3 && Promise.race([e, new Promise((t, r) => setTimeout(() => r("#SLOW_TIMEOUT"), eT))]).catch(t => {
                if (t !== "#SLOW_TIMEOUT") throw t;
                console.warn(`async parser handler taking longer than ${eT} ms`)
            })
        }
        _getCurrentLinkId() {
            return this._curAttrData.extended.urlId
        }
        parse(e, t) {
            let r, s = this._activeBuffer.x,
                i = this._activeBuffer.y,
                a = 0,
                o = this._parseStack.paused;
            if (o) {
                if (r = this._parser.parse(this._parseBuffer, this._parseStack.decodedLength, t)) return this._logSlowResolvingAsync(r), r;
                s = this._parseStack.cursorStartX, i = this._parseStack.cursorStartY, this._parseStack.paused = !1, e.length > iu && (a = this._parseStack.position + iu)
            }
            if (this._logService.logLevel <= 1 && this._logService.debug(`parsing data ${typeof e=="string"?` "${e}"`:` "${Array.prototype.map.call(e,h=>String.fromCharCode(h)).join("")}"`}`), this._logService.logLevel === 0 && this._logService.trace("parsing data (codes)", typeof e == "string" ? e.split("").map(h => h.charCodeAt(0)) : e), this._parseBuffer.length < e.length && this._parseBuffer.length < iu && (this._parseBuffer = new Uint32Array(Math.min(e.length, iu))), o || this._dirtyRowTracker.clearRange(), e.length > iu)
                for (let h = a; h < e.length; h += iu) {
                    let m = h + iu < e.length ? h + iu : e.length,
                        x = typeof e == "string" ? this._stringDecoder.decode(e.substring(h, m), this._parseBuffer) : this._utf8Decoder.decode(e.subarray(h, m), this._parseBuffer);
                    if (r = this._parser.parse(this._parseBuffer, x)) return this._preserveStack(s, i, x, h), this._logSlowResolvingAsync(r), r
                } else if (!o) {
                    let h = typeof e == "string" ? this._stringDecoder.decode(e, this._parseBuffer) : this._utf8Decoder.decode(e, this._parseBuffer);
                    if (r = this._parser.parse(this._parseBuffer, h)) return this._preserveStack(s, i, h, 0), this._logSlowResolvingAsync(r), r
                }(this._activeBuffer.x !== s || this._activeBuffer.y !== i) && this._onCursorMove.fire();
            let u = this._dirtyRowTracker.end + (this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp),
                d = this._dirtyRowTracker.start + (this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp);
            d < this._bufferService.rows && this._onRequestRefreshRows.fire({
                start: Math.min(d, this._bufferService.rows - 1),
                end: Math.min(u, this._bufferService.rows - 1)
            })
        }
        print(e, t, r) {
            let s, i, a = this._charsetService.charset,
                o = this._optionsService.rawOptions.screenReaderMode,
                u = this._bufferService.cols,
                d = this._coreService.decPrivateModes.wraparound,
                h = this._coreService.modes.insertMode,
                m = this._curAttrData,
                x = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
            this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._activeBuffer.x && r - t > 0 && x.getWidth(this._activeBuffer.x - 1) === 2 && x.setCellFromCodepoint(this._activeBuffer.x - 1, 0, 1, m);
            let g = this._parser.precedingJoinState;
            for (let B = t; B < r; ++B) {
                if (s = e[B], s < 127 && a) {
                    let j = a[String.fromCharCode(s)];
                    j && (s = j.charCodeAt(0))
                }
                let _ = this._unicodeService.charProperties(s, g);
                i = md.extractWidth(_);
                let b = md.extractShouldJoin(_),
                    y = b ? md.extractWidth(g) : 0;
                if (g = _, o && this._onA11yChar.fire(mu(s)), this._getCurrentLinkId() && this._oscLinkService.addLineToLink(this._getCurrentLinkId(), this._activeBuffer.ybase + this._activeBuffer.y), this._activeBuffer.x + i - y > u) {
                    if (d) {
                        let j = x,
                            k = this._activeBuffer.x - y;
                        for (this._activeBuffer.x = y, this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData(), !0)) : (this._activeBuffer.y >= this._bufferService.rows && (this._activeBuffer.y = this._bufferService.rows - 1), this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = !0), x = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y), y > 0 && x instanceof Ip && x.copyCellsFrom(j, k, 0, y, !1); k < u;) j.setCellFromCodepoint(k++, 0, 1, m)
                    } else if (this._activeBuffer.x = u - 1, i === 2) continue
                }
                if (b && this._activeBuffer.x) {
                    let j = x.getWidth(this._activeBuffer.x - 1) ? 1 : 2;
                    x.addCodepointToCell(this._activeBuffer.x - j, s, i);
                    for (let k = i - y; --k >= 0;) x.setCellFromCodepoint(this._activeBuffer.x++, 0, 0, m);
                    continue
                }
                if (h && (x.insertCells(this._activeBuffer.x, i - y, this._activeBuffer.getNullCell(m)), x.getWidth(u - 1) === 2 && x.setCellFromCodepoint(u - 1, 0, 1, m)), x.setCellFromCodepoint(this._activeBuffer.x++, s, i, m), i > 0)
                    for (; --i;) x.setCellFromCodepoint(this._activeBuffer.x++, 0, 0, m)
            }
            this._parser.precedingJoinState = g, this._activeBuffer.x < u && r - t > 0 && x.getWidth(this._activeBuffer.x) === 0 && !x.hasContent(this._activeBuffer.x) && x.setCellFromCodepoint(this._activeBuffer.x, 0, 1, m), this._dirtyRowTracker.markDirty(this._activeBuffer.y)
        }
        registerCsiHandler(e, t) {
            return e.final === "t" && !e.prefix && !e.intermediates ? this._parser.registerCsiHandler(e, r => Z3(r.params[0], this._optionsService.rawOptions.windowOptions) ? t(r) : !0) : this._parser.registerCsiHandler(e, t)
        }
        registerDcsHandler(e, t) {
            return this._parser.registerDcsHandler(e, new Y3(t))
        }
        registerEscHandler(e, t) {
            return this._parser.registerEscHandler(e, t)
        }
        registerOscHandler(e, t) {
            return this._parser.registerOscHandler(e, new Aa(t))
        }
        bell() {
            return this._onRequestBell.fire(), !0
        }
        lineFeed() {
            return this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._optionsService.rawOptions.convertEol && (this._activeBuffer.x = 0), this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData())) : this._activeBuffer.y >= this._bufferService.rows ? this._activeBuffer.y = this._bufferService.rows - 1 : this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = !1, this._activeBuffer.x >= this._bufferService.cols && this._activeBuffer.x--, this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._onLineFeed.fire(), !0
        }
        carriageReturn() {
            return this._activeBuffer.x = 0, !0
        }
        backspace() {
            var e;
            if (!this._coreService.decPrivateModes.reverseWraparound) return this._restrictCursor(), this._activeBuffer.x > 0 && this._activeBuffer.x--, !0;
            if (this._restrictCursor(this._bufferService.cols), this._activeBuffer.x > 0) this._activeBuffer.x--;
            else if (this._activeBuffer.x === 0 && this._activeBuffer.y > this._activeBuffer.scrollTop && this._activeBuffer.y <= this._activeBuffer.scrollBottom && ((e = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y)) != null && e.isWrapped)) {
                this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = !1, this._activeBuffer.y--, this._activeBuffer.x = this._bufferService.cols - 1;
                let t = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
                t.hasWidth(this._activeBuffer.x) && !t.hasContent(this._activeBuffer.x) && this._activeBuffer.x--
            }
            return this._restrictCursor(), !0
        }
        tab() {
            if (this._activeBuffer.x >= this._bufferService.cols) return !0;
            let e = this._activeBuffer.x;
            return this._activeBuffer.x = this._activeBuffer.nextStop(), this._optionsService.rawOptions.screenReaderMode && this._onA11yTab.fire(this._activeBuffer.x - e), !0
        }
        shiftOut() {
            return this._charsetService.setgLevel(1), !0
        }
        shiftIn() {
            return this._charsetService.setgLevel(0), !0
        }
        _restrictCursor(e = this._bufferService.cols - 1) {
            this._activeBuffer.x = Math.min(e, Math.max(0, this._activeBuffer.x)), this._activeBuffer.y = this._coreService.decPrivateModes.origin ? Math.min(this._activeBuffer.scrollBottom, Math.max(this._activeBuffer.scrollTop, this._activeBuffer.y)) : Math.min(this._bufferService.rows - 1, Math.max(0, this._activeBuffer.y)), this._dirtyRowTracker.markDirty(this._activeBuffer.y)
        }
        _setCursor(e, t) {
            this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._coreService.decPrivateModes.origin ? (this._activeBuffer.x = e, this._activeBuffer.y = this._activeBuffer.scrollTop + t) : (this._activeBuffer.x = e, this._activeBuffer.y = t), this._restrictCursor(), this._dirtyRowTracker.markDirty(this._activeBuffer.y)
        }
        _moveCursor(e, t) {
            this._restrictCursor(), this._setCursor(this._activeBuffer.x + e, this._activeBuffer.y + t)
        }
        cursorUp(e) {
            let t = this._activeBuffer.y - this._activeBuffer.scrollTop;
            return t >= 0 ? this._moveCursor(0, -Math.min(t, e.params[0] || 1)) : this._moveCursor(0, -(e.params[0] || 1)), !0
        }
        cursorDown(e) {
            let t = this._activeBuffer.scrollBottom - this._activeBuffer.y;
            return t >= 0 ? this._moveCursor(0, Math.min(t, e.params[0] || 1)) : this._moveCursor(0, e.params[0] || 1), !0
        }
        cursorForward(e) {
            return this._moveCursor(e.params[0] || 1, 0), !0
        }
        cursorBackward(e) {
            return this._moveCursor(-(e.params[0] || 1), 0), !0
        }
        cursorNextLine(e) {
            return this.cursorDown(e), this._activeBuffer.x = 0, !0
        }
        cursorPrecedingLine(e) {
            return this.cursorUp(e), this._activeBuffer.x = 0, !0
        }
        cursorCharAbsolute(e) {
            return this._setCursor((e.params[0] || 1) - 1, this._activeBuffer.y), !0
        }
        cursorPosition(e) {
            return this._setCursor(e.length >= 2 ? (e.params[1] || 1) - 1 : 0, (e.params[0] || 1) - 1), !0
        }
        charPosAbsolute(e) {
            return this._setCursor((e.params[0] || 1) - 1, this._activeBuffer.y), !0
        }
        hPositionRelative(e) {
            return this._moveCursor(e.params[0] || 1, 0), !0
        }
        linePosAbsolute(e) {
            return this._setCursor(this._activeBuffer.x, (e.params[0] || 1) - 1), !0
        }
        vPositionRelative(e) {
            return this._moveCursor(0, e.params[0] || 1), !0
        }
        hVPosition(e) {
            return this.cursorPosition(e), !0
        }
        tabClear(e) {
            let t = e.params[0];
            return t === 0 ? delete this._activeBuffer.tabs[this._activeBuffer.x] : t === 3 && (this._activeBuffer.tabs = {}), !0
        }
        cursorForwardTab(e) {
            if (this._activeBuffer.x >= this._bufferService.cols) return !0;
            let t = e.params[0] || 1;
            for (; t--;) this._activeBuffer.x = this._activeBuffer.nextStop();
            return !0
        }
        cursorBackwardTab(e) {
            if (this._activeBuffer.x >= this._bufferService.cols) return !0;
            let t = e.params[0] || 1;
            for (; t--;) this._activeBuffer.x = this._activeBuffer.prevStop();
            return !0
        }
        selectProtected(e) {
            let t = e.params[0];
            return t === 1 && (this._curAttrData.bg |= 536870912), (t === 2 || t === 0) && (this._curAttrData.bg &= -536870913), !0
        }
        _eraseInBufferLine(e, t, r, s = !1, i = !1) {
            let a = this._activeBuffer.lines.get(this._activeBuffer.ybase + e);
            a.replaceCells(t, r, this._activeBuffer.getNullCell(this._eraseAttrData()), i), s && (a.isWrapped = !1)
        }
        _resetBufferLine(e, t = !1) {
            let r = this._activeBuffer.lines.get(this._activeBuffer.ybase + e);
            r && (r.fill(this._activeBuffer.getNullCell(this._eraseAttrData()), t), this._bufferService.buffer.clearMarkers(this._activeBuffer.ybase + e), r.isWrapped = !1)
        }
        eraseInDisplay(e, t = !1) {
            var s;
            this._restrictCursor(this._bufferService.cols);
            let r;
            switch (e.params[0]) {
                case 0:
                    for (r = this._activeBuffer.y, this._dirtyRowTracker.markDirty(r), this._eraseInBufferLine(r++, this._activeBuffer.x, this._bufferService.cols, this._activeBuffer.x === 0, t); r < this._bufferService.rows; r++) this._resetBufferLine(r, t);
                    this._dirtyRowTracker.markDirty(r);
                    break;
                case 1:
                    for (r = this._activeBuffer.y, this._dirtyRowTracker.markDirty(r), this._eraseInBufferLine(r, 0, this._activeBuffer.x + 1, !0, t), this._activeBuffer.x + 1 >= this._bufferService.cols && (this._activeBuffer.lines.get(r + 1).isWrapped = !1); r--;) this._resetBufferLine(r, t);
                    this._dirtyRowTracker.markDirty(0);
                    break;
                case 2:
                    if (this._optionsService.rawOptions.scrollOnEraseInDisplay) {
                        for (r = this._bufferService.rows, this._dirtyRowTracker.markRangeDirty(0, r - 1); r-- && !((s = this._activeBuffer.lines.get(this._activeBuffer.ybase + r)) != null && s.getTrimmedLength()););
                        for (; r >= 0; r--) this._bufferService.scroll(this._eraseAttrData())
                    } else {
                        for (r = this._bufferService.rows, this._dirtyRowTracker.markDirty(r - 1); r--;) this._resetBufferLine(r, t);
                        this._dirtyRowTracker.markDirty(0)
                    }
                    break;
                case 3:
                    let i = this._activeBuffer.lines.length - this._bufferService.rows;
                    i > 0 && (this._activeBuffer.lines.trimStart(i), this._activeBuffer.ybase = Math.max(this._activeBuffer.ybase - i, 0), this._activeBuffer.ydisp = Math.max(this._activeBuffer.ydisp - i, 0), this._onScroll.fire(0));
                    break
            }
            return !0
        }
        eraseInLine(e, t = !1) {
            switch (this._restrictCursor(this._bufferService.cols), e.params[0]) {
                case 0:
                    this._eraseInBufferLine(this._activeBuffer.y, this._activeBuffer.x, this._bufferService.cols, this._activeBuffer.x === 0, t);
                    break;
                case 1:
                    this._eraseInBufferLine(this._activeBuffer.y, 0, this._activeBuffer.x + 1, !1, t);
                    break;
                case 2:
                    this._eraseInBufferLine(this._activeBuffer.y, 0, this._bufferService.cols, !0, t);
                    break
            }
            return this._dirtyRowTracker.markDirty(this._activeBuffer.y), !0
        }
        insertLines(e) {
            this._restrictCursor();
            let t = e.params[0] || 1;
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let r = this._activeBuffer.ybase + this._activeBuffer.y,
                s = this._bufferService.rows - 1 - this._activeBuffer.scrollBottom,
                i = this._bufferService.rows - 1 + this._activeBuffer.ybase - s + 1;
            for (; t--;) this._activeBuffer.lines.splice(i - 1, 1), this._activeBuffer.lines.splice(r, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.y, this._activeBuffer.scrollBottom), this._activeBuffer.x = 0, !0
        }
        deleteLines(e) {
            this._restrictCursor();
            let t = e.params[0] || 1;
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let r = this._activeBuffer.ybase + this._activeBuffer.y,
                s;
            for (s = this._bufferService.rows - 1 - this._activeBuffer.scrollBottom, s = this._bufferService.rows - 1 + this._activeBuffer.ybase - s; t--;) this._activeBuffer.lines.splice(r, 1), this._activeBuffer.lines.splice(s, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.y, this._activeBuffer.scrollBottom), this._activeBuffer.x = 0, !0
        }
        insertChars(e) {
            this._restrictCursor();
            let t = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
            return t && (t.insertCells(this._activeBuffer.x, e.params[0] || 1, this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), !0
        }
        deleteChars(e) {
            this._restrictCursor();
            let t = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
            return t && (t.deleteCells(this._activeBuffer.x, e.params[0] || 1, this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), !0
        }
        scrollUp(e) {
            let t = e.params[0] || 1;
            for (; t--;) this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollTop, 1), this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollBottom, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        scrollDown(e) {
            let t = e.params[0] || 1;
            for (; t--;) this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollBottom, 1), this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollTop, 0, this._activeBuffer.getBlankLine(Ss));
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        scrollLeft(e) {
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let t = e.params[0] || 1;
            for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
                let s = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
                s.deleteCells(0, t, this._activeBuffer.getNullCell(this._eraseAttrData())), s.isWrapped = !1
            }
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        scrollRight(e) {
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let t = e.params[0] || 1;
            for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
                let s = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
                s.insertCells(0, t, this._activeBuffer.getNullCell(this._eraseAttrData())), s.isWrapped = !1
            }
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        insertColumns(e) {
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let t = e.params[0] || 1;
            for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
                let s = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
                s.insertCells(this._activeBuffer.x, t, this._activeBuffer.getNullCell(this._eraseAttrData())), s.isWrapped = !1
            }
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        deleteColumns(e) {
            if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return !0;
            let t = e.params[0] || 1;
            for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
                let s = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
                s.deleteCells(this._activeBuffer.x, t, this._activeBuffer.getNullCell(this._eraseAttrData())), s.isWrapped = !1
            }
            return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), !0
        }
        eraseChars(e) {
            this._restrictCursor();
            let t = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
            return t && (t.replaceCells(this._activeBuffer.x, this._activeBuffer.x + (e.params[0] || 1), this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), !0
        }
        repeatPrecedingCharacter(e) {
            let t = this._parser.precedingJoinState;
            if (!t) return !0;
            let r = e.params[0] || 1,
                s = md.extractWidth(t),
                i = this._activeBuffer.x - s,
                a = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).getString(i),
                o = new Uint32Array(a.length * r),
                u = 0;
            for (let h = 0; h < a.length;) {
                let m = a.codePointAt(h) || 0;
                o[u++] = m, h += m > 65535 ? 2 : 1
            }
            let d = u;
            for (let h = 1; h < r; ++h) o.copyWithin(d, 0, u), d += u;
            return this.print(o, 0, d), !0
        }
        sendDeviceAttributesPrimary(e) {
            return e.params[0] > 0 || (this._is("xterm") || this._is("rxvt-unicode") || this._is("screen") ? this._coreService.triggerDataEvent(ze.ESC + "[?1;2c") : this._is("linux") && this._coreService.triggerDataEvent(ze.ESC + "[?6c")), !0
        }
        sendDeviceAttributesSecondary(e) {
            return e.params[0] > 0 || (this._is("xterm") ? this._coreService.triggerDataEvent(ze.ESC + "[>0;276;0c") : this._is("rxvt-unicode") ? this._coreService.triggerDataEvent(ze.ESC + "[>85;95;0c") : this._is("linux") ? this._coreService.triggerDataEvent(e.params[0] + "c") : this._is("screen") && this._coreService.triggerDataEvent(ze.ESC + "[>83;40003;0c")), !0
        }
        _is(e) {
            return (this._optionsService.rawOptions.termName + "").indexOf(e) === 0
        }
        setMode(e) {
            for (let t = 0; t < e.length; t++) switch (e.params[t]) {
                case 4:
                    this._coreService.modes.insertMode = !0;
                    break;
                case 20:
                    this._optionsService.options.convertEol = !0;
                    break
            }
            return !0
        }
        setModePrivate(e) {
            for (let t = 0; t < e.length; t++) switch (e.params[t]) {
                case 1:
                    this._coreService.decPrivateModes.applicationCursorKeys = !0;
                    break;
                case 2:
                    this._charsetService.setgCharset(0, sd), this._charsetService.setgCharset(1, sd), this._charsetService.setgCharset(2, sd), this._charsetService.setgCharset(3, sd);
                    break;
                case 3:
                    this._optionsService.rawOptions.windowOptions.setWinLines && (this._bufferService.resize(132, this._bufferService.rows), this._onRequestReset.fire());
                    break;
                case 6:
                    this._coreService.decPrivateModes.origin = !0, this._setCursor(0, 0);
                    break;
                case 7:
                    this._coreService.decPrivateModes.wraparound = !0;
                    break;
                case 12:
                    this._optionsService.options.cursorBlink = !0;
                    break;
                case 45:
                    this._coreService.decPrivateModes.reverseWraparound = !0;
                    break;
                case 66:
                    this._logService.debug("Serial port requested application keypad."), this._coreService.decPrivateModes.applicationKeypad = !0, this._onRequestSyncScrollBar.fire();
                    break;
                case 9:
                    this._coreMouseService.activeProtocol = "X10";
                    break;
                case 1e3:
                    this._coreMouseService.activeProtocol = "VT200";
                    break;
                case 1002:
                    this._coreMouseService.activeProtocol = "DRAG";
                    break;
                case 1003:
                    this._coreMouseService.activeProtocol = "ANY";
                    break;
                case 1004:
                    this._coreService.decPrivateModes.sendFocus = !0, this._onRequestSendFocus.fire();
                    break;
                case 1005:
                    this._logService.debug("DECSET 1005 not supported (see #2507)");
                    break;
                case 1006:
                    this._coreMouseService.activeEncoding = "SGR";
                    break;
                case 1015:
                    this._logService.debug("DECSET 1015 not supported (see #2507)");
                    break;
                case 1016:
                    this._coreMouseService.activeEncoding = "SGR_PIXELS";
                    break;
                case 25:
                    this._coreService.isCursorHidden = !1;
                    break;
                case 1048:
                    this.saveCursor();
                    break;
                case 1049:
                    this.saveCursor();
                case 47:
                case 1047:
                    this._bufferService.buffers.activateAltBuffer(this._eraseAttrData()), this._coreService.isCursorInitialized = !0, this._onRequestRefreshRows.fire(void 0), this._onRequestSyncScrollBar.fire();
                    break;
                case 2004:
                    this._coreService.decPrivateModes.bracketedPasteMode = !0;
                    break;
                case 2026:
                    this._coreService.decPrivateModes.synchronizedOutput = !0;
                    break
            }
            return !0
        }
        resetMode(e) {
            for (let t = 0; t < e.length; t++) switch (e.params[t]) {
                case 4:
                    this._coreService.modes.insertMode = !1;
                    break;
                case 20:
                    this._optionsService.options.convertEol = !1;
                    break
            }
            return !0
        }
        resetModePrivate(e) {
            for (let t = 0; t < e.length; t++) switch (e.params[t]) {
                case 1:
                    this._coreService.decPrivateModes.applicationCursorKeys = !1;
                    break;
                case 3:
                    this._optionsService.rawOptions.windowOptions.setWinLines && (this._bufferService.resize(80, this._bufferService.rows), this._onRequestReset.fire());
                    break;
                case 6:
                    this._coreService.decPrivateModes.origin = !1, this._setCursor(0, 0);
                    break;
                case 7:
                    this._coreService.decPrivateModes.wraparound = !1;
                    break;
                case 12:
                    this._optionsService.options.cursorBlink = !1;
                    break;
                case 45:
                    this._coreService.decPrivateModes.reverseWraparound = !1;
                    break;
                case 66:
                    this._logService.debug("Switching back to normal keypad."), this._coreService.decPrivateModes.applicationKeypad = !1, this._onRequestSyncScrollBar.fire();
                    break;
                case 9:
                case 1e3:
                case 1002:
                case 1003:
                    this._coreMouseService.activeProtocol = "NONE";
                    break;
                case 1004:
                    this._coreService.decPrivateModes.sendFocus = !1;
                    break;
                case 1005:
                    this._logService.debug("DECRST 1005 not supported (see #2507)");
                    break;
                case 1006:
                    this._coreMouseService.activeEncoding = "DEFAULT";
                    break;
                case 1015:
                    this._logService.debug("DECRST 1015 not supported (see #2507)");
                    break;
                case 1016:
                    this._coreMouseService.activeEncoding = "DEFAULT";
                    break;
                case 25:
                    this._coreService.isCursorHidden = !0;
                    break;
                case 1048:
                    this.restoreCursor();
                    break;
                case 1049:
                case 47:
                case 1047:
                    this._bufferService.buffers.activateNormalBuffer(), e.params[t] === 1049 && this.restoreCursor(), this._coreService.isCursorInitialized = !0, this._onRequestRefreshRows.fire(void 0), this._onRequestSyncScrollBar.fire();
                    break;
                case 2004:
                    this._coreService.decPrivateModes.bracketedPasteMode = !1;
                    break;
                case 2026:
                    this._coreService.decPrivateModes.synchronizedOutput = !1, this._onRequestRefreshRows.fire(void 0);
                    break
            }
            return !0
        }
        requestMode(e, t) {
            (b => (b[b.NOT_RECOGNIZED = 0] = "NOT_RECOGNIZED", b[b.SET = 1] = "SET", b[b.RESET = 2] = "RESET", b[b.PERMANENTLY_SET = 3] = "PERMANENTLY_SET", b[b.PERMANENTLY_RESET = 4] = "PERMANENTLY_RESET"))(void 0 || (r = {}));
            let s = this._coreService.decPrivateModes,
                {
                    activeProtocol: i,
                    activeEncoding: a
                } = this._coreMouseService,
                o = this._coreService,
                {
                    buffers: u,
                    cols: d
                } = this._bufferService,
                {
                    active: h,
                    alt: m
                } = u,
                x = this._optionsService.rawOptions,
                g = (b, y) => (o.triggerDataEvent(`${ze.ESC}[${t?"":"?"}${b};${y}$y`), !0),
                B = b => b ? 1 : 2,
                _ = e.params[0];
            return t ? _ === 2 ? g(_, 4) : _ === 4 ? g(_, B(o.modes.insertMode)) : _ === 12 ? g(_, 3) : _ === 20 ? g(_, B(x.convertEol)) : g(_, 0) : _ === 1 ? g(_, B(s.applicationCursorKeys)) : _ === 3 ? g(_, x.windowOptions.setWinLines ? d === 80 ? 2 : d === 132 ? 1 : 0 : 0) : _ === 6 ? g(_, B(s.origin)) : _ === 7 ? g(_, B(s.wraparound)) : _ === 8 ? g(_, 3) : _ === 9 ? g(_, B(i === "X10")) : _ === 12 ? g(_, B(x.cursorBlink)) : _ === 25 ? g(_, B(!o.isCursorHidden)) : _ === 45 ? g(_, B(s.reverseWraparound)) : _ === 66 ? g(_, B(s.applicationKeypad)) : _ === 67 ? g(_, 4) : _ === 1e3 ? g(_, B(i === "VT200")) : _ === 1002 ? g(_, B(i === "DRAG")) : _ === 1003 ? g(_, B(i === "ANY")) : _ === 1004 ? g(_, B(s.sendFocus)) : _ === 1005 ? g(_, 4) : _ === 1006 ? g(_, B(a === "SGR")) : _ === 1015 ? g(_, 4) : _ === 1016 ? g(_, B(a === "SGR_PIXELS")) : _ === 1048 ? g(_, 1) : _ === 47 || _ === 1047 || _ === 1049 ? g(_, B(h === m)) : _ === 2004 ? g(_, B(s.bracketedPasteMode)) : _ === 2026 ? g(_, B(s.synchronizedOutput)) : g(_, 0)
        }
        _updateAttrColor(e, t, r, s, i) {
            return t === 2 ? (e |= 50331648, e &= -16777216, e |= Gx.fromColorRGB([r, s, i])) : t === 5 && (e &= -50331904, e |= 33554432 | r & 255), e
        }
        _extractColor(e, t, r) {
            let s = [0, 0, -1, 0, 0, 0],
                i = 0,
                a = 0;
            do {
                if (s[a + i] = e.params[t + a], e.hasSubParams(t + a)) {
                    let o = e.getSubParams(t + a),
                        u = 0;
                    do s[1] === 5 && (i = 1), s[a + u + 1 + i] = o[u]; while (++u < o.length && u + a + 1 + i < s.length);
                    break
                }
                if (s[1] === 5 && a + i >= 2 || s[1] === 2 && a + i >= 5) break;
                s[1] && (i = 1)
            } while (++a + t < e.length && a + i < s.length);
            for (let o = 2; o < s.length; ++o) s[o] === -1 && (s[o] = 0);
            switch (s[0]) {
                case 38:
                    r.fg = this._updateAttrColor(r.fg, s[1], s[3], s[4], s[5]);
                    break;
                case 48:
                    r.bg = this._updateAttrColor(r.bg, s[1], s[3], s[4], s[5]);
                    break;
                case 58:
                    r.extended = r.extended.clone(), r.extended.underlineColor = this._updateAttrColor(r.extended.underlineColor, s[1], s[3], s[4], s[5])
            }
            return a
        }
        _processUnderline(e, t) {
            t.extended = t.extended.clone(), (!~e || e > 5) && (e = 1), t.extended.underlineStyle = e, t.fg |= 268435456, e === 0 && (t.fg &= -268435457), t.updateExtended()
        }
        _processSGR0(e) {
            e.fg = Ss.fg, e.bg = Ss.bg, e.extended = e.extended.clone(), e.extended.underlineStyle = 0, e.extended.underlineColor &= -67108864, e.updateExtended()
        }
        charAttributes(e) {
            if (e.length === 1 && e.params[0] === 0) return this._processSGR0(this._curAttrData), !0;
            let t = e.length,
                r, s = this._curAttrData;
            for (let i = 0; i < t; i++) r = e.params[i], r >= 30 && r <= 37 ? (s.fg &= -50331904, s.fg |= 16777216 | r - 30) : r >= 40 && r <= 47 ? (s.bg &= -50331904, s.bg |= 16777216 | r - 40) : r >= 90 && r <= 97 ? (s.fg &= -50331904, s.fg |= 16777216 | r - 90 | 8) : r >= 100 && r <= 107 ? (s.bg &= -50331904, s.bg |= 16777216 | r - 100 | 8) : r === 0 ? this._processSGR0(s) : r === 1 ? s.fg |= 134217728 : r === 3 ? s.bg |= 67108864 : r === 4 ? (s.fg |= 268435456, this._processUnderline(e.hasSubParams(i) ? e.getSubParams(i)[0] : 1, s)) : r === 5 ? s.fg |= 536870912 : r === 7 ? s.fg |= 67108864 : r === 8 ? s.fg |= 1073741824 : r === 9 ? s.fg |= 2147483648 : r === 2 ? s.bg |= 134217728 : r === 21 ? this._processUnderline(2, s) : r === 22 ? (s.fg &= -134217729, s.bg &= -134217729) : r === 23 ? s.bg &= -67108865 : r === 24 ? (s.fg &= -268435457, this._processUnderline(0, s)) : r === 25 ? s.fg &= -536870913 : r === 27 ? s.fg &= -67108865 : r === 28 ? s.fg &= -1073741825 : r === 29 ? s.fg &= 2147483647 : r === 39 ? (s.fg &= -67108864, s.fg |= Ss.fg & 16777215) : r === 49 ? (s.bg &= -67108864, s.bg |= Ss.bg & 16777215) : r === 38 || r === 48 || r === 58 ? i += this._extractColor(e, i, s) : r === 53 ? s.bg |= 1073741824 : r === 55 ? s.bg &= -1073741825 : r === 59 ? (s.extended = s.extended.clone(), s.extended.underlineColor = -1, s.updateExtended()) : r === 100 ? (s.fg &= -67108864, s.fg |= Ss.fg & 16777215, s.bg &= -67108864, s.bg |= Ss.bg & 16777215) : this._logService.debug("Unknown SGR attribute: %d.", r);
            return !0
        }
        deviceStatus(e) {
            switch (e.params[0]) {
                case 5:
                    this._coreService.triggerDataEvent(`${ze.ESC}[0n`);
                    break;
                case 6:
                    let t = this._activeBuffer.y + 1,
                        r = this._activeBuffer.x + 1;
                    this._coreService.triggerDataEvent(`${ze.ESC}[${t};${r}R`);
                    break
            }
            return !0
        }
        deviceStatusPrivate(e) {
            switch (e.params[0]) {
                case 6:
                    let t = this._activeBuffer.y + 1,
                        r = this._activeBuffer.x + 1;
                    this._coreService.triggerDataEvent(`${ze.ESC}[?${t};${r}R`);
                    break
            }
            return !0
        }
        softReset(e) {
            return this._coreService.isCursorHidden = !1, this._onRequestSyncScrollBar.fire(), this._activeBuffer.scrollTop = 0, this._activeBuffer.scrollBottom = this._bufferService.rows - 1, this._curAttrData = Ss.clone(), this._coreService.reset(), this._charsetService.reset(), this._activeBuffer.savedX = 0, this._activeBuffer.savedY = this._activeBuffer.ybase, this._activeBuffer.savedCurAttrData.fg = this._curAttrData.fg, this._activeBuffer.savedCurAttrData.bg = this._curAttrData.bg, this._activeBuffer.savedCharset = this._charsetService.charset, this._coreService.decPrivateModes.origin = !1, !0
        }
        setCursorStyle(e) {
            let t = e.length === 0 ? 1 : e.params[0];
            if (t === 0) this._coreService.decPrivateModes.cursorStyle = void 0, this._coreService.decPrivateModes.cursorBlink = void 0;
            else {
                switch (t) {
                    case 1:
                    case 2:
                        this._coreService.decPrivateModes.cursorStyle = "block";
                        break;
                    case 3:
                    case 4:
                        this._coreService.decPrivateModes.cursorStyle = "underline";
                        break;
                    case 5:
                    case 6:
                        this._coreService.decPrivateModes.cursorStyle = "bar";
                        break
                }
                let r = t % 2 === 1;
                this._coreService.decPrivateModes.cursorBlink = r
            }
            return !0
        }
        setScrollRegion(e) {
            let t = e.params[0] || 1,
                r;
            return (e.length < 2 || (r = e.params[1]) > this._bufferService.rows || r === 0) && (r = this._bufferService.rows), r > t && (this._activeBuffer.scrollTop = t - 1, this._activeBuffer.scrollBottom = r - 1, this._setCursor(0, 0)), !0
        }
        windowOptions(e) {
            if (!Z3(e.params[0], this._optionsService.rawOptions.windowOptions)) return !0;
            let t = e.length > 1 ? e.params[1] : 0;
            switch (e.params[0]) {
                case 14:
                    t !== 2 && this._onRequestWindowsOptionsReport.fire(0);
                    break;
                case 16:
                    this._onRequestWindowsOptionsReport.fire(1);
                    break;
                case 18:
                    this._bufferService && this._coreService.triggerDataEvent(`${ze.ESC}[8;${this._bufferService.rows};${this._bufferService.cols}t`);
                    break;
                case 22:
                    (t === 0 || t === 2) && (this._windowTitleStack.push(this._windowTitle), this._windowTitleStack.length > Q3 && this._windowTitleStack.shift()), (t === 0 || t === 1) && (this._iconNameStack.push(this._iconName), this._iconNameStack.length > Q3 && this._iconNameStack.shift());
                    break;
                case 23:
                    (t === 0 || t === 2) && this._windowTitleStack.length && this.setTitle(this._windowTitleStack.pop()), (t === 0 || t === 1) && this._iconNameStack.length && this.setIconName(this._iconNameStack.pop());
                    break
            }
            return !0
        }
        saveCursor(e) {
            return this._activeBuffer.savedX = this._activeBuffer.x, this._activeBuffer.savedY = this._activeBuffer.ybase + this._activeBuffer.y, this._activeBuffer.savedCurAttrData.fg = this._curAttrData.fg, this._activeBuffer.savedCurAttrData.bg = this._curAttrData.bg, this._activeBuffer.savedCharset = this._charsetService.charset, !0
        }
        restoreCursor(e) {
            return this._activeBuffer.x = this._activeBuffer.savedX || 0, this._activeBuffer.y = Math.max(this._activeBuffer.savedY - this._activeBuffer.ybase, 0), this._curAttrData.fg = this._activeBuffer.savedCurAttrData.fg, this._curAttrData.bg = this._activeBuffer.savedCurAttrData.bg, this._charsetService.charset = this._savedCharset, this._activeBuffer.savedCharset && (this._charsetService.charset = this._activeBuffer.savedCharset), this._restrictCursor(), !0
        }
        setTitle(e) {
            return this._windowTitle = e, this._onTitleChange.fire(e), !0
        }
        setIconName(e) {
            return this._iconName = e, !0
        }
        setOrReportIndexedColor(e) {
            let t = [],
                r = e.split(";");
            for (; r.length > 1;) {
                let s = r.shift(),
                    i = r.shift();
                if (/^\d+$/.exec(s)) {
                    let a = parseInt(s);
                    if (rT(a))
                        if (i === "?") t.push({
                            type: 0,
                            index: a
                        });
                        else {
                            let o = X3(i);
                            o && t.push({
                                type: 1,
                                index: a,
                                color: o
                            })
                        }
                }
            }
            return t.length && this._onColor.fire(t), !0
        }
        setHyperlink(e) {
            let t = e.indexOf(";");
            if (t === -1) return !0;
            let r = e.slice(0, t).trim(),
                s = e.slice(t + 1);
            return s ? this._createHyperlink(r, s) : r.trim() ? !1 : this._finishHyperlink()
        }
        _createHyperlink(e, t) {
            this._getCurrentLinkId() && this._finishHyperlink();
            let r = e.split(":"),
                s, i = r.findIndex(a => a.startsWith("id="));
            return i !== -1 && (s = r[i].slice(3) || void 0), this._curAttrData.extended = this._curAttrData.extended.clone(), this._curAttrData.extended.urlId = this._oscLinkService.registerLink({
                id: s,
                uri: t
            }), this._curAttrData.updateExtended(), !0
        }
        _finishHyperlink() {
            return this._curAttrData.extended = this._curAttrData.extended.clone(), this._curAttrData.extended.urlId = 0, this._curAttrData.updateExtended(), !0
        }
        _setOrReportSpecialColor(e, t) {
            let r = e.split(";");
            for (let s = 0; s < r.length && !(t >= this._specialColors.length); ++s, ++t)
                if (r[s] === "?") this._onColor.fire([{
                    type: 0,
                    index: this._specialColors[t]
                }]);
                else {
                    let i = X3(r[s]);
                    i && this._onColor.fire([{
                        type: 1,
                        index: this._specialColors[t],
                        color: i
                    }])
                } return !0
        }
        setOrReportFgColor(e) {
            return this._setOrReportSpecialColor(e, 0)
        }
        setOrReportBgColor(e) {
            return this._setOrReportSpecialColor(e, 1)
        }
        setOrReportCursorColor(e) {
            return this._setOrReportSpecialColor(e, 2)
        }
        restoreIndexedColor(e) {
            if (!e) return this._onColor.fire([{
                type: 2
            }]), !0;
            let t = [],
                r = e.split(";");
            for (let s = 0; s < r.length; ++s)
                if (/^\d+$/.exec(r[s])) {
                    let i = parseInt(r[s]);
                    rT(i) && t.push({
                        type: 2,
                        index: i
                    })
                } return t.length && this._onColor.fire(t), !0
        }
        restoreFgColor(e) {
            return this._onColor.fire([{
                type: 2,
                index: 256
            }]), !0
        }
        restoreBgColor(e) {
            return this._onColor.fire([{
                type: 2,
                index: 257
            }]), !0
        }
        restoreCursorColor(e) {
            return this._onColor.fire([{
                type: 2,
                index: 258
            }]), !0
        }
        nextLine() {
            return this._activeBuffer.x = 0, this.index(), !0
        }
        keypadApplicationMode() {
            return this._logService.debug("Serial port requested application keypad."), this._coreService.decPrivateModes.applicationKeypad = !0, this._onRequestSyncScrollBar.fire(), !0
        }
        keypadNumericMode() {
            return this._logService.debug("Switching back to normal keypad."), this._coreService.decPrivateModes.applicationKeypad = !1, this._onRequestSyncScrollBar.fire(), !0
        }
        selectDefaultCharset() {
            return this._charsetService.setgLevel(0), this._charsetService.setgCharset(0, sd), !0
        }
        selectCharset(e) {
            return e.length !== 2 ? (this.selectDefaultCharset(), !0) : (e[0] === "/" || this._charsetService.setgCharset(ZQ[e[0]], Ks[e[1]] || sd), !0)
        }
        index() {
            return this._restrictCursor(), this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData())) : this._activeBuffer.y >= this._bufferService.rows && (this._activeBuffer.y = this._bufferService.rows - 1), this._restrictCursor(), !0
        }
        tabSet() {
            return this._activeBuffer.tabs[this._activeBuffer.x] = !0, !0
        }
        reverseIndex() {
            if (this._restrictCursor(), this._activeBuffer.y === this._activeBuffer.scrollTop) {
                let e = this._activeBuffer.scrollBottom - this._activeBuffer.scrollTop;
                this._activeBuffer.lines.shiftElements(this._activeBuffer.ybase + this._activeBuffer.y, e, 1), this._activeBuffer.lines.set(this._activeBuffer.ybase + this._activeBuffer.y, this._activeBuffer.getBlankLine(this._eraseAttrData())), this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom)
            } else this._activeBuffer.y--, this._restrictCursor();
            return !0
        }
        fullReset() {
            return this._parser.reset(), this._onRequestReset.fire(), !0
        }
        reset() {
            this._curAttrData = Ss.clone(), this._eraseAttrDataInternal = Ss.clone()
        }
        _eraseAttrData() {
            return this._eraseAttrDataInternal.bg &= -67108864, this._eraseAttrDataInternal.bg |= this._curAttrData.bg & 67108863, this._eraseAttrDataInternal
        }
        setgLevel(e) {
            return this._charsetService.setgLevel(e), !0
        }
        screenAlignmentPattern() {
            let e = new Bl;
            e.content = 1 << 22 | 69, e.fg = this._curAttrData.fg, e.bg = this._curAttrData.bg, this._setCursor(0, 0);
            for (let t = 0; t < this._bufferService.rows; ++t) {
                let r = this._activeBuffer.ybase + this._activeBuffer.y + t,
                    s = this._activeBuffer.lines.get(r);
                s && (s.fill(e), s.isWrapped = !1)
            }
            return this._dirtyRowTracker.markAllDirty(), this._setCursor(0, 0), !0
        }
        requestStatusString(e, t) {
            let r = o => (this._coreService.triggerDataEvent(`${ze.ESC}${o}${ze.ESC}\\`), !0),
                s = this._bufferService.buffer,
                i = this._optionsService.rawOptions;
            return r(e === '"q' ? `P1$r${this._curAttrData.isProtected()?1:0}"q` : e === '"p' ? 'P1$r61;1"p' : e === "r" ? `P1$r${s.scrollTop+1};${s.scrollBottom+1}r` : e === "m" ? "P1$r0m" : e === " q" ? `P1$r${{block:2,underline:4,bar:6}[i.cursorStyle]-(i.cursorBlink?1:0)} q` : "P0$r")
        }
        markRangeDirty(e, t) {
            this._dirtyRowTracker.markRangeDirty(e, t)
        }
    },
    Vj = class {
        constructor(e) {
            this._bufferService = e, this.clearRange()
        }
        clearRange() {
            this.start = this._bufferService.buffer.y, this.end = this._bufferService.buffer.y
        }
        markDirty(e) {
            e < this.start ? this.start = e : e > this.end && (this.end = e)
        }
        markRangeDirty(e, t) {
            e > t && (tT = e, e = t, t = tT), e < this.start && (this.start = e), t > this.end && (this.end = t)
        }
        markAllDirty() {
            this.markRangeDirty(0, this._bufferService.rows - 1)
        }
    };
Vj = ls([ft(0, Yi)], Vj);

function rT(e) {
    return 0 <= e && e < 256
}
var tZ = 5e7,
    nT = 12,
    rZ = 50,
    nZ = class extends yr {
        constructor(e) {
            super(), this._action = e, this._writeBuffer = [], this._callbacks = [], this._pendingData = 0, this._bufferOffset = 0, this._isSyncWriting = !1, this._syncCalls = 0, this._didUserInput = !1, this._onWriteParsed = this._register(new tt), this.onWriteParsed = this._onWriteParsed.event
        }
        handleUserInput() {
            this._didUserInput = !0
        }
        writeSync(e, t) {
            if (t !== void 0 && this._syncCalls > t) {
                this._syncCalls = 0;
                return
            }
            if (this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(void 0), this._syncCalls++, this._isSyncWriting) return;
            this._isSyncWriting = !0;
            let r;
            for (; r = this._writeBuffer.shift();) {
                this._action(r);
                let s = this._callbacks.shift();
                s && s()
            }
            this._pendingData = 0, this._bufferOffset = 2147483647, this._isSyncWriting = !1, this._syncCalls = 0
        }
        write(e, t) {
            if (this._pendingData > tZ) throw new Error("write data discarded, use flow control to avoid losing data");
            if (!this._writeBuffer.length) {
                if (this._bufferOffset = 0, this._didUserInput) {
                    this._didUserInput = !1, this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(t), this._innerWrite();
                    return
                }
                setTimeout(() => this._innerWrite())
            }
            this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(t)
        }
        _innerWrite(e = 0, t = !0) {
            let r = e || performance.now();
            for (; this._writeBuffer.length > this._bufferOffset;) {
                let s = this._writeBuffer[this._bufferOffset],
                    i = this._action(s, t);
                if (i) {
                    let o = u => performance.now() - r >= nT ? setTimeout(() => this._innerWrite(0, u)) : this._innerWrite(r, u);
                    i.catch(u => (queueMicrotask(() => {
                        throw u
                    }), Promise.resolve(!1))).then(o);
                    return
                }
                let a = this._callbacks[this._bufferOffset];
                if (a && a(), this._bufferOffset++, this._pendingData -= s.length, performance.now() - r >= nT) break
            }
            this._writeBuffer.length > this._bufferOffset ? (this._bufferOffset > rZ && (this._writeBuffer = this._writeBuffer.slice(this._bufferOffset), this._callbacks = this._callbacks.slice(this._bufferOffset), this._bufferOffset = 0), setTimeout(() => this._innerWrite())) : (this._writeBuffer.length = 0, this._callbacks.length = 0, this._pendingData = 0, this._bufferOffset = 0), this._onWriteParsed.fire()
        }
    },
    Yj = class {
        constructor(e) {
            this._bufferService = e, this._nextId = 1, this._entriesWithId = new Map, this._dataByLinkId = new Map
        }
        registerLink(e) {
            let t = this._bufferService.buffer;
            if (e.id === void 0) {
                let u = t.addMarker(t.ybase + t.y),
                    d = {
                        data: e,
                        id: this._nextId++,
                        lines: [u]
                    };
                return u.onDispose(() => this._removeMarkerFromLink(d, u)), this._dataByLinkId.set(d.id, d), d.id
            }
            let r = e,
                s = this._getEntryIdKey(r),
                i = this._entriesWithId.get(s);
            if (i) return this.addLineToLink(i.id, t.ybase + t.y), i.id;
            let a = t.addMarker(t.ybase + t.y),
                o = {
                    id: this._nextId++,
                    key: this._getEntryIdKey(r),
                    data: r,
                    lines: [a]
                };
            return a.onDispose(() => this._removeMarkerFromLink(o, a)), this._entriesWithId.set(o.key, o), this._dataByLinkId.set(o.id, o), o.id
        }
        addLineToLink(e, t) {
            let r = this._dataByLinkId.get(e);
            if (r && r.lines.every(s => s.line !== t)) {
                let s = this._bufferService.buffer.addMarker(t);
                r.lines.push(s), s.onDispose(() => this._removeMarkerFromLink(r, s))
            }
        }
        getLinkData(e) {
            var t;
            return (t = this._dataByLinkId.get(e)) == null ? void 0 : t.data
        }
        _getEntryIdKey(e) {
            return `${e.id};;${e.uri}`
        }
        _removeMarkerFromLink(e, t) {
            let r = e.lines.indexOf(t);
            r !== -1 && (e.lines.splice(r, 1), e.lines.length === 0 && (e.data.id !== void 0 && this._entriesWithId.delete(e.key), this._dataByLinkId.delete(e.id)))
        }
    };
Yj = ls([ft(0, Yi)], Yj);
var sT = !1,
    sZ = class extends yr {
        constructor(e) {
            super(), this._windowsWrappingHeuristics = this._register(new yf), this._onBinary = this._register(new tt), this.onBinary = this._onBinary.event, this._onData = this._register(new tt), this.onData = this._onData.event, this._onLineFeed = this._register(new tt), this.onLineFeed = this._onLineFeed.event, this._onResize = this._register(new tt), this.onResize = this._onResize.event, this._onWriteParsed = this._register(new tt), this.onWriteParsed = this._onWriteParsed.event, this._onScroll = this._register(new tt), this._instantiationService = new NQ, this.optionsService = this._register(new IQ(e)), this._instantiationService.setService(Xi, this.optionsService), this._bufferService = this._register(this._instantiationService.createInstance(qj)), this._instantiationService.setService(Yi, this._bufferService), this._logService = this._register(this._instantiationService.createInstance(Gj)), this._instantiationService.setService(uF, this._logService), this.coreService = this._register(this._instantiationService.createInstance(Kj)), this._instantiationService.setService(Gd, this.coreService), this.coreMouseService = this._register(this._instantiationService.createInstance(Wj)), this._instantiationService.setService(cF, this.coreMouseService), this.unicodeService = this._register(this._instantiationService.createInstance(md)), this._instantiationService.setService(wY, this.unicodeService), this._charsetService = this._instantiationService.createInstance(zQ), this._instantiationService.setService(CY, this._charsetService), this._oscLinkService = this._instantiationService.createInstance(Yj), this._instantiationService.setService(dF, this._oscLinkService), this._inputHandler = this._register(new eZ(this._bufferService, this._charsetService, this.coreService, this._logService, this.optionsService, this._oscLinkService, this.coreMouseService, this.unicodeService)), this._register(Ci.forward(this._inputHandler.onLineFeed, this._onLineFeed)), this._register(this._inputHandler), this._register(Ci.forward(this._bufferService.onResize, this._onResize)), this._register(Ci.forward(this.coreService.onData, this._onData)), this._register(Ci.forward(this.coreService.onBinary, this._onBinary)), this._register(this.coreService.onRequestScrollToBottom(() => this.scrollToBottom(!0))), this._register(this.coreService.onUserInput(() => this._writeBuffer.handleUserInput())), this._register(this.optionsService.onMultipleOptionChange(["windowsMode", "windowsPty"], () => this._handleWindowsPtyOptionChange())), this._register(this._bufferService.onScroll(() => {
                this._onScroll.fire({
                    position: this._bufferService.buffer.ydisp
                }), this._inputHandler.markRangeDirty(this._bufferService.buffer.scrollTop, this._bufferService.buffer.scrollBottom)
            })), this._writeBuffer = this._register(new nZ((t, r) => this._inputHandler.parse(t, r))), this._register(Ci.forward(this._writeBuffer.onWriteParsed, this._onWriteParsed))
        }
        get onScroll() {
            return this._onScrollApi || (this._onScrollApi = this._register(new tt), this._onScroll.event(e => {
                var t;
                (t = this._onScrollApi) == null || t.fire(e.position)
            })), this._onScrollApi.event
        }
        get cols() {
            return this._bufferService.cols
        }
        get rows() {
            return this._bufferService.rows
        }
        get buffers() {
            return this._bufferService.buffers
        }
        get options() {
            return this.optionsService.options
        }
        set options(e) {
            for (let t in e) this.optionsService.options[t] = e[t]
        }
        write(e, t) {
            this._writeBuffer.write(e, t)
        }
        writeSync(e, t) {
            this._logService.logLevel <= 3 && !sT && (this._logService.warn("writeSync is unreliable and will be removed soon."), sT = !0), this._writeBuffer.writeSync(e, t)
        }
        input(e, t = !0) {
            this.coreService.triggerDataEvent(e, t)
        }
        resize(e, t) {
            isNaN(e) || isNaN(t) || (e = Math.max(e, zF), t = Math.max(t, GF), this._bufferService.resize(e, t))
        }
        scroll(e, t = !1) {
            this._bufferService.scroll(e, t)
        }
        scrollLines(e, t) {
            this._bufferService.scrollLines(e, t)
        }
        scrollPages(e) {
            this.scrollLines(e * (this.rows - 1))
        }
        scrollToTop() {
            this.scrollLines(-this._bufferService.buffer.ydisp)
        }
        scrollToBottom(e) {
            this.scrollLines(this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp)
        }
        scrollToLine(e) {
            let t = e - this._bufferService.buffer.ydisp;
            t !== 0 && this.scrollLines(t)
        }
        registerEscHandler(e, t) {
            return this._inputHandler.registerEscHandler(e, t)
        }
        registerDcsHandler(e, t) {
            return this._inputHandler.registerDcsHandler(e, t)
        }
        registerCsiHandler(e, t) {
            return this._inputHandler.registerCsiHandler(e, t)
        }
        registerOscHandler(e, t) {
            return this._inputHandler.registerOscHandler(e, t)
        }
        _setup() {
            this._handleWindowsPtyOptionChange()
        }
        reset() {
            this._inputHandler.reset(), this._bufferService.reset(), this._charsetService.reset(), this.coreService.reset(), this.coreMouseService.reset()
        }
        _handleWindowsPtyOptionChange() {
            let e = !1,
                t = this.optionsService.rawOptions.windowsPty;
            t && t.buildNumber !== void 0 && t.buildNumber !== void 0 ? e = t.backend === "conpty" && t.buildNumber < 21376 : this.optionsService.rawOptions.windowsMode && (e = !0), e ? this._enableWindowsWrappingHeuristics() : this._windowsWrappingHeuristics.clear()
        }
        _enableWindowsWrappingHeuristics() {
            if (!this._windowsWrappingHeuristics.value) {
                let e = [];
                e.push(this.onLineFeed(V3.bind(null, this._bufferService))), e.push(this.registerCsiHandler({
                    final: "H"
                }, () => (V3(this._bufferService), !1))), this._windowsWrappingHeuristics.value = Kn(() => {
                    for (let t of e) t.dispose()
                })
            }
        }
    },
    iZ = {
        48: ["0", ")"],
        49: ["1", "!"],
        50: ["2", "@"],
        51: ["3", "#"],
        52: ["4", "$"],
        53: ["5", "%"],
        54: ["6", "^"],
        55: ["7", "&"],
        56: ["8", "*"],
        57: ["9", "("],
        186: [";", ":"],
        187: ["=", "+"],
        188: [",", "<"],
        189: ["-", "_"],
        190: [".", ">"],
        191: ["/", "?"],
        192: ["`", "~"],
        219: ["[", "{"],
        220: ["\\", "|"],
        221: ["]", "}"],
        222: ["'", '"']
    };

