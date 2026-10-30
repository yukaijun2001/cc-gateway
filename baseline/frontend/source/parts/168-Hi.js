function Hi({
    label: e,
    hint: t,
    value: r,
    onChange: s,
    min: i = 0,
    max: a,
    step: o = 1,
    placeholder: u,
    zeroIsUnlimited: d = !0
}) {
    return n.jsx(te, {
        label: e,
        hint: t,
        children: n.jsx(ge, {
            type: "number",
            min: i,
            max: a,
            step: o,
            value: d && r === 0 ? "" : String(r),
            placeholder: u ?? (d && r === 0 ? "0 = 无限制" : void 0),
            onChange: h => {
                const m = h.target.value.trim(),
                    x = m === "" ? d ? 0 : i : Number(m);
                Number.isFinite(x) && s(d && a === void 0 ? x : Math.min(a ?? x, Math.max(i, x)))
            }
        })
    })
}

