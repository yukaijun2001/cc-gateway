function B0({
    label: e,
    value: t,
    onChange: r,
    withAppend: s,
    authKind: i,
    fieldId: a
}) {
    const o = u => {
        r(u === "omit" || u === "passthrough" ? {
            mode: u,
            value: null
        } : {
            mode: u,
            value: t.value ?? ""
        })
    };
    return n.jsx(te, {
        label: `${e}`,
        hint: i === "oauth" && YB[a] ? `⚠ ${YB[a]}` : void 0,
        children: n.jsxs("div", {
            className: "flex items-center gap-3 flex-wrap",
            children: [n.jsxs("label", {
                className: "text-[12px]",
                children: [n.jsx("input", {
                    type: "radio",
                    checked: t.mode === "omit",
                    onChange: () => o("omit")
                }), " omit"]
            }), n.jsxs("label", {
                className: "text-[12px]",
                children: [n.jsx("input", {
                    type: "radio",
                    checked: t.mode === "passthrough",
                    onChange: () => o("passthrough")
                }), " 透传"]
            }), n.jsxs("label", {
                className: "text-[12px]",
                children: [n.jsx("input", {
                    type: "radio",
                    checked: t.mode === "override",
                    onChange: () => o("override")
                }), " 覆盖"]
            }), s && n.jsxs("label", {
                className: "text-[12px]",
                children: [n.jsx("input", {
                    type: "radio",
                    checked: t.mode === "append",
                    onChange: () => o("append")
                }), " 追加"]
            }), (t.mode === "override" || t.mode === "append") && n.jsx(ge, {
                value: t.value ?? "",
                onChange: u => r({
                    ...t,
                    value: u.target.value
                }),
                placeholder: ""
            })]
        })
    })
}

