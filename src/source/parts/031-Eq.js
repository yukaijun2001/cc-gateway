function Eq(e, t) {
    let r, s, i, a, o;
    if (bq(e)) {
        let u = e.getAttribute("action");
        s = u ? lc(u, t) : null, r = e.getAttribute("method") || CB, i = i0(e.getAttribute("enctype")) || wB, a = new FormData(e)
    } else if (yq(e) || Cq(e) && (e.type === "submit" || e.type === "image")) {
        let u = e.form;
        if (u == null) throw new Error('Cannot submit a <button> or <input type="submit"> without a <form>');
        let d = e.getAttribute("formaction") || u.getAttribute("action");
        if (s = d ? lc(d, t) : null, r = e.getAttribute("formmethod") || u.getAttribute("method") || CB, i = i0(e.getAttribute("formenctype")) || i0(u.getAttribute("enctype")) || wB, a = new FormData(u, e), !kq()) {
            let {
                name: h,
                type: m,
                value: x
            } = e;
            if (m === "image") {
                let g = h ? `${h}.` : "";
                a.append(`${g}x`, "0"), a.append(`${g}y`, "0")
            } else h && a.append(h, x)
        }
    } else {
        if (cy(e)) throw new Error('Cannot submit element that is not <form>, <button>, or <input type="submit|image">');
        r = CB, s = null, i = wB, o = e
    }
    return a && i === "text/plain" && (o = a, a = void 0), {
        action: s,
        method: r.toLowerCase(),
        encType: i,
        formData: a,
        body: o
    }
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");

function pk(e, t) {
    if (e === !1 || e === null || typeof e > "u") throw new Error(t)
}

function ZI(e, t, r, s) {
    let i = typeof e == "string" ? new URL(e, typeof window > "u" ? "server://singlefetch/" : window.location.origin) : e;
    return r ? i.pathname.endsWith("/") ? i.pathname = `${i.pathname}_.${s}` : i.pathname = `${i.pathname}.${s}` : i.pathname === "/" ? i.pathname = `_root.${s}` : t && lc(i.pathname, t) === "/" ? i.pathname = `${t.replace(/\/$/,"")}/_root.${s}` : i.pathname = `${i.pathname.replace(/\/$/,"")}.${s}`, i
}
async function Dq(e, t) {
    if (e.id in t) return t[e.id];
    try {
        let r = await import(e.module);
        return t[e.id] = r, r
    } catch (r) {
        return console.error(`Error loading route module \`${e.module}\`, reloading page...`), console.error(r), window.__reactRouterContext && window.__reactRouterContext.isSpaMode, window.location.reload(), new Promise(() => {})
    }
}

function Oq(e) {
    return e == null ? !1 : e.href == null ? e.rel === "preload" && typeof e.imageSrcSet == "string" && typeof e.imageSizes == "string" : typeof e.rel == "string" && typeof e.href == "string"
}
