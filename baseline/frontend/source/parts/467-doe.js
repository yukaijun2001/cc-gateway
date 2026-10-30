function doe() {
    let e = null,
        t = null;
    return {
        clear() {
            e = null, t = null
        },
        notify() {
            uoe(() => {
                let r = e;
                for (; r;) r.callback(), r = r.next
            })
        },
        get() {
            const r = [];
            let s = e;
            for (; s;) r.push(s), s = s.next;
            return r
        },
        subscribe(r) {
            let s = !0;
            const i = t = {
                callback: r,
                next: null,
                prev: t
            };
            return i.prev ? i.prev.next = i : e = i,
                function() {
                    !s || e === null || (s = !1, i.next ? i.next.prev = i.prev : t = i.prev, i.prev ? i.prev.next = i.next : e = i.next)
                }
        }
    }
}
var wL = {
    notify() {},
    get: () => []
};

