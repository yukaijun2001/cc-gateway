function Yp(e) {
    if (typeof e != "string" || e.length > VJ) throw new Error("规则必须是文本，长度上限 32768");
    const t = Gm.get(e);
    if (t) return t;
    const r = [];
    e.split(/\r?\n/).forEach((i, a) => {
        if (!i.trim()) return;
        const o = a + 1;
        try {
            const u = JSON.parse(i);
            if (!u || Array.isArray(u) || typeof u != "object" || Object.keys(u).some(m => !XJ.has(m))) throw new Error("仅支持 name/find/replace/regex/flags/enabled");
            if (typeof u.find != "string" || !u.find.length || u.find.length > 1024) throw new Error("find 必须是 1–1024 字符");
            if (typeof u.replace != "string" || u.replace.length > 4096) throw new Error("replace 必须是文本，长度上限 4096；空字符串表示删除");
            if (u.name !== void 0 && (typeof u.name != "string" || u.name.length > 80)) throw new Error("name 必须是文本，长度上限 80");
            if (u.regex !== void 0 && typeof u.regex != "boolean") throw new Error("regex 必须是 true/false");
            if (u.enabled !== void 0 && typeof u.enabled != "boolean") throw new Error("enabled 必须是 true/false");
            const d = u.flags ?? "g";
            if (typeof d != "string" || !/^[gims]*$/.test(d) || new Set(d).size !== d.length) throw new Error("flags 仅支持不重复的 g/i/m/s");
            if (!u.regex && d !== "g") throw new Error("纯文本匹配不支持 flags；始终替换全部匹配");
            let h;
            if (u.regex) {
                const m = (d.includes("i") ? Ov.CASE_INSENSITIVE : 0) | (d.includes("m") ? Ov.MULTILINE : 0) | (d.includes("s") ? Ov.DOTALL : 0);
                if (h = Ov.compile(u.find, m), h.programSize() > 1e4) throw new Error("正则表达式过于复杂");
                for (const x of u.replace.matchAll(/\$\$|\$(\d{1,2})/g))
                    if (x[1] && (Number(x[1]) < 1 || Number(x[1]) > h.groupCount())) throw new Error("replace 引用了不存在的捕获组")
            }
            if (r.length >= 32) throw new Error("规则数量上限 32");
            r.push(Object.freeze({
                ...u,
                flags: d,
                line: o,
                compiled: h
            }))
        } catch (u) {
            throw new Error(`第 ${o} 行：${u instanceof Error?u.message:"无效规则"}`)
        }
    }), Gm.size >= 128 && Gm.delete(Gm.keys().next().value);
    const s = Object.freeze(r);
    return Gm.set(e, s), s
}

function Ed(e) {
    try {
        return Yp(e), null
    } catch (t) {
        return t instanceof Error ? t.message : "无效规则"
    }
}

