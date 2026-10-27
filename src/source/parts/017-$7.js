function $7(e, t = "/") {
    let {
        pathname: r,
        search: s = "",
        hash: i = ""
    } = typeof e == "string" ? Df(e) : e, a;
    return r ? (r = r.replace(/\/\/+/g, "/"), r.startsWith("/") ? a = QO(r.substring(1), "/") : a = QO(r, t)) : a = t, {
        pathname: a,
        search: z7(s),
        hash: G7(i)
    }
}

function QO(e, t) {
    let r = t.replace(/\/+$/, "").split("/");
    return e.split("/").forEach(i => {
        i === ".." ? r.length > 1 && r.pop() : i !== "." && r.push(i)
    }), r.length > 1 ? r.join("/") : "/"
}

function n0(e, t, r, s) {
    return `Cannot include a '${e}' character in a manually specified \`to.${t}\` field [${JSON.stringify(s)}].  Please separate it out to the \`to.${r}\` field. Alternatively you may provide the full path as a string in <Link to="..."> and the router will parse it for you.`
}

function H7(e) {
    return e.filter((t, r) => r === 0 || t.route.path && t.route.path.length > 0)
}

function uk(e) {
    let t = H7(e);
    return t.map((r, s) => s === t.length - 1 ? r.pathname : r.pathnameBase)
}

