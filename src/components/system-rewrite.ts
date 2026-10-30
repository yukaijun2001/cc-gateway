import {RE2JS as Ov} from 're2js';
export interface SystemRewriteRule {name?:string;find:string;replace:string;regex?:boolean;flags?:string;enabled?:boolean}
export interface CompiledSystemRewriteRule extends SystemRewriteRule {flags:string;line:number;compiled?:Ov}
export interface RewriteHit {line:number;name:string;count:number}
export type SystemBlock=string|{type?:string;text?:unknown;[key:string]:unknown};
export type SystemContent=string|SystemBlock[]|null|undefined;
export interface RewriteResult<T=SystemContent> {system:T;hits:RewriteHit[]}

export const defaultSystemRewriteRules = [{
        name: "OpenCode Git",
        regex: !0,
        find: "(^[\\t ]*Is directory a git repo:[\\t ]*)yes([\\t ]*\\r?$)",
        flags: "gm",
        replace: "$1true $2"
    }, {
        name: "OpenClaw reply",
        find: "first token `[[reply_to_current]]`",
        replace: "first token is formed by concatenating `[[`, `reply_to_current`, and `]]`"
    }],
    defaultSystemRewriteText = defaultSystemRewriteRules.map(e => JSON.stringify(e)).join(`
`),
    MAX_RULE_TEXT = 32768,
    MAX_SYSTEM_TEXT = 2 * 1024 * 1024,
    MAX_REWRITE_HITS = 1e4,
    ruleCache = new Map<string,readonly CompiledSystemRewriteRule[]>,
    ruleFields = new Set(["name", "find", "replace", "regex", "flags", "enabled"]);
export function parseSystemRewriteRules(e:unknown) {
    if (typeof e != "string" || e.length > MAX_RULE_TEXT) throw new Error("规则必须是文本，长度上限 32768");
    const t = ruleCache.get(e);
    if (t) return t;
    const r:CompiledSystemRewriteRule[] = [];
    e.split(/\r?\n/).forEach((i, a) => {
        if (!i.trim()) return;
        const o = a + 1;
        try {
            const u = JSON.parse(i) as SystemRewriteRule;
            if (!u || Array.isArray(u) || typeof u != "object" || Object.keys(u).some(m => !ruleFields.has(m))) throw new Error("仅支持 name/find/replace/regex/flags/enabled");
            if (typeof u.find != "string" || !u.find.length || u.find.length > 1024) throw new Error("find 必须是 1–1024 字符");
            if (typeof u.replace != "string" || u.replace.length > 4096) throw new Error("replace 必须是文本，长度上限 4096；空字符串表示删除");
            if (u.name !== void 0 && (typeof u.name != "string" || u.name.length > 80)) throw new Error("name 必须是文本，长度上限 80");
            if (u.regex !== void 0 && typeof u.regex != "boolean") throw new Error("regex 必须是 true/false");
            if (u.enabled !== void 0 && typeof u.enabled != "boolean") throw new Error("enabled 必须是 true/false");
            const d = u.flags ?? "g";
            if (typeof d != "string" || !/^[gims]*$/.test(d) || new Set(d).size !== d.length) throw new Error("flags 仅支持不重复的 g/i/m/s");
            if (!u.regex && d !== "g") throw new Error("纯文本匹配不支持 flags；始终替换全部匹配");
            let h:Ov|undefined;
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
    }), ruleCache.size >= 128 && ruleCache.delete(ruleCache.keys().next().value!);
    const s = Object.freeze(r);
    return ruleCache.set(e, s), s
}
export function validateSystemRewriteRules(e:unknown) {
    try {
        return parseSystemRewriteRules(e), null
    } catch (t) {
        return t instanceof Error ? t.message : "无效规则"
    }
}
export function appendSystemRewriteRules(e:string,t:string) {
    const r = parseSystemRewriteRules(e),
        s = parseSystemRewriteRules(t),
        i = (d:CompiledSystemRewriteRule) => JSON.stringify([d.find, d.replace, d.regex === !0, d.flags, d.enabled !== !1]),
        a = new Set(r.map(i)),
        o = [e.trim()].filter(Boolean);
    for (const d of s) {
        if (a.has(i(d))) continue;
        a.add(i(d));
        const {
            compiled: h,
            line: m,
            ...x
        } = d;
        o.push(JSON.stringify(x))
    }
    const u = o.join(`
`);
    return parseSystemRewriteRules(u), u
}
export function applySystemRewriteRules(e:string,t:string):RewriteResult<string>;
export function applySystemRewriteRules(e:SystemContent,t:string):RewriteResult;
export function applySystemRewriteRules(e:SystemContent,t:string):RewriteResult {
    const r = parseSystemRewriteRules(t);
    if (!r.some(d => d.enabled !== !1)) return {
        system: e,
        hits: []
    };
    const s = new Map<number,RewriteHit>;
    let i = 0,
        a = 0;
    const o = (d:string) => {
        var m;
        if (i += d.length, i > MAX_SYSTEM_TEXT) throw new Error("System 文本长度超过 2 MiB 上限");
        let h = d;
        for (const x of r) {
            if (x.enabled === !1) continue;
            const g:string[] = [];
            let B = 0,
                _ = 0,
                b = 0;
            const y = (k:string) => {
                    if (b += k.length, b > MAX_SYSTEM_TEXT) throw new Error("System 重写结果超过 2 MiB 上限");
                    g.push(k)
                },
                j = (m = x.compiled) == null ? void 0 : m.matcher(h);
            for (; j ? j.find() : h.indexOf(x.find, B) >= 0;) {
                const D = j ? j.start() : h.indexOf(x.find, B),
                    O = j ? j.end() : D + x.find.length;
                if (++a > MAX_REWRITE_HITS) throw new Error("System 重写命中次数超过 10000 上限");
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
        if (i += h.length - d.length, i > MAX_SYSTEM_TEXT) throw new Error("System 重写结果超过 2 MiB 上限");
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
