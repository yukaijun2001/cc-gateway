function yne() {
    const [e, t] = p.useState(""), [r, s] = p.useState(null), [i, a] = p.useState(!1), [o, u] = p.useState(""), d = Array.from(e.trim()).length, h = d > 20 || /[\r\n\u0000-\u001f\u007f]/.test(e);
    p.useEffect(() => {
        let x = !0;
        return Q("/admin/settings/console-identifier").then(g => {
            x && (t(g.value), s(g.value))
        }).catch(() => {
            x && u("标识加载失败，请刷新页面重试")
        }), () => {
            x = !1
        }
    }, []);
    const m = async () => {
        if (!(h || r === null)) {
            a(!0);
            try {
                const x = await Q("/admin/settings/console_identifier", {
                    method: "PUT",
                    body: JSON.stringify({
                        value: e.trim()
                    })
                });
                t(x.value), s(x.value), u("已保存"), window.dispatchEvent(new Event("console-identifier-updated"))
            } catch (x) {
                u(x instanceof Error ? x.message : "保存失败")
            } finally {
                a(!1)
            }
        }
    };
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsx("h2", {
            className: "font-serif text-[18px] text-[var(--ink)]",
            children: "控制台标识"
        }), n.jsxs("div", {
            className: "border border-[var(--rule)] rounded p-4 space-y-3",
            children: [n.jsx(te, {
                label: "标识",
                hint: "替换浏览器标签上的 Claude。最多 20 个字符，留空则仍显示 Claude。",
                children: n.jsx(ge, {
                    value: e,
                    disabled: i || r === null,
                    onChange: x => t(x.target.value),
                    "aria-invalid": h
                })
            }), n.jsxs("p", {
                className: `text-[12px] ${h?"text-destructive":"text-muted-foreground"}`,
                children: [d, "/20", h ? " · 请输入不超过 20 个字符的单行文本" : ""]
            }), n.jsx(F, {
                onClick: () => void m(),
                disabled: i || h || r === null || e.trim() === r,
                children: "保存"
            }), o && n.jsx("p", {
                role: "status",
                className: "text-[12px]",
                children: o
            })]
        })]
    })
}
const bP = "upstream_error_freeze_rules",
    r1 = 50,
    n1 = 10080,
    bne = [{
        id: "anthropic-safeguards-flagged",
        name: "Safeguards flagged",
        match: "Output blocked by content filtering policy",
        cooldownMinutes: 1,
        enabled: !0
    }];

function nf() {
    return bne.map(e => ({
        ...e
    }))
}

function CP(e) {
    if (!e) return nf();
    try {
        const t = JSON.parse(e);
        if (!Array.isArray(t)) return nf();
        const r = t.filter(s => s && typeof s == "object" && typeof s.id == "string" && typeof s.name == "string" && typeof s.match == "string" && Number.isInteger(s.cooldownMinutes) && typeof s.enabled == "boolean");
        return r.length === t.length ? r : nf()
    } catch {
        return nf()
    }
}

function Cne() {
    return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
}

