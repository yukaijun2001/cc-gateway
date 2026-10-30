function gz(e, t) {
    var r, s, i = $t(h => yc(h, e)),
        a = $t(h => bc(h, t)),
        o = (r = i == null ? void 0 : i.allowDataOverflow) !== null && r !== void 0 ? r : Us.allowDataOverflow,
        u = (s = a == null ? void 0 : a.allowDataOverflow) !== null && s !== void 0 ? s : zs.allowDataOverflow,
        d = o || u;
    return {
        needClip: d,
        needClipX: o,
        needClipY: u
    }
}

