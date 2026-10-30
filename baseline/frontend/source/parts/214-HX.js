function HX(e) {
    let t = {
        lazyRender: typeof e.lazyRender < "u" ? e.lazyRender : !1,
        className: typeof e.className < "u" ? e.className : "",
        useShadows: typeof e.useShadows < "u" ? e.useShadows : !0,
        handleMouseWheel: typeof e.handleMouseWheel < "u" ? e.handleMouseWheel : !0,
        flipAxes: typeof e.flipAxes < "u" ? e.flipAxes : !1,
        consumeMouseWheelIfScrollbarIsNeeded: typeof e.consumeMouseWheelIfScrollbarIsNeeded < "u" ? e.consumeMouseWheelIfScrollbarIsNeeded : !1,
        alwaysConsumeMouseWheel: typeof e.alwaysConsumeMouseWheel < "u" ? e.alwaysConsumeMouseWheel : !1,
        scrollYToX: typeof e.scrollYToX < "u" ? e.scrollYToX : !1,
        mouseWheelScrollSensitivity: typeof e.mouseWheelScrollSensitivity < "u" ? e.mouseWheelScrollSensitivity : 1,
        fastScrollSensitivity: typeof e.fastScrollSensitivity < "u" ? e.fastScrollSensitivity : 5,
        scrollPredominantAxis: typeof e.scrollPredominantAxis < "u" ? e.scrollPredominantAxis : !0,
        mouseWheelSmoothScroll: typeof e.mouseWheelSmoothScroll < "u" ? e.mouseWheelSmoothScroll : !0,
        arrowSize: typeof e.arrowSize < "u" ? e.arrowSize : 11,
        listenOnDomNode: typeof e.listenOnDomNode < "u" ? e.listenOnDomNode : null,
        horizontal: typeof e.horizontal < "u" ? e.horizontal : 1,
        horizontalScrollbarSize: typeof e.horizontalScrollbarSize < "u" ? e.horizontalScrollbarSize : 10,
        horizontalSliderSize: typeof e.horizontalSliderSize < "u" ? e.horizontalSliderSize : 0,
        horizontalHasArrows: typeof e.horizontalHasArrows < "u" ? e.horizontalHasArrows : !1,
        vertical: typeof e.vertical < "u" ? e.vertical : 1,
        verticalScrollbarSize: typeof e.verticalScrollbarSize < "u" ? e.verticalScrollbarSize : 10,
        verticalHasArrows: typeof e.verticalHasArrows < "u" ? e.verticalHasArrows : !1,
        verticalSliderSize: typeof e.verticalSliderSize < "u" ? e.verticalSliderSize : 0,
        scrollByPage: typeof e.scrollByPage < "u" ? e.scrollByPage : !1
    };
    return t.horizontalSliderSize = typeof e.horizontalSliderSize < "u" ? e.horizontalSliderSize : t.horizontalScrollbarSize, t.verticalSliderSize = typeof e.verticalSliderSize < "u" ? e.verticalSliderSize : t.verticalScrollbarSize, mo && (t.className += " mac"), t
}
