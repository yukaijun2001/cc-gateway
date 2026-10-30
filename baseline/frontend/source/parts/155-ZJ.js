function ZJ(e, t) {
    const r = Yp(t);
    if (!r.some(d => d.enabled !== !1)) return {
        system: e,
        hits: []
    };
    const s = new Map;
    let i = 0,
        a = 0;
    const o = d => {
        var m;
        if (i += d.length, i > g0) throw new Error("System 文本长度超过 2 MiB 上限");
        let h = d;
        for (const x of r) {
            if (x.enabled === !1) continue;
            const g = [];
            let B = 0,
                _ = 0,
                b = 0;
            const y = k => {
                    if (b += k.length, b > g0) throw new Error("System 重写结果超过 2 MiB 上限");
                    g.push(k)
                },
                j = (m = x.compiled) == null ? void 0 : m.matcher(h);
            for (; j ? j.find() : h.indexOf(x.find, B) >= 0;) {
                const D = j ? j.start() : h.indexOf(x.find, B),
                    O = j ? j.end() : D + x.find.length;
                if (++a > YJ) throw new Error("System 重写命中次数超过 10000 上限");
                if (y(h.slice(B, D)), y(j ? x.replace.replace(/\$\$|\$(\d{1,2})/g, (N, S) => N === "$$" ? "$" : j.group(Number(S)) ?? "") : x.replace), B = O, _++, !x.flags.includes("g")) break
            }
            if (_) {
                y(h.slice(B)), h = g.join("");
                const k = s.get(x.line);
                s.set(x.line, {
                    line: x.line,
                    name: x.name || `规则 ${x.line}`,
                    count: ((k == null ? void 0 : k.count) || 0) + _
                })
            }
        }
        if (i += h.length - d.length, i > g0) throw new Error("System 重写结果超过 2 MiB 上限");
        return h
    };
    return {
        system: typeof e == "string" ? o(e) : Array.isArray(e) ? e.map(d => {
            if (typeof d == "string") return o(d);
            if ((d == null ? void 0 : d.type) === "text" && typeof d.text == "string") {
                const h = o(d.text);
                return h === d.text ? d : {
                    ...d,
                    text: h
                }
            }
            return d
        }) : e,
        hits: [...s.values()].sort((d, h) => d.line - h.line)
    }
}

