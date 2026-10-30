function oN() {
    return WP || (WP = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = Ise(),
            r = lN();

        function s(i) {
            if (Array.isArray(i)) return i.map(r.toKey);
            if (typeof i == "symbol") return [i];
            i = t.toString(i);
            const a = [],
                o = i.length;
            if (o === 0) return a;
            let u = 0,
                d = "",
                h = "",
                m = !1;
            for (i.charCodeAt(0) === 46 && (a.push(""), u++); u < o;) {
                const x = i[u];
                h ? x === "\\" && u + 1 < o ? (u++, d += i[u]) : x === h ? h = "" : d += x : m ? x === '"' || x === "'" ? h = x : x === "]" ? (m = !1, a.push(d), d = "") : d += x : x === "[" ? (m = !0, d && (a.push(d), d = "")) : x === "." ? d && (a.push(d), d = "") : d += x, u++
            }
            return d && a.push(d), a
        }
        e.toPath = s
    })(x1)), x1
}
var JP;

