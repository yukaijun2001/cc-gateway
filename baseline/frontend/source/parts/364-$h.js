function $h({
    fields: e,
    onToast: t,
    saveLabel: r = "保存"
}) {
    const [s, i] = p.useState({}), [a, o] = p.useState({}), [u, d] = p.useState(!1), h = p.useCallback(async () => {
        try {
            const g = await Q("/admin/settings"),
                B = {};
            for (const _ of e) {
                const b = g.find(y => y.key === _.key);
                B[_.key] = (b == null ? void 0 : b.value) ?? _.defaultValue ?? ""
            }
            i(B), o(B)
        } catch {}
    }, []);
    p.useEffect(() => {
        h()
    }, [h]);
    const m = e.some(g => (s[g.key] ?? "") !== (a[g.key] ?? "")),
        x = async () => {
            d(!0);
            try {
                const g = e.filter(B => (s[B.key] ?? "") !== (a[B.key] ?? ""));
                for (const B of g) await Q(`/admin/settings/${B.key}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        value: s[B.key] ?? ""
                    })
                });
                o({
                    ...a,
                    ...Object.fromEntries(g.map(B => [B.key, s[B.key] ?? ""]))
                }), t({
                    message: "已保存",
                    tone: "ok"
                })
            } catch (g) {
                t({
                    message: g instanceof Error ? g.message : "保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        };
    return n.jsxs("div", {
        className: "border border-[var(--rule)] rounded p-4 space-y-4",
        children: [n.jsx("div", {
            className: "flex flex-wrap items-end gap-4",
            children: e.map(g => n.jsx(te, {
                label: g.label,
                hint: g.hint,
                className: g.className ?? "w-[240px]",
                children: g.type === "select" ? n.jsx(nt, {
                    value: s[g.key] ?? "",
                    onChange: B => i({
                        ...s,
                        [g.key]: B.target.value
                    }),
                    disabled: u,
                    children: (g.options ?? []).map(B => n.jsx("option", {
                        value: B.value,
                        children: B.label
                    }, B.value))
                }) : n.jsx(ge, {
                    type: g.type === "password" ? "password" : "text",
                    autoComplete: g.type === "password" ? "new-password" : "off",
                    value: s[g.key] ?? "",
                    onChange: B => i({
                        ...s,
                        [g.key]: B.target.value
                    }),
                    disabled: u,
                    placeholder: g.placeholder
                })
            }, g.key))
        }), n.jsx("div", {
            className: "flex justify-end",
            children: n.jsx(F, {
                variant: "primary",
                disabled: u || !m,
                onClick: x,
                children: u ? "保存中…" : r
            })
        })]
    })
}
const T6 = ["harassment", "harassment/threatening", "hate", "hate/threatening", "illicit", "illicit/violent", "self-harm", "self-harm/intent", "self-harm/instructions", "sexual", "sexual/minors", "violence", "violence/graphic"],
    P6 = Object.fromEntries(T6.map(e => [e, {
        action: e === "violence" ? "log" : "block",
        threshold: null
    }])),
    _P = {
        enabled: !1,
        api_base_url: "https://api.openai.com",
        model: "omni-moderation-latest",
        endpoint: "/v1/moderations",
        has_api_key: !1,
        api_key_mask: null,
        policy_mode: "category_rules",
        contextual_relaxation_enabled: !0,
        category_rules: P6,
        updated_at: null
    };

