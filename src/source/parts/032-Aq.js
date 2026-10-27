async function Aq(e, t, r) {
    let s = await Promise.all(e.map(async i => {
        let a = t.routes[i.route.id];
        if (a) {
            let o = await Dq(a, r);
            return o.links ? o.links() : []
        }
        return []
    }));
    return Lq(s.flat(1).filter(Oq).filter(i => i.rel === "stylesheet" || i.rel === "preload").map(i => i.rel === "stylesheet" ? {
        ...i,
        rel: "prefetch",
        as: "style"
    } : {
        ...i,
        rel: "prefetch"
    }))
}

